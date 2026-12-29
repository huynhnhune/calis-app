// spec: challenges (Editing an upcoming challenge, Only changed fields count, New start day not in the past, Editing a running challenge, Ended challenge is locked, Saving after the challenge changed) — change edit-challenge
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { TestDb, rejects } from './harness';
import { Group, setupGroup } from './fixtures';

const TODAY = '2026-11-26';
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
const beforePhoto = async (u: string) =>
  (await g.db.as<{ id: string }>(u, `select public.add_photo('challenge_before', $1, null, null) as id`, [`${g.id}/${u}/before.jpg`]))[0]!.id;
const versionOf = async (id: string) =>
  (await g.db.admin<{ version: number }>(`select version from public.challenges where id = $1`, [id]))[0]!.version;
const rowOf = async (id: string) =>
  (await g.db.admin<Record<string, unknown>>(
    `select name, type, target, min_rate, penalty, description, reward, exercise_id,
            start_day::text as start_day, end_day::text as end_day
       from public.challenges where id = $1`, [id]))[0]!;
const membersOf = async (id: string) =>
  (await g.db.admin<{ n: number }>(`select count(*)::int as n from public.challenge_members where challenge_id = $1 and left_at is null`, [id]))[0]!.n;
const updateAs = (u: string, id: string, version: number, patch: Record<string, unknown>) =>
  g.db.as(u, `select public.update_challenge($1, $2, $3::jsonb)`, [id, version, JSON.stringify(patch)]);

