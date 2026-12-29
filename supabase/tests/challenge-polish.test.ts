// spec: challenges (Consistency target within the challenge's days) — change challenge-polish
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { TestDb, rejects } from './harness';
import { Group, setupGroup } from './fixtures';

const TODAY = '2026-11-26';
const day = (n: number) => new Date(Date.parse(TODAY + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
const RULE = 'a consistency target cannot be more than the days of the challenge';

let g: Group;
beforeEach(async () => { g = await setupGroup(TODAY); });
afterEach(() => g.db.close());

async function challenge(type: string, start: string, end: string, extra: Record<string, unknown> = {}) {
  const [{ id }] = await g.db.as<{ id: string }>(g.leader,
    `select public.create_challenge($1::jsonb) as id`,
    [JSON.stringify({ name: 'Test', type, start_day: start, end_day: end, ...extra })]);
  return id;
}
const versionOf = async (id: string) =>
  (await g.db.admin<{ version: number }>(`select version from public.challenges where id = $1`, [id]))[0]!.version;
const rowOf = async (id: string) =>
  (await g.db.admin<Record<string, unknown>>(
    `select name, type, target, start_day::text as start_day, end_day::text as end_day
       from public.challenges where id = $1`, [id]))[0]!;
const countChallenges = async () =>
  (await g.db.admin<{ n: number }>(`select count(*)::int as n from public.challenges`))[0]!.n;
const updateAs = (u: string, id: string, version: number, patch: Record<string, unknown>) =>
  g.db.as(u, `select public.update_challenge($1, $2, $3::jsonb)`, [id, version, JSON.stringify(patch)]);

describe('challenges: consistency target within the days', () => {
  it('Target equal to the days is allowed', async () => {
    const c = await challenge('consistency', day(5), day(35), { target: 31 });
    expect(Number((await rowOf(c)).target)).toBe(31);
    const d = await challenge('consistency', day(5), day(35), { target: 26 });
    await updateAs(g.leader, d, await versionOf(d), { end_day: day(30) });
    expect(Number((await rowOf(d)).target)).toBe(26);
  });

  it('Database refuses a target above the days', async () => {
    const before = await countChallenges();
    await rejects(g.db.as(g.leader, `select public.create_challenge($1::jsonb)`,
      [JSON.stringify({ name: 'Test', type: 'consistency', start_day: day(5), end_day: day(35), target: 40 })]), RULE);
    expect(await countChallenges()).toBe(before);

    const c = await challenge('consistency', day(5), day(35), { target: 26 });
    const v = await versionOf(c);
    await rejects(updateAs(g.leader, c, v, { target: 40 }), RULE);
    const r = await rowOf(c);
    expect(Number(r.target)).toBe(26);
    expect(await versionOf(c)).toBe(v);
  });

  it('Older challenge with a larger target keeps it', async () => {
    const [{ id }] = await g.db.admin<{ id: string }>(
      `insert into public.challenges (group_id, name, type, start_day, end_day, target, created_by)
       values ($1, 'Cũ', 'consistency', $2, $3, 35, $4) returning id`,
      [g.id, day(-5), day(24), g.leader]);
    await updateAs(g.leader, id, await versionOf(id), { name: 'Mới' });
    const r = await rowOf(id);
    expect(r.name).toBe('Mới');
    expect(Number(r.target)).toBe(35);
  });

  it('Edit rule triggers on a new type (database)', async () => {
    const c = await challenge('total', day(5), day(35), { target: 40 });
    await rejects(updateAs(g.leader, c, await versionOf(c), { type: 'consistency' }), RULE);
  });

  it('Edit rule triggers on a new target (database)', async () => {
    const c = await challenge('consistency', day(5), day(35), { target: 26 });
    await rejects(updateAs(g.leader, c, await versionOf(c), { target: 40 }), RULE);
  });

  it('Edit rule triggers on a new start day (database)', async () => {
    const c = await challenge('consistency', day(5), day(35), { target: 26 });
    await rejects(updateAs(g.leader, c, await versionOf(c), { start_day: day(16) }), RULE);
  });

  it('Edit rule triggers on a new end day (database)', async () => {
    const c = await challenge('consistency', day(5), day(35), { target: 26 });
    await rejects(updateAs(g.leader, c, await versionOf(c), { end_day: day(24) }), RULE);
  });

  it('Other types ignore the days (database)', async () => {
    const c = await challenge('total', day(5), day(7), { target: 500 });
    await updateAs(g.leader, c, await versionOf(c), { target: 600 });
    expect(Number((await rowOf(c)).target)).toBe(600);
  });
  it('Older challenge with a larger target keeps it (upcoming, database)', async () => {
    const [{ id }] = await g.db.admin<{ id: string }>(
      `insert into public.challenges (group_id, name, type, start_day, end_day, target, created_by)
       values ($1, 'Cũ', 'consistency', $2, $3, 40, $4) returning id`,
      [g.id, day(5), day(35), g.leader]);
    await updateAs(g.leader, id, await versionOf(id), { name: 'Mới' });
    const r = await rowOf(id);
    expect(r.name).toBe('Mới');
    expect(Number(r.target)).toBe(40);
    const v = await versionOf(id);
    await rejects(updateAs(g.leader, id, v, { end_day: day(36) }), RULE);
    expect((await rowOf(id)).end_day).toBe(day(35));
    expect(Number((await rowOf(id)).target)).toBe(40);
    expect(await versionOf(id)).toBe(v);
  });

  it('Database refuses a target above the days for the vice lead', async () => {
    const dong = await g.member('Đông');
    await g.db.as(g.leader, `select public.set_vice_lead($1, true)`, [dong]);
    const c = await challenge('consistency', day(5), day(35), { target: 26 });
    const v = await versionOf(c);
    await rejects(updateAs(dong, c, v, { target: 40 }), RULE);
    expect(Number((await rowOf(c)).target)).toBe(26);
    expect(await versionOf(c)).toBe(v);
  });

  it('A member gets the permission error before the target rule', async () => {
    const m = await g.member('Thành viên');
    const c = await challenge('consistency', day(5), day(35), { target: 26 });
    const v = await versionOf(c);
    await rejects(updateAs(m, c, v, { target: 40 }), 'only the leader can do this');
    expect(Number((await rowOf(c)).target)).toBe(26);
    expect(await versionOf(c)).toBe(v);
  });
});
