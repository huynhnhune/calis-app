// spec: openspec/changes/challenge-checkin-grid/specs/challenges/spec.md (Check-in day grid, Check-in updates the grid, Check-in grid is read-only and personal, Grid on commit and consistency challenges, Consistency challenge target) — "today" is 2026-12-19.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { rejects } from './harness';
import { Group, setupGroup } from './fixtures';

let g: Group;
beforeEach(async () => { g = await setupGroup('2026-12-19'); });
afterEach(() => g.db.close());

type Cell = { n: number; day: string; state: string };

async function challenge(type: string, start: string, end: string, extra: Record<string, unknown> = {}) {
  const [{ id }] = await g.db.as<{ id: string }>(g.leader,
    `select public.create_challenge($1::jsonb) as id`,
    [JSON.stringify({ name: 'Test', type, start_day: start, end_day: end, ...extra })]);
  return id;
}
const beforePhoto = async (u: string) =>
  (await g.db.as<{ id: string }>(u, `select public.add_photo('challenge_before', $1, null, null) as id`, [`${g.id}/${u}/before.jpg`]))[0]!.id;
const progress = async (c: string, u: string) =>
  (await g.db.as<Record<string, unknown>>(u, `select * from public.commit_progress($1, $2)`, [c, u]))[0]!;
async function checkinDays(c: string, u: string, from: string, n: number) {
  await g.db.admin(`insert into public.challenge_entries (challenge_id, user_id, day, value)
    select $1, $2, d::date, 1 from generate_series($3::date, $3::date + ($4 - 1), interval '1 day') d`, [c, u, from, n]);
}
const cells = (c: string, u: string) =>
  g.db.as<Cell>(u, `select n, day::text as day, state from public.challenge_days($1)`, [c]);
const states = async (c: string, u: string) => (await cells(c, u)).map((x) => x.state);

async function joinedCommit(start: string, end: string) {
  const dong = await g.member('Đông');
  const c = await challenge('commit', start, end, { min_rate: 0.75 });
  await g.db.as(dong, `select public.join_challenge($1, $2)`, [c, await beforePhoto(dong)]);
  return { c, dong };
}

