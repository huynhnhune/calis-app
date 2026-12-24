// spec: openspec/specs/training-calendar/spec.md
// "Today" is Thursday 2026-11-26. Level defaults: base Mon/Wed/Fri, mid all but Wed/Sun, adv every day.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { rejects } from './harness';
import { Group, setupGroup } from './fixtures';

let g: Group;
beforeEach(async () => { g = await setupGroup('2026-11-26'); });
afterEach(() => g.db.close());

const trains = async (user: string, day: string) =>
  (await g.db.as<{ t: boolean }>(g.leader, `select public.is_training_day($1, $2::date) as t`, [user, day]))[0]?.t;

async function completedDays(user: string, from: string, to: string) {
  await g.db.admin(`insert into public.day_entries (user_id, group_id, day, mode, completed_at)
    select $1, $2, d::date, 'self', d + interval '19 hours' from generate_series($3::date, $4::date, interval '1 day') d`,
    [user, g.id, from, to]);
}

describe('Requirement: Default training days per level', () => {
  it('Member follows the level default', async () => {
    const vy = await g.member('Vy', 'base');
    expect(await trains(vy, '2026-11-26')).toBe(false); // Thursday
    expect(await trains(vy, '2026-11-27')).toBe(true); // Friday
  });
});

describe('Requirement: Self-chosen training days take effect tomorrow', () => {
  it('Change applies tomorrow', async () => {
    const becky = await g.member('Becky', 'mid');
    await g.db.as(becky, `select public.set_my_training_days('{1,3,5}')`);
    expect(await trains(becky, '2026-11-26')).toBe(true); // today keeps the old plan
    expect(await trains(becky, '2026-11-27')).toBe(true); // Friday
    expect(await trains(becky, '2026-11-28')).toBe(false); // Saturday
    expect(await trains(becky, '2026-12-03')).toBe(false); // next Thursday
  });

  it('Empty plan is rejected', async () => {
    const becky = await g.member('Becky', 'mid');
    await rejects(g.db.as(becky, `select public.set_my_training_days('{}')`), 'at least one');
  });
});

describe('Requirement: Leader and vice lead override', () => {
  it('Shows effective schedules and pending changes to the leader', async () => {
    const dong = await g.member('Đông', 'mid');
    const becky = await g.member('Becky', 'mid');
    await g.db.as(g.leader, `select public.leader_set_training_days($1, '{1,4,6}')`, [dong]);
    await g.db.as(becky, `select public.set_my_training_days('{1,3,5}')`);
    const overview = 'select user_id, days, own_plan, pending_from::text from public.member_schedule_overview()';
    const rows = await g.db.as(g.leader, overview);
    expect(rows).toEqual(expect.arrayContaining([
      { user_id: dong, days: [1, 4, 6], own_plan: true, pending_from: null },
      { user_id: becky, days: [1, 2, 4, 5, 6], own_plan: false, pending_from: '2026-11-27' },
    ]));
    await rejects(g.db.as(becky, overview), 'only the leader');
  });

  it('Override for an injured member', async () => {
    const dong = await g.member('Đông', 'mid');
    await g.db.as(g.leader, `select public.leader_set_training_days($1, '{1,4,6}')`, [dong]);
    expect(await trains(dong, '2026-11-26')).toBe(true); // Thursday, from today
    expect(await trains(dong, '2026-11-27')).toBe(false); // Friday
    const leo = await g.member('Leo');
    await rejects(g.db.as(leo, `select public.leader_set_training_days($1, '{1}')`, [dong]), 'only the leader');
  });
});

describe('Requirement: Daily confirmation', () => {
  it('Confirm park', async () => {
    const leo = await g.member('Leo', 'adv');
    await g.db.admin(`select public.ensure_fixed_sessions($1)`, [g.id]);
    await g.db.as(leo, `select public.confirm_day('2026-11-26', 'park')`);
    const rows = await g.db.as<{ going: boolean }>(g.leader,
      `select r.going from public.rsvps r join public.sessions s on s.id = r.session_id
        where s.day = '2026-11-26' and r.user_id = $1`, [leo]);
    expect(rows[0]?.going).toBe(true);
    await g.db.as(leo, `select public.confirm_day('2026-11-26', 'self')`);
    const after = await g.db.as<{ going: boolean }>(g.leader,
      `select r.going from public.rsvps r join public.sessions s on s.id = r.session_id
        where s.day = '2026-11-26' and r.user_id = $1`, [leo]);
    expect(after[0]?.going).toBe(false);
  });

  it('Past days cannot be confirmed', async () => {
    const leo = await g.member('Leo', 'adv');
    await rejects(g.db.as(leo, `select public.confirm_day('2026-11-25', 'self')`), 'past');
  });
});

describe('Requirement: Who trains on a day', () => {
  it('Group summary', async () => {
    const a = await g.member('A', 'mid');
    const b = await g.member('B', 'mid');
    const c = await g.member('C', 'mid');
    await g.member('D', 'base'); // planned rest on Thursday
    await g.member('E', 'mid'); // trains, not confirmed
    for (const u of [a, b, c]) await g.db.as(u, `select public.confirm_day('2026-11-26', 'self')`);
    const rows = await g.db.as<{ status: string; n: number }>(a,
      `select status, count(*)::int as n from public.day_roster('2026-11-26') group by status order by status`);
    expect(Object.fromEntries(rows.map((r) => [r.status, r.n]))).toEqual({ self: 3, rest: 1, none: 2 });
  });
});

describe('Requirement: Streak for daily trainers only', () => {
  it('Daily trainer rests', async () => {
    const leo = await g.member('Leo', 'adv');
    await completedDays(leo, '2026-11-03', '2026-11-25');
    expect((await g.db.as<{ s: number }>(leo, `select public.streak($1) as s`, [leo]))[0]?.s).toBe(23);
    await g.db.as(leo, `select public.confirm_day('2026-11-26', 'rest')`);
    expect((await g.db.as<{ s: number }>(leo, `select public.streak($1) as s`, [leo]))[0]?.s).toBe(0);
  });

  it('Changing mind the same day', async () => {
    const leo = await g.member('Leo', 'adv');
    await completedDays(leo, '2026-11-03', '2026-11-25');
    await g.db.as(leo, `select public.confirm_day('2026-11-26', 'rest')`);
    await g.db.as(leo, `select public.confirm_day('2026-11-26', 'self')`);
    expect((await g.db.as<{ s: number }>(leo, `select public.streak($1) as s`, [leo]))[0]?.s).toBe(23);
  });

  it('Member with rest days has no streak', async () => {
    const vy = await g.member('Vy', 'base');
    await completedDays(vy, '2026-11-20', '2026-11-25');
    expect((await g.db.as<{ s: number | null }>(vy, `select public.streak($1) as s`, [vy]))[0]?.s).toBeNull();
  });
});

describe('Requirement: Weekly count', () => {
  it('Weekly progress', async () => {
    const becky = await g.member('Becky', 'mid');
    await g.db.admin(`insert into public.member_plans (group_id, user_id, weekdays, effective_from, set_by)
      values ($1, $2, '{1,3,5,6}', '2026-11-01', $2)`, [g.id, becky]);
    await completedDays(becky, '2026-11-23', '2026-11-23');
    await completedDays(becky, '2026-11-25', '2026-11-25');
    const [w] = await g.db.as<{ done: number; planned: number }>(becky, `select * from public.week_count($1)`, [becky]);
    expect(w).toEqual({ done: 2, planned: 4 });
  });
});
