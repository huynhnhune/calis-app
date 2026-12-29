// spec: openspec/changes/rep-entry-limit/specs/challenges/spec.md (One entry takes at most 10.000) — "today" is 2026-11-26.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { rejects } from './harness';
import { Group, setupGroup } from './fixtures';

let g: Group;
beforeEach(async () => { g = await setupGroup('2026-11-26'); });
afterEach(() => g.db.close());

const LIMIT = 'one entry takes at most 10000';

async function challenge(type: string, start: string, end: string, extra: Record<string, unknown> = {}) {
  const [{ id }] = await g.db.as<{ id: string }>(g.leader,
    `select public.create_challenge($1::jsonb) as id`,
    [JSON.stringify({ name: 'Test', type, start_day: start, end_day: end, ...extra })]);
  return id;
}
const entryCount = async (c: string) =>
  (await g.db.admin<{ n: number }>(`select count(*)::int as n from public.challenge_entries where challenge_id = $1`, [c]))[0]!.n;
const rankEvents = async () =>
  (await g.db.admin<{ n: number }>(`select count(*)::int as n from public.feed_events where kind = 'challenge_rank'`))[0]!.n;
const totalOf = async (c: string, u: string) =>
  Number((await g.db.admin<{ v: string }>(`select coalesce(sum(value), 0)::text as v from public.challenge_entries where challenge_id = $1 and user_id = $2`, [c, u]))[0]!.v);

describe('rep entry limit', () => {
  it('Database refuses an entry above 10.000', async () => {
    const leo = await g.member('Leo');
    const c = await challenge('progress', '2026-11-11', '2026-12-11', { exercise_id: 'hang' });
    await g.db.as(leo, `select public.join_challenge($1, null)`, [c]);
    await g.db.as(leo, `select public.log_challenge($1, 5000)`, [c]);
    const entries = await entryCount(c);
    const events = await rankEvents();
    await rejects(g.db.as(leo, `select public.log_challenge($1, 10001)`, [c]), LIMIT);
    expect(await entryCount(c)).toBe(entries);
    expect(await rankEvents()).toBe(events);
    const [{ baseline }] = await g.db.admin<{ baseline: string }>(
      `select baseline::text from public.challenge_members where challenge_id = $1 and user_id = $2`, [c, leo]);
    expect(Number(baseline)).toBe(5000);
  });

  it('An entry of exactly 10.000 is saved', async () => {
    const leo = await g.member('Leo');
    const c = await challenge('total', '2026-11-11', '2026-12-11', { target: 100000 });
    await g.db.as(leo, `select public.join_challenge($1, null)`, [c]);
    await g.db.as(leo, `select public.log_challenge($1, 10000)`, [c]);
    expect(await totalOf(c, leo)).toBe(10000);
  });

  it('Several entries on one day still add up', async () => {
    const leo = await g.member('Leo');
    const c = await challenge('total', '2026-11-11', '2026-12-11', { target: 100000 });
    await g.db.as(leo, `select public.join_challenge($1, null)`, [c]);
    await g.db.as(leo, `select public.log_challenge($1, 10000)`, [c]);
    await g.db.as(leo, `select public.log_challenge($1, 10000)`, [c]);
    expect(await totalOf(c, leo)).toBe(20000);
  });

  it('Earlier checks keep their message', async () => {
    const leo = await g.member('Leo');
    const c = await challenge('total', '2026-11-11', '2026-12-11', { target: 100000 });
    await rejects(g.db.as(leo, `select public.log_challenge($1, 20000)`, [c]), 'join the challenge first');
    expect(await entryCount(c)).toBe(0);
  });

  it('Database refuses an entry above 10.000 (total)', async () => {
    const leo = await g.member('Leo');
    const c = await challenge('total', '2026-11-11', '2026-12-11', { target: 100000 });
    await g.db.as(leo, `select public.join_challenge($1, null)`, [c]);
    const entries = await entryCount(c);
    const events = await rankEvents();
    await rejects(g.db.as(leo, `select public.log_challenge($1, 10001)`, [c]), LIMIT);
    expect(await entryCount(c)).toBe(entries);
    expect(await rankEvents()).toBe(events);
  });

  it('An entry of exactly 10.000 is saved (progress)', async () => {
    const leo = await g.member('Leo');
    const c = await challenge('progress', '2026-11-11', '2026-12-11', { exercise_id: 'hang' });
    await g.db.as(leo, `select public.join_challenge($1, null)`, [c]);
    await g.db.as(leo, `select public.log_challenge($1, 10000)`, [c]);
    expect(await totalOf(c, leo)).toBe(10000);
  });

  it('Database refuses an entry of NaN', async () => {
    const leo = await g.member('Leo');
    const c = await challenge('total', '2026-11-11', '2026-12-11', { target: 100000 });
    await g.db.as(leo, `select public.join_challenge($1, null)`, [c]);
    await rejects(g.db.as(leo, `select public.log_challenge($1, 'NaN'::numeric)`, [c]), LIMIT);
    expect(await entryCount(c)).toBe(0);
  });

  it('Check-ins ignore the value', async () => {
    const leo = await g.member('Leo');
    const c = await challenge('consistency', '2026-11-11', '2026-12-11', { target: 5 });
    await g.db.as(leo, `select public.join_challenge($1, null)`, [c]);
    await g.db.as(leo, `select public.log_challenge($1, 10001)`, [c]);
    expect(await totalOf(c, leo)).toBe(1);
  });

  it('Earlier checks keep their message (not running)', async () => {
    const leo = await g.member('Leo');
    const c = await challenge('total', '2026-12-01', '2026-12-11', { target: 100000 });
    await g.db.as(leo, `select public.join_challenge($1, null)`, [c]);
    await rejects(g.db.as(leo, `select public.log_challenge($1, 20000)`, [c]), 'this challenge is not running');
    expect(await entryCount(c)).toBe(0);
  });
});