describe('challenges: editing rules', () => {
  it('Change every field before anyone joins', async () => {
    const c = await challenge('commit', day(5), day(30), { min_rate: 0.75, description: 'Cũ' });
    const v = await versionOf(c);
    await updateAs(g.leader, c, v, {
      type: 'consistency', target: 20, start_day: day(6), end_day: day(40),
      description: 'Mô tả mới', min_rate: null,
    });
    const r = await rowOf(c);
    expect(r.type).toBe('consistency');
    expect(Number(r.target)).toBe(20);
    expect(r.start_day).toBe(day(6));
    expect(r.end_day).toBe(day(40));
    expect(r.description).toBe('Mô tả mới');
    expect(r.min_rate).toBeNull();
  });

  it('Change days with participants keeps them joined', async () => {
    const c = await challenge('consistency', day(7), day(60), { target: 26 });
    for (let i = 0; i < 7; i++) {
      const u = await g.member(`Thành viên ${i}`);
      await g.db.as(u, `select public.join_challenge($1, null)`, [c]);
    }
    await updateAs(g.leader, c, await versionOf(c), { start_day: day(8) });
    expect((await rowOf(c)).start_day).toBe(day(8));
    expect(await membersOf(c)).toBe(7);
  });

  it('Database refuses a new type with participants', async () => {
    const c = await challenge('consistency', day(7), day(60), { target: 26 });
    const leo = await g.member('Leo');
    await g.db.as(leo, `select public.join_challenge($1, null)`, [c]);
    await rejects(updateAs(g.leader, c, await versionOf(c), { type: 'total' }),
      'members have joined, so the type cannot change');
    expect((await rowOf(c)).type).toBe('consistency');
  });

  it('Database refuses a wrong consistency target on edit', async () => {
    const c = await challenge('consistency', day(7), day(60), { target: 26 });
    await rejects(updateAs(g.leader, c, await versionOf(c), { target: 0 }),
      'a consistency challenge needs a target in whole days');
    expect(Number((await rowOf(c)).target)).toBe(26);
  });

  it('Name-only save on a running progress challenge', async () => {
    const c = await challenge('progress', day(-5), day(20), { exercise_id: 'hang' });
    const before = await versionOf(c);
    await updateAs(g.leader, c, before, { name: 'Treo xà lâu hơn' });
    const r = await rowOf(c);
    expect(r.name).toBe('Treo xà lâu hơn');
    expect(r.exercise_id).toBe('hang');
    expect(await versionOf(c)).toBe(before + 1);
  });

  it('Unchanged locked field sent with its saved value', async () => {
    const c = await challenge('commit', day(-3), day(27), { min_rate: 0.75 });
    await updateAs(g.leader, c, await versionOf(c), { name: 'Core 30 ngày mới', end_day: day(27) });
    expect((await rowOf(c)).name).toBe('Core 30 ngày mới');
  });

  it('Database refuses a blank name', async () => {
    const c = await challenge('commit', day(-3), day(27), { min_rate: 0.75 });
    await rejects(updateAs(g.leader, c, await versionOf(c), { name: '   ' }), 'a challenge needs a name');
    expect((await rowOf(c)).name).toBe('Test');
  });

  it('Database refuses a start day in the past', async () => {
    const c = await challenge('consistency', day(7), day(60), { target: 26 });
    await rejects(updateAs(g.leader, c, await versionOf(c), { start_day: day(-1) }),
      'the start day cannot be before today');
    expect((await rowOf(c)).start_day).toBe(day(7));
  });

  it('Rename a running challenge', async () => {
    const c = await challenge('commit', day(-3), day(27), { min_rate: 0.75, name: 'Core 30 ngày' });
    const leo = await g.member('Leo');
    await g.db.as(leo, `select public.join_challenge($1, $2)`, [c, await beforePhoto(leo)]);
    const members = await membersOf(c);
    await updateAs(g.leader, c, await versionOf(c), {
      name: 'Core 30 ngày tháng 12', description: 'Mô tả mới', reward: 'Bữa trưa',
    });
    const r = await rowOf(c);
    expect(r.name).toBe('Core 30 ngày tháng 12');
    expect(r.description).toBe('Mô tả mới');
    expect(r.reward).toBe('Bữa trưa');
    expect(r.start_day).toBe(day(-3));
    expect(r.end_day).toBe(day(27));
    expect(await membersOf(c)).toBe(members);
  });

  it('Database refuses a new end day on a running challenge', async () => {
    const c = await challenge('commit', day(-3), day(27), { min_rate: 0.75, name: 'Core 30 ngày' });
    await rejects(updateAs(g.leader, c, await versionOf(c), { end_day: day(40) }),
      'a started challenge only takes');
    expect((await rowOf(c)).end_day).toBe(day(27));
  });

  it('Database refuses a new penalty on a running challenge', async () => {
    const c = await challenge('commit', day(-3), day(27), { min_rate: 0.75, name: 'Core 30 ngày' });
    await rejects(updateAs(g.leader, c, await versionOf(c), { penalty: 'Phạt 50k' }),
      'a started challenge only takes');
    await rejects(updateAs(g.leader, c, await versionOf(c), { min_rate: 0.5 }),
      'a started challenge only takes');
    const r = await rowOf(c);
    expect(r.penalty).toBeNull();
    expect(Number(r.min_rate)).toBe(0.75);
  });

  it('Database refuses renaming an ended challenge', async () => {
    const c = await challenge('commit', day(-30), day(-1), { min_rate: 0.75, name: 'Squat 3.000' });
    await rejects(updateAs(g.leader, c, await versionOf(c), { name: 'Squat 3.000 mới' }),
      'an ended challenge cannot be edited');
    expect((await rowOf(c)).name).toBe('Squat 3.000');
  });

  it('Challenge starts while the form is open', async () => {
    const c = await challenge('consistency', day(1), day(60), { target: 26, name: 'Không bỏ buổi' });
    const version = await versionOf(c);
    await g.db.setToday(day(1));
    await rejects(updateAs(g.leader, c, version, { end_day: day(70) }), 'a started challenge only takes');
    expect((await rowOf(c)).end_day).toBe(day(60));
  });

  it('Name-only save after the start is kept', async () => {
    const c = await challenge('consistency', day(1), day(60), { target: 26, name: 'Không bỏ buổi' });
    const version = await versionOf(c);
    await g.db.setToday(day(1));
    await updateAs(g.leader, c, version, { name: 'Không bỏ buổi mới' });
    expect((await rowOf(c)).name).toBe('Không bỏ buổi mới');
  });

  it('Challenge ends while the form is open', async () => {
    const c = await challenge('commit', day(-5), day(0), { min_rate: 0.75, name: 'Core ngắn' });
    const version = await versionOf(c);
    await g.db.setToday(day(1));
    await rejects(updateAs(g.leader, c, version, { name: 'Core ngắn mới' }), 'an ended challenge cannot be edited');
    expect((await rowOf(c)).name).toBe('Core ngắn');
  });

  it('Someone joins while the type is being changed', async () => {
    const c = await challenge('commit', day(5), day(30), { min_rate: 0.75, name: 'Core 5 ngày' });
    const version = await versionOf(c);
    const leo = await g.member('Leo');
    await g.db.as(leo, `select public.join_challenge($1, $2)`, [c, await beforePhoto(leo)]);
    await rejects(updateAs(g.leader, c, version, { type: 'total', min_rate: null }),
      'members have joined, so the type cannot change');
    expect((await rowOf(c)).type).toBe('commit');
  });
});

