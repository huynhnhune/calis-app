// spec: openspec/specs/daily-log/spec.md — "today" is Thursday 2026-11-26.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { rejects } from './harness';
import { Group, setupGroup } from './fixtures';

const TODAY = '2026-11-26';
const FIVE = JSON.stringify(['pullup', 'dips', 'pike', 'squat', 'hollow'].map((exercise) => ({ section: 'main', exercise, sets: 3, reps: 8 })));

let g: Group;
beforeEach(async () => {
  g = await setupGroup(TODAY);
});
afterEach(() => g.db.close());

async function midMemberWithWorkout(name: string) {
  const id = await g.member(name, 'mid');
  await g.db.as(g.leader, `select public.assign_workout('mid', null, $1, $2, null)`, [`{${TODAY}}`, FIVE]);
  return id;
}
const tick = (u: string, i: number) => g.db.as(u, `select public.tick_item($1, true)`, [i]);
const skip = (u: string, i: number, reason: string) => g.db.as(u, `select public.skip_item($1, $2)`, [i, reason]);
const complete = (u: string) => g.db.as(u, `select public.complete_day()`);

describe('Requirement: Tick and skip with a reason', () => {
  it('Skip without a reason', async () => {
    const leo = await midMemberWithWorkout('Leo');
    await rejects(skip(leo, 0, '   '), 'reason');
  });
});

describe('Requirement: Completing a day', () => {
  it('Incomplete list', async () => {
    const leo = await midMemberWithWorkout('Leo');
    for (const i of [0, 1, 2]) await tick(leo, i);
    await rejects(complete(leo), 'every exercise');
  });

  it('All handled', async () => {
    const leo = await midMemberWithWorkout('Leo');
    for (const i of [0, 1, 2, 4]) await tick(leo, i);
    await skip(leo, 3, 'Đau gối');
    await complete(leo);
    const [e] = await g.db.as<{ done: boolean; skips: number }>(leo,
      `select completed_at is not null as done,
              (select count(*)::int from jsonb_array_elements(progress) p where p->>'skip' is not null) as skips
         from public.day_entries where user_id = $1 and day = $2`, [leo, TODAY]);
    expect(e).toEqual({ done: true, skips: 1 });
  });
});

describe('Requirement: History snapshot', () => {
  it('Leader edits after completion', async () => {
    const leo = await midMemberWithWorkout('Leo');
    for (const i of [0, 1, 2, 3, 4]) await tick(leo, i);
    await complete(leo);
    await g.db.as(g.leader, `select public.assign_workout('mid', null, $1, $2, null)`,
      [`{${TODAY}}`, JSON.stringify([{ section: 'main', exercise: 'plank', sets: 3, reps: 45 }])]);
    const [{ log }] = await g.db.as<{ log: { items: Array<{ exercise: string }> } }>(g.leader,
      `select public.day_log($1, $2) as log`, [leo, TODAY]);
    expect(log.items.map((i) => i.exercise)).toEqual(['pullup', 'dips', 'pike', 'squat', 'hollow']);
  });
});

describe('Requirement: Leader and vice lead see skips', () => {
  it('Skip shown to the leader', async () => {
    const dong = await midMemberWithWorkout('Đông');
    await skip(dong, 3, 'Đau gối');
    const rows = await g.db.as<{ display_name: string; exercise_name: string; reason: string }>(g.leader,
      `select display_name, exercise_name, reason from public.day_skips($1)`, [TODAY]);
    expect(rows).toEqual([{ display_name: 'Đông', exercise_name: 'Squat', reason: 'Đau gối' }]);
    await rejects(g.db.as(dong, `select * from public.day_skips($1)`, [TODAY]), 'only the leader');
  });
});

describe('Requirement: Own log only', () => {
  it("Writing someone else's log", async () => {
    const leo = await midMemberWithWorkout('Leo');
    const vy = await g.member('Vy', 'mid');
    await tick(vy, 0);
    await g.db.as(leo, `update public.day_entries set completed_at = now() where user_id = $1`, [vy]);
    await g.db.as(leo, `insert into public.day_entries (user_id, group_id, day, completed_at) values ($1, $2, '2026-11-27', now())`, [vy, g.id])
      .catch(() => undefined);
    const rows = await g.db.admin<{ day: string; done: boolean }>(
      `select day::text, completed_at is not null as done from public.day_entries where user_id = $1`, [vy]);
    expect(rows).toEqual([{ day: TODAY, done: false }]);
  });
});