describe('challenges', () => {
  describe('Requirement: Check-in day grid', () => {
    it('One cell per challenge day', async () => {
      const { c, dong } = await joinedCommit('2026-12-01', '2026-12-23');
      const rows = await cells(c, dong);
      expect(rows.map((r) => r.n)).toEqual(Array.from({ length: 23 }, (_, i) => i + 1));
      const days = rows.map((r) => r.day);
      expect(days).toEqual([...days].sort());
    });

    it('Checked-in days and missed days', async () => {
      const { c, dong } = await joinedCommit('2026-12-06', '2026-12-28');
      await checkinDays(c, dong, '2026-12-06', 12);
      const s = await states(c, dong);
      expect(s.slice(0, 12)).toEqual(Array(12).fill('done'));
      expect(s[12]).toBe('missed');
    });

    it('Today before check-in and upcoming days', async () => {
      const { c, dong } = await joinedCommit('2026-12-06', '2026-12-28');
      await checkinDays(c, dong, '2026-12-06', 12);
      const s = await states(c, dong);
      expect(s[13]).toBe('today_open');
      expect(s.slice(14)).toEqual(Array(9).fill('upcoming'));
    });

    it('Checked cells match the day count', async () => {
      const { c, dong } = await joinedCommit('2026-12-01', '2026-12-30');
      await checkinDays(c, dong, '2026-12-18', 2);
      const rows = await cells(c, dong);
      expect(rows).toHaveLength(30);
      const checked = rows.filter((r) => r.state === 'done' || r.state === 'today_done').length;
      expect(checked).toBe(2);
      expect(checked).toBe(Number((await progress(c, dong)).done));
    });

    it('Days before joining show as missed', async () => {
      const leo = await g.member('Leo');
      const c = await challenge('commit', '2026-12-17', '2027-01-15', { min_rate: 0.75 });
      await g.db.as(leo, `select public.join_challenge($1, $2)`, [c, await beforePhoto(leo)]);
      const s = await states(c, leo);
      expect(s.slice(0, 2)).toEqual(['missed', 'missed']);
      expect(s[2]).toBe('today_open');
    });

    it('Upcoming challenge has no today cell', async () => {
      const leo = await g.member('Leo');
      const c = await challenge('commit', '2026-12-20', '2027-01-18', { min_rate: 0.75 });
      await g.db.as(leo, `select public.join_challenge($1, $2)`, [c, await beforePhoto(leo)]);
      expect(await states(c, leo)).toEqual(Array(30).fill('upcoming'));
    });

    it('Ended challenge has no today cell', async () => {
      const leo = await g.member('Leo');
      const c = await challenge('commit', '2026-11-19', '2026-12-18', { min_rate: 0.75 });
      await g.db.admin(`insert into public.challenge_members (challenge_id, user_id) values ($1, $2)`, [c, leo]);
      await checkinDays(c, leo, '2026-11-19', 20);
      const s = await states(c, leo);
      expect(s.filter((x) => x === 'done')).toHaveLength(20);
      expect(s.filter((x) => x === 'missed')).toHaveLength(10);
      expect(s.filter((x) => x.startsWith('today'))).toHaveLength(0);
    });

    it('Today follows Vietnam time', async () => {
      await g.db.admin(`set app.today = ''; set timezone = 'UTC'`);
      const [{ d }] = await g.db.admin<{ d: string }>(`select ((now() at time zone 'Asia/Ho_Chi_Minh')::date)::text as d`);
      const [{ s, e }] = await g.db.admin<{ s: string; e: string }>(
        `select ($1::date - 2)::text as s, ($1::date + 27)::text as e`, [d]);
      const leo = await g.member('Leo');
      const c = await challenge('commit', s, e, { min_rate: 0.75 });
      await g.db.as(leo, `select public.join_challenge($1, $2)`, [c, await beforePhoto(leo)]);
      const row = (await cells(c, leo)).find((r) => r.day === d);
      expect(row?.state).toBe('today_open');
    });
  });

  describe('Requirement: Check-in updates the grid', () => {
    it('Check-in marks today in the grid', async () => {
      const { c, dong } = await joinedCommit('2026-12-01', '2026-12-30');
      expect((await cells(c, dong)).find((r) => r.day === '2026-12-19')?.state).toBe('today_open');
      await g.db.as(dong, `select public.log_challenge($1, 1)`, [c]);
      expect((await cells(c, dong)).find((r) => r.day === '2026-12-19')?.state).toBe('today_done');
    });

    it('Checked-in today survives reload', async () => {
      const { c, dong } = await joinedCommit('2026-12-01', '2026-12-30');
      await g.db.as(dong, `select public.log_challenge($1, 1)`, [c]);
      expect((await cells(c, dong)).find((r) => r.day === '2026-12-19')?.state).toBe('today_done');
    });
  });

  describe('Requirement: Check-in grid is read-only and personal', () => {
    it('Grid shows only my own days', async () => {
      const dong = await g.member('Đông');
      const nhat = await g.member('Nhật');
      const c = await challenge('commit', '2026-12-01', '2026-12-30', { min_rate: 0.75 });
      for (const u of [dong, nhat]) await g.db.as(u, `select public.join_challenge($1, $2)`, [c, await beforePhoto(u)]);
      const before = await cells(c, dong);
      await g.db.as(nhat, `select public.log_challenge($1, 1)`, [c]);
      expect(await cells(c, dong)).toEqual(before);
    });

    it('Member who has not joined sees no grid', async () => {
      const becky = await g.member('Becky');
      const c = await challenge('commit', '2026-12-01', '2026-12-30', { min_rate: 0.75 });
      await rejects(g.db.as(becky, `select * from public.challenge_days($1)`, [c]), 'join the challenge first');
    });
  });

  describe('Requirement: Grid on commit and consistency challenges', () => {
    it('Consistency challenge shows the grid', async () => {
      const leo = await g.member('Leo');
      const c = await challenge('consistency', '2026-12-15', '2027-01-13', { target: 26 });
      await g.db.as(leo, `select public.join_challenge($1, null)`, [c]);
      await g.db.admin(`insert into public.challenge_entries (challenge_id, user_id, day, value)
        values ($1, $2, '2026-12-15', 1), ($1, $2, '2026-12-17', 1)`, [c, leo]);
      const s = await states(c, leo);
      expect(s).toHaveLength(30);
      expect(s.slice(0, 5)).toEqual(['done', 'missed', 'done', 'missed', 'today_open']);
      const [{ value }] = await g.db.as<{ value: number }>(leo,
        `select value::int as value from public.challenge_ranking($1) where user_id = $2`, [c, leo]);
      const checked = (await cells(c, leo)).filter((r) => r.state === 'done' || r.state === 'today_done').length;
      expect(checked).toBe(Number(value));
    });

    it('Rejoining keeps earlier check-ins', async () => {
      const leo = await g.member('Leo');
      const c = await challenge('consistency', '2026-12-15', '2027-01-13', { target: 26 });
      await g.db.setToday('2026-12-15');
      await g.db.as(leo, `select public.join_challenge($1, null)`, [c]);
      await g.db.as(leo, `select public.log_challenge($1, 1)`, [c]);
      await g.db.setToday('2026-12-16');
      await g.db.as(leo, `select public.log_challenge($1, 1)`, [c]);
      await g.db.as(leo, `select public.leave_challenge($1)`, [c]);
      await g.db.setToday('2026-12-19');
      await g.db.as(leo, `select public.join_challenge($1, null)`, [c]);
      expect((await states(c, leo)).slice(0, 5)).toEqual(['done', 'done', 'missed', 'missed', 'today_open']);
    });

    it('Total challenge shows no grid', async () => {
      const leo = await g.member('Leo');
      const c = await challenge('total', '2026-12-01', '2026-12-30', { target: 100 });
      await g.db.as(leo, `select public.join_challenge($1, null)`, [c]);
      await rejects(g.db.as(leo, `select * from public.challenge_days($1)`, [c]), 'this challenge has no check-in days');
    });
  });

  describe('Requirement: Consistency challenge target', () => {
    it('Create consistency challenge with a target', async () => {
      const c = await challenge('consistency', '2026-12-19', '2027-01-18', { target: 26 });
      expect(await g.db.admin(`select target::int as target from public.challenges where id = $1`, [c])).toEqual([{ target: 26 }]);
    });

    it('Consistency challenge without a target is rejected', async () => {
      const [{ n: before }] = await g.db.admin<{ n: number }>(`select count(*)::int as n from public.challenges`);
      const msg = 'a consistency challenge needs a target in whole days';
      await rejects(challenge('consistency', '2026-12-19', '2027-01-18', { target: null }), msg);
      await rejects(challenge('consistency', '2026-12-19', '2027-01-18', { target: 0 }), msg);
      await rejects(challenge('consistency', '2026-12-19', '2027-01-18', { target: 2.5 }), msg);
      const [{ n: after }] = await g.db.admin<{ n: number }>(`select count(*)::int as n from public.challenges`);
      expect(after).toBe(before);
    });
  });
});
