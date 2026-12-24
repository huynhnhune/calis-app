// spec: openspec/specs/community/spec.md and openspec/specs/profile/spec.md — "today" is 2026-11-26.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { rejects } from './harness';
import { Group, setupGroup } from './fixtures';

let g: Group;
beforeEach(async () => { g = await setupGroup('2026-11-26'); });
afterEach(() => g.db.close());

const record = (u: string, test: string, v: number) => g.db.as(u, `select public.record_test($1, $2)`, [test, v]);
const metric = (u: string, m: string, v: number, day: string) =>
  g.db.as(u, `select public.record_body_metric($1, $2, $3::date)`, [m, v, day]);

describe('community', () => {
  describe('Requirement: Automatic feed events', () => {
    it('Personal record', async () => {
      const dong = await g.member('Đông', 'mid');
      await record(dong, 'dips', 13);
      await record(dong, 'dips', 15);
      const rows = await g.db.as<{ kind: string; payload: Record<string, unknown> }>(g.leader,
        `select kind, payload from public.feed_events where actor = $1 and kind = 'pr'`, [dong]);
      expect(rows).toEqual([{ kind: 'pr', payload: { test: 'dips', value: 15, previous: 13 } }]);
    });
  });

  describe('Requirement: Reactions and comments', () => {
    it('Toggle a reaction', async () => {
      const leo = await g.member('Leo');
      await record(g.leader, 'pullup', 10);
      await record(g.leader, 'pullup', 12);
      const [{ id }] = await g.db.as<{ id: string }>(leo, `select id from public.feed_events limit 1`);
      await g.db.as(leo, `select public.toggle_reaction($1, 'fire')`, [id]);
      expect(await g.db.as(leo, `select 1 from public.reactions where event_id = $1`, [id])).toHaveLength(1);
      await g.db.as(leo, `select public.toggle_reaction($1, 'fire')`, [id]);
      expect(await g.db.as(leo, `select 1 from public.reactions where event_id = $1`, [id])).toHaveLength(0);
      await g.db.as(leo, `insert into public.comments (event_id, user_id, body) values ($1, $2, 'Đỉnh!')`, [id, leo]);
      expect(await g.db.as(g.leader, `select body from public.comments where event_id = $1`, [id])).toEqual([{ body: 'Đỉnh!' }]);
    });
  });

  describe('Requirement: Pokes', () => {
    it('Poke limit', async () => {
      const leo = await g.member('Leo', 'mid');
      const becky = await g.member('Becky', 'mid');
      await g.db.as(leo, `select public.poke($1)`, [becky]);
      await g.db.as(leo, `select public.poke($1)`, [becky]);
      expect(await g.db.admin(`select 1 from public.pokes where to_user = $1`, [becky])).toHaveLength(1);
      await g.db.as(leo, `select public.confirm_day('2026-11-26', 'self')`);
      await rejects(g.db.as(becky, `select public.poke($1)`, [leo]), 'already confirmed');
    });
  });

  describe('Requirement: Album and sharing', () => {
    it('Challenge photos are excluded', async () => {
      const leo = await g.member('Leo');
      await g.db.as(leo, `select public.add_photo('album', $1, 'Sáng nay', null)`, [`${g.id}/${leo}/a.jpg`]);
      await g.db.as(leo, `select public.add_photo('challenge_before', $1, null, null)`, [`${g.id}/${leo}/b.jpg`]);
      const rows = await g.db.as<{ path: string }>(g.leader, `select path from public.album()`);
      expect(rows.map((r) => r.path)).toEqual([`${g.id}/${leo}/a.jpg`]);
    });
  });

  describe('Requirement: Photo storage', () => {
    it('Path outside the owner\'s folder', async () => {
      const leo = await g.member('Leo');
      const vy = await g.member('Vy');
      await rejects(g.db.as(leo, `select public.add_photo('album', $1, null, null)`, [`${g.id}/${vy}/a.jpg`]), 'own folder');
      await rejects(g.db.as(leo, `select public.add_photo('album', 'a.jpg', null, null)`), 'own folder');
    });
  });
});

