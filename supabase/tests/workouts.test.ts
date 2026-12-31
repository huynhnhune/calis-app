// spec: openspec/specs/workout-library/spec.md and openspec/specs/workout-assignment/spec.md
// "Today" is Thursday 2026-11-26.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { rejects } from './harness';
import { Group, setupGroup } from './fixtures';

let g: Group;
beforeEach(async () => { g = await setupGroup('2026-11-26'); });
afterEach(() => g.db.close());

const items = (list: Array<[string, string, number, number]>) =>
  JSON.stringify(list.map(([section, exercise, sets, reps]) => ({ section, exercise, sets, reps })));

async function assign(target: { level?: string; user?: string }, days: string[], list = items([['main', 'pullup', 4, 6]])) {
  const [{ n }] = await g.db.as<{ n: number }>(g.leader,
    `select public.assign_workout($1::member_level, $2::uuid, $3::date[], $4::jsonb, null) as n`,
    [target.level ?? null, target.user ?? null, days, list]);
  return n;
}

describe('workout-library', () => {
  describe('Requirement: Exercises with units', () => {
    it('Timed exercise', async () => {
      const rows = await g.db.as<{ id: string; unit: string }>(g.leader,
        `select id, unit from public.exercises where id in ('plank', 'pullup') order by id`);
      expect(rows).toEqual([{ id: 'plank', unit: 's' }, { id: 'pullup', unit: 'rep' }]);
    });
  });

  describe('Requirement: Chin-up, Kettlebell swing, Squat jump and Sit-up are in the exercise list', () => {
    it('Leader finds the four new exercises in the workout editor', async () => {
      const rows = await g.db.as<{ id: string; name: string; unit: string }>(g.leader,
        `select id, name, unit from public.exercises where id in ('chinup','kb_swing','squat_jump','situp') order by id`);
      expect(rows).toEqual([
        { id: 'chinup', name: 'Chin-up', unit: 'rep' },
        { id: 'kb_swing', name: 'Kettlebell swing', unit: 'rep' },
        { id: 'situp', name: 'Sit-up', unit: 'rep' },
        { id: 'squat_jump', name: 'Squat jump', unit: 'rep' },
      ]);
      await g.member('Vy', 'base');
      expect(await assign({ level: 'base' }, ['2026-11-27'],
        items([['main', 'chinup', 3, 5], ['main', 'kb_swing', 3, 10], ['main', 'squat_jump', 3, 10], ['main', 'situp', 3, 20]]))).toBe(1);
    });
  });

  describe('Requirement: Combos', () => {
    it('5md', async () => {
      const [{ id }] = await g.db.as<{ id: string }>(g.leader,
        `select public.save_combo(null, '5md', '[{"exercise":"pullup","reps":5},{"exercise":"pushup","reps":10}]') as id`);
      const totals = await g.db.as<{ exercise_id: string; total: number }>(g.leader,
        `select exercise_id, total::int as total from public.combo_totals($1, 10) order by exercise_id`, [id]);
      expect(totals).toEqual([{ exercise_id: 'pullup', total: 50 }, { exercise_id: 'pushup', total: 100 }]);
    });

    it('Duplicate code', async () => {
      const parts = '[{"exercise":"pullup","reps":5}]';
      await g.db.as(g.leader, `select public.save_combo(null, '5md', $1)`, [parts]);
      await rejects(g.db.as(g.leader, `select public.save_combo(null, '5MD', $1)`, [parts]), 'already exists');
    });
  });

  describe('Requirement: Lessons in five sections', () => {
    it('Items are ordered by section', async () => {
      const [{ id }] = await g.db.as<{ id: string }>(g.leader, `select public.save_lesson(null, 'Pull day A', null, $1) as id`,
        [items([['cool', 'stretch', 1, 300], ['warm', 'joints', 1, 120], ['main', 'pullup', 4, 6]])]);
      const rows = await g.db.as<{ section: string }>(g.leader,
        `select section from public.lesson_items where lesson_id = $1 order by position`, [id]);
      expect(rows.map((r) => r.section)).toEqual(['warm', 'main', 'cool']);
      const [{ copy }] = await g.db.as<{ copy: string }>(g.leader, `select public.duplicate_lesson($1) as copy`, [id]);
      expect(await g.db.as(g.leader, `select 1 from public.lesson_items where lesson_id = $1`, [copy])).toHaveLength(3);
    });
  });

  describe('Requirement: Library is managed by the leader and the vice lead', () => {
    it('Member edits a lesson', async () => {
      const leo = await g.member('Leo');
      const [{ id }] = await g.db.as<{ id: string }>(g.leader, `select public.save_lesson(null, 'Push day', null, $1) as id`,
        [items([['main', 'pushup', 4, 12]])]);
      await rejects(g.db.as(leo, `select public.save_lesson($1, 'Hacked', null, '[]')`, [id]), 'only the leader');
      await g.db.as(leo, `update public.lessons set name = 'Hacked' where id = $1`, [id]);
      await g.db.as(leo, `delete from public.lesson_items where lesson_id = $1`, [id]);
      const [l] = await g.db.as<{ name: string; n: number }>(leo,
        `select name, (select count(*)::int from public.lesson_items where lesson_id = $1) as n from public.lessons where id = $1`, [id]);
      expect(l).toEqual({ name: 'Push day', n: 1 });
    });
  });
});

