// spec: challenges (Cancelled challenge is frozen, Cancelled challenge keeps its data, Ranking stops at the cancel day, Cancelling while others act, Cancelled is checked first, Cancelled challenge after its end day, Result and penalty, Older app and a cancelled challenge) — change edit-challenge
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { rejects } from './harness';
import { Group, setupGroup } from './fixtures';

const TODAY = '2026-11-26';
const CANCELLED = 'was cancelled';
const NOT_RUNNING = 'not running';
const day = (n: number) => new Date(Date.parse(TODAY + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);

let g: Group;
beforeEach(async () => { g = await setupGroup(TODAY); });
afterEach(() => g.db.close());

async function challenge(type: string, start: string, end: string, extra: Record<string, unknown> = {}) {
  const [{ id }] = await g.db.as<{ id: string }>(g.leader,
    `select public.create_challenge($1::jsonb) as id`,
    [JSON.stringify({ name: 'Test', type, start_day: start, end_day: end, ...extra })]);
  return id;
}
const core = () => challenge('commit', day(0), day(29), { min_rate: 0.75 });
const photo = async (u: string, kind: string) =>
  (await g.db.as<{ id: string }>(u, `select public.add_photo($1, $2, null, null) as id`, [kind, `${g.id}/${u}/${kind}.jpg`]))[0]!.id;
const joinCommit = async (u: string, c: string) =>
  g.db.as(u, `select public.join_challenge($1, $2)`, [c, await photo(u, 'challenge_before')]);
const joinPlain = (u: string, c: string) => g.db.as(u, `select public.join_challenge($1, null)`, [c]);
const checkin = async (u: string, c: string, n: number) => {
  await g.db.setToday(day(n));
  await g.db.as(u, `select public.log_challenge($1, 1)`, [c]);
};
const cancelOn = async (c: string, n: number) => {
  await g.db.setToday(day(n));
  await g.db.as(g.leader, `select public.cancel_challenge($1)`, [c]);
};
async function checkinDays(c: string, u: string, from: number, n: number) {
  await g.db.admin(`insert into public.challenge_entries (challenge_id, user_id, day, value)
    select $1, $2, d::date, 1 from generate_series($3::date, $3::date + ($4 - 1), interval '1 day') d`, [c, u, day(from), n]);
}
const entryCount = async (c: string, u: string) =>
  Number((await g.db.admin<{ n: string }>(`select count(*) as n from public.challenge_entries where challenge_id = $1 and user_id = $2`, [c, u]))[0]!.n);
const memberLeft = async (c: string, u: string) =>
  (await g.db.admin<{ left_at: string | null }>(`select left_at::text from public.challenge_members where challenge_id = $1 and user_id = $2`, [c, u]))[0]?.left_at;
const version = async (c: string) =>
  Number((await g.db.admin<{ version: number }>(`select version from public.challenges where id = $1`, [c]))[0]!.version);
const cellStates = (c: string, u: string) =>
  g.db.as<{ n: number; state: string }>(u, `select n, state from public.challenge_days($1) order by n`, [c]);
const commitProgress = (c: string, u: string) =>
  g.db.as<Record<string, unknown>>(u, `select * from public.commit_progress($1, $2)`, [c, u]);
const newCommitProgress = (c: string, u: string) =>
  g.db.as<{ penalised: boolean }>(u, `select penalised from public.challenge_commit_progress($1, $2)`, [c, u]);

describe('challenges', () => {
  describe('Requirement: Cancelled challenge is frozen', () => {
    it('Database refuses a check-in on a cancelled challenge', async () => {
      const c = await core();
      const nhat = await g.member('Nhật');
      await joinCommit(nhat, c);
      await cancelOn(c, 0);
      await rejects(g.db.as(nhat, `select public.log_challenge($1, 1)`, [c]), CANCELLED);
      expect(await entryCount(c, nhat)).toBe(0);
    });

    it('Database refuses leaving a cancelled challenge', async () => {
      const c = await challenge('consistency', day(0), day(29), { target: 30 });
      const dong = await g.member('Đông');
      await joinPlain(dong, c);
      await cancelOn(c, 0);
      await rejects(g.db.as(dong, `select public.leave_challenge($1)`, [c]), CANCELLED);
      expect(await memberLeft(c, dong)).toBeNull();
    });

    it('Database refuses an after photo on a cancelled challenge', async () => {
      const c = await core();
      const leo = await g.member('Leo');
      await joinCommit(leo, c);
      await cancelOn(c, 28);
      const after = await photo(leo, 'challenge_after');
      await rejects(g.db.as(leo, `select public.set_after_photo($1, $2)`, [c, after]), CANCELLED);
      const rows = await g.db.admin<{ after_photo: string | null }>(
        `select after_photo from public.challenge_members where challenge_id = $1 and user_id = $2`, [c, leo]);
      expect(rows[0]?.after_photo).toBeNull();
    });

    it('Database refuses editing a cancelled challenge', async () => {
      const c = await core();
      await cancelOn(c, 0);
      const v = await version(c);
      await rejects(g.db.as(g.leader, `select public.update_challenge($1, $2, $3::jsonb)`, [c, v, JSON.stringify({ name: 'Mới' })]), CANCELLED);
      const [row] = await g.db.admin<{ name: string }>(`select name from public.challenges where id = $1`, [c]);
      expect(row?.name).toBe('Test');
    });

    it('Database refuses deleting a cancelled challenge', async () => {
      const c = await core();
      const nhat = await g.member('Nhật');
      await joinCommit(nhat, c);
      await checkin(nhat, c, 0);
      await cancelOn(c, 0);
      await rejects(g.db.as(g.leader, `select public.delete_challenge($1)`, [c]), CANCELLED);
      const left = await g.db.admin(`select id from public.challenges where id = $1`, [c]);
      expect(left).toHaveLength(1);
      expect(await entryCount(c, nhat)).toBe(1);
      const members = await g.db.admin(`select user_id from public.challenge_members where challenge_id = $1 and left_at is null`, [c]);
      expect(members).toHaveLength(1);
    });
  });

  describe('Requirement: Cancelled challenge keeps its data', () => {
    it('Grid and ranking stay after cancelling', async () => {
      const c = await core();
      const nhat = await g.member('Nhật');
      const dong = await g.member('Đông');
      const leo = await g.member('Leo');
      const becky = await g.member('Becky');
      for (const u of [nhat, dong, leo, becky]) await joinCommit(u, c);
      await checkin(nhat, c, 0);
      await checkin(nhat, c, 1);
      await cancelOn(c, 2);
      const cells = await cellStates(c, nhat);
      expect(cells).toHaveLength(30);
      expect(cells[0]!.state).toBe('done');
      expect(cells[1]!.state).toBe('done');
      expect(cells.slice(2).map((x) => x.state)).toEqual(Array(28).fill('missed'));
      const ranking = await g.db.as<{ user_id: string }>(nhat, `select user_id from public.challenge_ranking($1)`, [c]);
      expect(ranking.map((r) => r.user_id).sort()).toEqual([nhat, dong, leo, becky].sort());
    });

    it('Total challenge keeps its logged values', async () => {
      const c = await challenge('total', day(0), day(29), { target: 300 });
      const becky = await g.member('Becky');
      await joinPlain(becky, c);
      await g.db.setToday(day(0));
      await g.db.as(becky, `select public.log_challenge($1, 110)`, [c]);
      await g.db.setToday(day(1));
      await g.db.as(becky, `select public.log_challenge($1, 75)`, [c]);
      await cancelOn(c, 2);
      const rows = await g.db.as<{ user_id: string; value: string }>(becky, `select user_id, value from public.challenge_ranking($1)`, [c]);
      expect(rows.find((r) => r.user_id === becky)).toMatchObject({ value: '185' });
    });

    it('Check-in before the cancel is kept', async () => {
      const c = await core();
      const nhat = await g.member('Nhật');
      await joinCommit(nhat, c);
      await checkin(nhat, c, 0);
      await cancelOn(c, 0);
      const cells = await cellStates(c, nhat);
      expect(cells[0]!.state).toBe('done');
    });
  });

  describe('Requirement: Ranking stops at the cancel day', () => {
    it('Ranking stops at the cancel day', async () => {
      const c = await core();
      const nhat = await g.member('Nhật');
      await joinCommit(nhat, c);
      await checkin(nhat, c, 0);
      await checkin(nhat, c, 1);
      await cancelOn(c, 2);
      await g.db.setToday(day(12));
      const rows = await g.db.as<{ user_id: string; pct: string }>(nhat, `select user_id, pct from public.challenge_ranking($1)`, [c]);
      const mine = rows.find((r) => r.user_id === nhat);
      expect(Math.round(Number(mine?.pct) * 100)).toBe(67);
    });
  });

  describe('Requirement: Cancelled is checked first', () => {
    it('Cancelled challenge after its end day gives the cancelled text', async () => {
      const c = await core();
      await cancelOn(c, 0);
      const v = await version(c);
      await g.db.setToday(day(31));
      await rejects(g.db.as(g.leader, `select public.update_challenge($1, $2, $3::jsonb)`, [c, v, JSON.stringify({ name: 'Mới' })]), CANCELLED);
    });
  });

  describe('Requirement: Result and penalty', () => {
    it('No penalty after the original end day', async () => {
      const c = await challenge('commit', day(0), day(22), { min_rate: 0.75 });
      const nhat = await g.member('Nhật');
      await joinCommit(nhat, c);
      await checkin(nhat, c, 0);
      await checkin(nhat, c, 1);
      await cancelOn(c, 2);
      await g.db.setToday(day(23));
      const [row] = await newCommitProgress(c, nhat);
      expect(row?.penalised).toBe(false);
    });

    it('Cancelled challenge penalises nobody', async () => {
      const c = await challenge('commit', day(0), day(22), { min_rate: 0.75 });
      const nhat = await g.member('Nhật');
      const dong = await g.member('Đông');
      await joinCommit(nhat, c);
      await joinCommit(dong, c);
      await checkinDays(c, nhat, 0, 5);
      await cancelOn(c, 5);
      await g.db.setToday(day(23));
      for (const u of [nhat, dong]) {
        const [row] = await newCommitProgress(c, u);
        expect(row?.penalised).toBe(false);
      }
    });

    it('Below minimum at the end', async () => {
      const c = await challenge('commit', day(0), day(29), { min_rate: 0.75 });
      const nhat = await g.member('Nhật');
      await joinCommit(nhat, c);
      await checkinDays(c, nhat, 0, 20);
      await g.db.setToday(day(30));
      const [row] = await commitProgress(c, nhat);
      expect(row?.penalised).toBe(true);
    });
  });

  describe('Requirement: Older app and a cancelled challenge', () => {
    it('Older app check-in on a cancelled challenge', async () => {
      const c = await core();
      const nhat = await g.member('Nhật');
      await joinCommit(nhat, c);
      await cancelOn(c, 0);
      expect(await commitProgress(c, nhat)).toHaveLength(0);
      await rejects(g.db.as(nhat, `select public.log_challenge($1, 1)`, [c]), NOT_RUNNING);
      expect(await entryCount(c, nhat)).toBe(0);
    });

    it('Older app leave on a cancelled challenge', async () => {
      const c = await challenge('consistency', day(0), day(29), { target: 30 });
      const dong = await g.member('Đông');
      await joinPlain(dong, c);
      await cancelOn(c, 0);
      await rejects(g.db.as(dong, `select public.leave_challenge($1)`, [c]), NOT_RUNNING);
      expect(await memberLeft(c, dong)).toBeNull();
    });

    it('Older app after photo on a cancelled challenge', async () => {
      const c = await core();
      const leo = await g.member('Leo');
      await joinCommit(leo, c);
      await cancelOn(c, 28);
      const after = await photo(leo, 'challenge_after');
      await rejects(g.db.as(leo, `select public.set_after_photo($1, $2)`, [c, after]), NOT_RUNNING);
      const rows = await g.db.admin<{ after_photo: string | null }>(
        `select after_photo from public.challenge_members where challenge_id = $1 and user_id = $2`, [c, leo]);
      expect(rows[0]?.after_photo).toBeNull();
    });

    it('Member who had not joined cannot join a cancelled challenge (database)', async () => {
      const c = await core();
      const becky = await g.member('Becky');
      await cancelOn(c, 0);
      await rejects(g.db.as(becky, `select public.join_challenge($1, $2)`, [c, await photo(becky, 'challenge_before')]), CANCELLED);
      const rows = await g.db.admin(`select user_id from public.challenge_members where challenge_id = $1 and user_id = $2`, [c, becky]);
      expect(rows).toHaveLength(0);
    });
  });
});
