// spec: openspec/changes/edit-challenge/specs/challenges (Who edits and deletes challenges, Cancelling a running challenge, Cancelling while others act) — change edit-challenge
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { rejects } from './harness';
import { Group, setupGroup } from './fixtures';

const TODAY = '2026-11-26';

let g: Group;
beforeEach(async () => { g = await setupGroup(TODAY); });
afterEach(() => g.db.close());

const day = (n: number) => new Date(Date.parse(TODAY + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);

async function challenge(type: string, start: string, end: string, extra: Record<string, unknown> = {}) {
  const [{ id }] = await g.db.as<{ id: string }>(g.leader,
    `select public.create_challenge($1::jsonb) as id`,
    [JSON.stringify({ name: 'Test', type, start_day: start, end_day: end, ...extra })]);
  return id;
}

const appoint = (user: string) => g.db.as(g.leader, `select public.set_vice_lead($1, true)`, [user]);
const nameOf = async (id: string) =>
  (await g.db.admin<{ name: string }>(`select name from public.challenges where id = $1`, [id]))[0]?.name;
const existsRow = async (id: string) =>
  (await g.db.admin(`select id from public.challenges where id = $1`, [id])).length === 1;
const cancelOf = async (id: string) =>
  (await g.db.admin<{ cancelled_on: string | null; cancelled_by: string | null }>(
    `select cancelled_on::text, cancelled_by from public.challenges where id = $1`, [id]))[0];

describe('Requirement: Who edits and deletes challenges', () => {
  it('Member edit is refused by the database', async () => {
    const id = await challenge('consistency', day(-2), day(10), { name: 'Không bỏ buổi', target: 5 });
    const leo = await g.member('Leo');
    await rejects(
      g.db.as(leo, `select public.update_challenge($1, $2, $3::jsonb)`, [id, 0, JSON.stringify({ name: 'Đổi tên' })]),
      /only the leader can do this/);
    expect(await nameOf(id)).toBe('Không bỏ buổi');
  });

  it('Member delete is refused by the database', async () => {
    const id = await challenge('consistency', day(7), day(14), { name: 'Không bỏ buổi', target: 5 });
    const leo = await g.member('Leo');
    await rejects(g.db.as(leo, `select public.delete_challenge($1)`, [id]), /only the leader can do this/);
    expect(await existsRow(id)).toBe(true);
  });

  it('Member cancel is refused by the database', async () => {
    const id = await challenge('total', day(-2), day(10), { name: 'Core 30 ngày', target: 30 });
    const leo = await g.member('Leo');
    await rejects(g.db.as(leo, `select public.cancel_challenge($1)`, [id]), /only the leader can do this/);
    expect((await cancelOf(id))?.cancelled_on).toBeNull();
  });
});

describe('Requirement: Cancelling a running challenge', () => {
  it('Database refuses cancelling an upcoming challenge', async () => {
    const id = await challenge('total', day(7), day(14), { name: 'Không bỏ buổi', target: 5 });
    await rejects(g.db.as(g.leader, `select public.cancel_challenge($1)`, [id]), /only a running challenge can be cancelled/);
    expect((await cancelOf(id))?.cancelled_on).toBeNull();
  });

  it('Database refuses cancelling an ended challenge', async () => {
    const id = await challenge('total', day(-10), day(-2), { name: 'Squat 3.000', target: 3000 });
    await rejects(g.db.as(g.leader, `select public.cancel_challenge($1)`, [id]), /only a running challenge can be cancelled/);
    expect((await cancelOf(id))?.cancelled_on).toBeNull();
  });

  it('Vice lead cancels a running challenge', async () => {
    const id = await challenge('total', day(-2), day(10), { name: 'Chăm chỉ 30 ngày', target: 30 });
    const dong = await g.member('Đông');
    await appoint(dong);
    await g.db.as(dong, `select public.cancel_challenge($1)`, [id]);
    const row = await cancelOf(id);
    expect(row?.cancelled_on).toBe(TODAY);
    expect(row?.cancelled_by).toBe(dong);
  });
});

describe('Requirement: Cancelling while others act', () => {
  it('Cancelling twice', async () => {
    const id = await challenge('total', day(-2), day(10), { name: 'Core 30 ngày', target: 30 });
    const dong = await g.member('Đông');
    await appoint(dong);
    await g.db.as(dong, `select public.cancel_challenge($1)`, [id]);
    const first = await cancelOf(id);
    await rejects(g.db.as(g.leader, `select public.cancel_challenge($1)`, [id]), /this challenge was cancelled and is not running/);
    expect(await cancelOf(id)).toEqual(first);
    expect(first?.cancelled_by).toBe(dong);
  });
});