describe('workout-assignment', () => {
  describe('Requirement: Assign to a level or a person', () => {
    it('Personal assignment overrides the level', async () => {
      const dong = await g.member('Đông', 'mid');
      await assign({ level: 'mid' }, ['2026-11-26']);
      await assign({ user: dong }, ['2026-11-26'], items([['main', 'band_pull', 3, 15]]));
      const [a] = await g.db.as<{ target_user: string; items: Array<{ exercise: string }> }>(dong,
        `select target_user, items from public.my_assignment('2026-11-26')`);
      expect(a?.target_user).toBe(dong);
      expect(a?.items.map((i) => i.exercise)).toEqual(['band_pull']);
    });
  });

  describe('Requirement: Assign many days at once', () => {
    it("Next week's training days", async () => {
      await g.member('Becky', 'mid');
      const days = ['2026-11-30', '2026-12-01', '2026-12-03', '2026-12-04', '2026-12-05'];
      expect(await assign({ level: 'mid' }, days)).toBe(5);
      await assign({ level: 'mid' }, ['2026-11-30'], items([['main', 'dips', 4, 8]])); // replaces Monday
      const rows = await g.db.as<{ day: string; first: string }>(g.leader,
        `select a.day::text as day, (select exercise_id from public.assignment_items i where i.assignment_id = a.id order by position limit 1) as first
           from public.assignments a where a.target_level = 'mid' order by a.day`);
      expect(rows.map((r) => r.day)).toEqual(days);
      expect(rows[0]?.first).toBe('dips');
    });
  });

  describe('Requirement: Resting members do not receive workouts', () => {
    it('Whole level rests', async () => {
      await g.member('Vy', 'base');
      await rejects(assign({ level: 'base' }, ['2026-11-26']), 'nobody trains');
    });
  });

  describe('Requirement: Planning view', () => {
    it('Missing days', async () => {
      await g.member('Vy', 'base');
      await g.member('Becky', 'mid');
      await assign({ level: 'mid' }, ['2026-11-26']);
      await assign({ level: 'adv' }, ['2026-11-26']);
      const rows = await g.db.as<{ day: string; level: string; state: string }>(g.leader,
        `select day::text, level::text, state from public.plan_overview('2026-11-26', 7) where day in ('2026-11-26', '2026-11-29')`);
      const st = Object.fromEntries(rows.map((r) => [`${r.day}/${r.level}`, r.state]));
      expect(st).toMatchObject({
        '2026-11-26/base': 'rest', '2026-11-26/mid': 'assigned', '2026-11-26/adv': 'assigned',
        '2026-11-29/base': 'rest', '2026-11-29/mid': 'rest', '2026-11-29/adv': 'missing',
      });
      expect((await g.db.as<{ n: number }>(g.leader, `select public.unassigned_days() as n`))[0]?.n).toBe(6);
    });
  });

  it('Lists workout details in the requested date range for the leader', async () => {
    const leo = await g.member('Leo', 'mid');
    await assign({ level: 'mid' }, ['2026-11-26', '2026-11-27']);
    await assign({ user: leo }, ['2026-11-26']);
    const query = "select target_level, target_user, items from public.assignment_overview('2026-11-26', '2026-11-26')";
    const rows = await g.db.as(g.leader, query);
    expect(rows).toHaveLength(2);
    expect(rows).toEqual(expect.arrayContaining([
      expect.objectContaining({ target_level: 'mid', items: [expect.objectContaining({ exercise: 'pullup', sets: 4, reps: 6 })] }),
      expect.objectContaining({ target_user: leo }),
    ]));
    await rejects(g.db.as(leo, query), 'only the leader');
  });

  // The editor side (asking first, nothing to delete in a new workout) is in apps/web/src/features/assignments/assign.test.tsx.
  describe('Requirement: Deleting a workout', () => {
    let dong: string;
    const id = async (where: string) => (await g.db.as<{ id: string }>(g.leader,
      `select id from public.assignments where day = '2026-11-26' and ${where}`))[0]!.id;
    const mine = async () => (await g.db.as<{ target_user: string | null; items: Array<{ exercise: string }> }>(dong,
      `select target_user, items from public.my_assignment('2026-11-26')`))[0];
    beforeEach(async () => {
      dong = await g.member('Đông', 'mid');
      await assign({ level: 'mid' }, ['2026-11-26']);
      await assign({ user: dong }, ['2026-11-26'], items([['main', 'band_pull', 3, 15]]));
    });

    it('A personal workout deleted', async () => {
      const personal = await id('target_user is not null');
      await g.db.as(g.leader, `select public.delete_assignment($1)`, [personal]);
      const after = await mine();
      expect(after?.target_user).toBeNull();
      expect(after?.items.map((i) => i.exercise)).toEqual(['pullup']);
      expect(await g.db.admin(`select 1 from public.assignment_items where assignment_id = $1`, [personal])).toHaveLength(0);

      await g.db.as(g.leader, `select public.delete_assignment($1)`, [await id(`target_level = 'mid'`)]);
      expect(await mine()).toBeUndefined();
    });

    it('Someone else deletes', async () => {
      const level = await id(`target_level = 'mid'`);
      await rejects(g.db.as(dong, `select public.delete_assignment($1)`, [level]), 'only the leader');
      const other = await g.db.account('other-leader@example.com');
      await g.db.admin(`select public.bootstrap_group('Nhóm khác', $1, 'Khác')`, [other]);
      await g.db.as(other, `select public.delete_assignment($1)`, [level]);
      expect(await g.db.admin(`select 1 from public.assignments where id = $1`, [level])).toHaveLength(1);
    });
  });

  describe('Requirement: Only the leader and the vice lead assign', () => {
    it('Member assigns', async () => {
      const leo = await g.member('Leo', 'mid');
      await rejects(g.db.as(leo, `select public.assign_workout('mid', null, '{2026-11-27}', $1, null)`,
        [items([['main', 'pullup', 1, 1]])]), 'only the leader');
    });
  });
});