describe('challenges: editing rules (database)', () => {
  it('Vice lead edits a challenge (database)', async () => {
    const dong = await g.member('Đông');
    await g.db.as(g.leader, `select public.set_vice_lead($1, true)`, [dong]);
    const c = await challenge('commit', day(5), day(30), { min_rate: 0.75, name: 'Tên cũ' });
    await updateAs(dong, c, await versionOf(c), { name: 'Tên mới của Đông' });
    expect((await rowOf(c)).name).toBe('Tên mới của Đông');
  });

  it('Type unlocks when the only participant left (database)', async () => {
    const c = await challenge('consistency', day(5), day(30), { target: 5 });
    const leo = await g.member('Leo');
    await g.db.as(leo, `select public.join_challenge($1, null)`, [c]);
    await g.db.as(leo, `select public.leave_challenge($1)`, [c]);
    await updateAs(g.leader, c, await versionOf(c), { type: 'total' });
    expect((await rowOf(c)).type).toBe('total');
  });

  it('Moving the start to today starts the challenge (database)', async () => {
    const c = await challenge('consistency', day(5), day(30), { target: 5 });
    const leo = await g.member('Leo');
    await g.db.as(leo, `select public.join_challenge($1, null)`, [c]);
    await updateAs(g.leader, c, await versionOf(c), { start_day: TODAY });
    expect((await rowOf(c)).start_day).toBe(TODAY);
    await g.db.as(leo, `select public.log_challenge($1, 1)`, [c]);
    const entries = await g.db.admin<{ n: number }>(
      `select count(*)::int as n from public.challenge_entries where challenge_id = $1 and user_id = $2`, [c, leo]);
    expect(entries[0]!.n).toBe(1);
  });
});

describe('challenges: editing rules (checks)', () => {
  it('Database refuses an end day before the start day (database)', async () => {
    const c = await challenge('consistency', day(5), day(30), { target: 5 });
    const version = await versionOf(c);
    await rejects(updateAs(g.leader, c, version, { end_day: day(4) }), 'the end day cannot be before the start day');
    await rejects(updateAs(g.leader, c, version, { start_day: day(31) }), 'the end day cannot be before the start day');
    const r = await rowOf(c);
    expect(r.start_day).toBe(day(5));
    expect(r.end_day).toBe(day(30));
    expect(await versionOf(c)).toBe(version);
  });

  it('Database refuses a minimum rate outside 0 to 1 (database)', async () => {
    const c = await challenge('commit', day(5), day(30), { min_rate: 0.75 });
    const version = await versionOf(c);
    await rejects(updateAs(g.leader, c, version, { min_rate: 0 }), 'the minimum rate must be above 0 and at most 1');
    await rejects(updateAs(g.leader, c, version, { min_rate: 1.1 }), 'the minimum rate must be above 0 and at most 1');
    expect(Number((await rowOf(c)).min_rate)).toBe(0.75);
    expect(await versionOf(c)).toBe(version);
    await updateAs(g.leader, c, version, { min_rate: 1 });
    expect(Number((await rowOf(c)).min_rate)).toBe(1);
  });

  it('Database refuses an unknown field (database)', async () => {
    const c = await challenge('commit', day(5), day(30), { min_rate: 0.75, name: 'Tên gốc' });
    const version = await versionOf(c);
    await rejects(updateAs(g.leader, c, version, { name: 'Tên mới', created_by: g.leader }), 'unknown challenge field');
    expect((await rowOf(c)).name).toBe('Tên gốc');
    expect(await versionOf(c)).toBe(version);
  });
});