describe('profile', () => {
  describe('Requirement: Fitness tests and records', () => {
    it('New personal best', async () => {
      const leo = await g.member('Leo');
      await record(leo, 'pushup', 40);
      await record(leo, 'pushup', 38);
      await record(leo, 'pushup', 42);
      const [r] = await g.db.as<{ best: number; latest: number }>(leo,
        `select best::int, latest::int from public.test_summary($1) where test = 'pushup'`, [leo]);
      expect(r).toEqual({ best: 42, latest: 42 });
    });
  });

  describe('Requirement: Body metrics privacy', () => {
    it('Percent only', async () => {
      const dong = await g.member('Đông', 'mid');
      await metric(dong, 'weight', 75, '2026-10-01');
      await metric(dong, 'weight', 73, '2026-11-20');
      expect(await g.db.as(g.leader, `select * from public.body_metrics where user_id = $1`, [dong])).toHaveLength(0);
      const rows = await g.db.as<{ metric: string; first_value: number | null; last_value: number | null; pct_change: number }>(g.leader,
        `select metric, first_value, last_value, round(pct_change, 1)::float as pct_change from public.body_summary($1)`, [dong]);
      expect(rows).toEqual([{ metric: 'weight', first_value: null, last_value: null, pct_change: -2.7 }]);
    });

    it('Hidden', async () => {
      const vy = await g.member('Vy');
      await g.db.as(vy, `update public.profiles set privacy = 'private' where id = $1`, [vy]);
      await metric(vy, 'waist', 66, '2026-10-01');
      await metric(vy, 'waist', 65, '2026-11-20');
      expect(await g.db.as(g.leader, `select * from public.body_summary($1)`, [vy])).toHaveLength(0);
      expect(await g.db.as(vy, `select * from public.body_summary($1)`, [vy])).toHaveLength(1);
    });
  });

  describe('Requirement: Skills', () => {
    it('Level up', async () => {
      const leo = await g.member('Leo');
      await g.db.as(leo, `select public.record_skill_stage('planche', '12s')`);
      await g.db.as(leo, `select public.record_skill_stage('planche', null)`);
      const [s] = await g.db.as<{ stage: number }>(leo, `select stage from public.skill_progress where user_id = $1 and skill = 'planche'`, [leo]);
      expect(s?.stage).toBe(2);
      expect(await g.db.as(leo, `select 1 from public.feed_events where kind = 'skill' and actor = $1`, [leo])).toHaveLength(2);
    });
  });

  describe('Requirement: Strength Score and strengths', () => {
    it('Strength Score', async () => {
      const leo = await g.member('Leo', 'adv');
      await record(leo, 'pullup', 16);
      await record(leo, 'pushup', 42);
      await record(leo, 'dips', 22);
      await metric(leo, 'weight', 69, '2026-11-25');
      const [{ s }] = await g.db.as<{ s: number }>(leo, `select round(public.strength_score($1), 2)::float as s`, [leo]);
      expect(s).toBe(1.16);
      const vy = await g.member('Vy');
      const [{ s: other }] = await g.db.as<{ s: number | null }>(vy, `select public.strength_score($1) as s`, [leo]);
      expect(other).toBeNull();
    });
  });

  describe('Requirement: Leader and vice lead member view', () => {
    it('Attendance', async () => {
      const dong = await g.member('Đông', 'mid');
      await g.db.admin(`insert into public.member_plans (group_id, user_id, weekdays, effective_from, set_by)
        values ($1, $2, '{1,4,6}', '2026-10-01', $2)`, [g.id, dong]);
      await g.db.admin(`insert into public.day_entries (user_id, group_id, day, completed_at)
        select $1, $2, d::date, d from generate_series('2026-10-29'::date, '2026-11-25'::date, interval '1 day') d
         where extract(dow from d) in (1, 4, 6) order by 3 limit 10`, [dong, g.id]);
      const [a] = await g.db.as<{ done: number; planned: number }>(g.leader, `select * from public.attendance($1)`, [dong]);
      expect(a).toEqual({ done: 10, planned: 12 });
      const leo = await g.member('Leo');
      await rejects(g.db.as(leo, `select * from public.attendance($1)`, [dong]), 'only the leader');
    });
  });
});

describe('profile (change add-leader-management-ui)', () => {
  describe('Requirement: Leader and vice lead member view', () => {
    it('Recent skips', async () => {
      const dong = await g.member('Đông', 'mid');
      await g.db.setToday('2026-11-24');
      const five = JSON.stringify(['pullup', 'squat'].map((exercise) => ({ section: 'main', exercise, sets: 3, reps: 8 })));
      await g.db.as(g.leader, `select public.assign_workout('mid', null, '{2026-11-24}', $1, null)`, [five]);
      await g.db.as(dong, `select public.skip_item(1, 'Đau gối')`);
      await g.db.setToday('2026-11-26');
      const rows = await g.db.as<{ day: string; exercise_name: string; reason: string }>(g.leader,
        `select day::text, exercise_name, reason from public.member_skips($1, 28)`, [dong]);
      expect(rows).toEqual([{ day: '2026-11-24', exercise_name: 'Squat', reason: 'Đau gối' }]);
      const leo = await g.member('Leo');
      await rejects(g.db.as(leo, `select * from public.member_skips($1, 28)`, [dong]), 'only the leader');
    });
  });
});
