// spec: openspec/changes/vice-lead/specs (membership: One leader per group, Invite codes, Levels, Leader appoints the vice lead, Vice lead cannot hand over the leader role; workout-library; workout-assignment; park-sessions; challenges: Photo privacy, Creating challenges; community; daily-log; profile; training-calendar; notifications) — change vice-lead
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { TestDb, rejects } from './harness';
import { Group, setupGroup } from './fixtures';

const TODAY = '2026-11-26';
const TOMORROW = '2026-11-27';
const ITEMS = JSON.stringify([{ section: 'main', exercise: 'pullup', sets: 3, reps: 5 }]);
const PUSH = JSON.stringify([{ section: 'main', exercise: 'pushup', sets: 3, reps: 10 }]);
const FIVE = JSON.stringify(['pullup', 'dips', 'pike', 'squat', 'hollow'].map((exercise) => ({ section: 'main', exercise, sets: 3, reps: 8 })));

let g: Group;
beforeEach(async () => { g = await setupGroup(TODAY); });
afterEach(() => g.db.close());

const appoint = (db: TestDb, leader: string, user: string) =>
  db.as(leader, `select public.set_vice_lead($1, true)`, [user]);
const roleOf = async (user: string) =>
  (await g.db.admin<{ role: string }>(`select role from public.memberships where group_id = $1 and user_id = $2`, [g.id, user]))[0]?.role;
const levelOf = async (user: string) =>
  (await g.db.admin<{ level: string }>(`select level from public.memberships where user_id = $1`, [user]))[0]?.level;
const trains = async (user: string, day: string) =>
  (await g.db.as<{ t: boolean }>(g.leader, `select public.is_training_day($1, $2::date) as t`, [user, day]))[0]?.t;
const queued = (u: string, kind: string) =>
  g.db.admin(`select payload from public.notification_queue where user_id = $1 and kind = $2`, [u, kind]);
const subscribe = (u: string, endpoint: string) =>
  g.db.as(u, `select public.subscribe_push($1, 'key', 'auth')`, [endpoint]);
const record = (u: string, test: string, v: number) => g.db.as(u, `select public.record_test($1, $2)`, [test, v]);
const midMemberWithWorkout = async (name: string) => {
  const id = await g.member(name, 'mid');
  await g.db.as(g.leader, `select public.assign_workout('mid', null, $1, $2, null)`, [`{${TODAY}}`, FIVE]);
  return id;
};
const skip = (u: string, i: number, reason: string) => g.db.as(u, `select public.skip_item($1, $2)`, [i, reason]);

async function challenge(type: string, start: string, end: string, extra: Record<string, unknown> = {}) {
  const [{ id }] = await g.db.as<{ id: string }>(g.leader,
    `select public.create_challenge($1::jsonb) as id`,
    [JSON.stringify({ name: 'Test', type, start_day: start, end_day: end, ...extra })]);
  return id;
}
const beforePhoto = async (u: string) =>
  (await g.db.as<{ id: string }>(u, `select public.add_photo('challenge_before', $1, null, null) as id`, [`${g.id}/${u}/before.jpg`]))[0]!.id;

describe('Requirement: One leader per group', () => {
  it('Appointing a vice lead keeps one leader', async () => {
    const dong = await g.member('Đông');
    await appoint(g.db, g.leader, dong);
    const rows = await g.db.as<{ user_id: string; role: string }>(g.leader,
      `select user_id, role from public.memberships where group_id = $1`, [g.id]);
    expect(rows.filter((r) => r.role === 'leader').map((r) => r.user_id)).toEqual([g.leader]);
    expect(rows.find((r) => r.user_id === dong)?.role).toBe('vice_lead');
  });
});

describe('Requirement: Invite codes', () => {
  it('Vice lead creates an invite code', async () => {
    const [{ code: old }] = await g.db.as<{ code: string }>(g.leader, `select public.create_invite() as code`);
    const dong = await g.member('Đông');
    await appoint(g.db, g.leader, dong);
    const [{ code }] = await g.db.as<{ code: string }>(dong, `select public.create_invite() as code`);
    expect(code).toMatch(/^LVT-[A-Z2-9]{4}$/);
    const [inv] = await g.db.as<{ days: number }>(dong,
      `select round(extract(epoch from expires_at - now()) / 86400) as days from public.invites where code = $1`, [code]);
    expect(Number(inv?.days)).toBe(7);
    const late = await g.db.account('late@example.com');
    await rejects(g.db.as(late, `select public.join_group($1, 'Late')`, [old]), 'invite code is invalid');
  });

  it('Vice lead sees the current invite code', async () => {
    const [{ code }] = await g.db.as<{ code: string }>(g.leader, `select public.create_invite() as code`);
    const dong = await g.member('Đông');
    await appoint(g.db, g.leader, dong);
    const rows = await g.db.as<{ code: string; expires_at: string }>(dong,
      `select code, expires_at::text from public.invites where group_id = $1`, [g.id]);
    expect(rows.map((r) => r.code)).toContain(code);
    expect(rows.find((r) => r.code === code)?.expires_at).toBeTruthy();
  });
});

describe('Requirement: Levels', () => {
  it('Vice lead changes a level', async () => {
    const dong = await g.member('Đông');
    const leo = await g.member('Leo');
    await appoint(g.db, g.leader, dong);
    await g.db.as(dong, `select public.set_level($1, 'mid')`, [leo]);
    expect(await levelOf(leo)).toBe('mid');
  });

  it('Vice lead cannot change the leader\'s level', async () => {
    const dong = await g.member('Đông');
    await appoint(g.db, g.leader, dong);
    await rejects(g.db.as(dong, `select public.set_level($1, 'mid')`, [g.leader]),
      'the vice lead cannot change the leader\'s level or days');
    expect(await levelOf(g.leader)).toBe('adv');
  });

  it('Leader still changes his own level', async () => {
    const dong = await g.member('Đông');
    await appoint(g.db, g.leader, dong);
    await g.db.as(g.leader, `select public.set_level($1, 'mid')`, [g.leader]);
    expect(await levelOf(g.leader)).toBe('mid');
  });
});

describe('Requirement: Leader appoints the vice lead', () => {
  it('Leader makes a member the vice lead', async () => {
    const dong = await g.member('Đông');
    await appoint(g.db, g.leader, dong);
    expect(await roleOf(dong)).toBe('vice_lead');
  });

  it('Leader returns the vice lead to member', async () => {
    const dong = await g.member('Đông');
    await appoint(g.db, g.leader, dong);
    await g.db.as(g.leader, `select public.set_vice_lead($1, false)`, [dong]);
    expect(await roleOf(dong)).toBe('member');
  });

  it('Appointing keeps the level and training days', async () => {
    const dong = await g.member('Đông', 'mid');
    await g.db.as(g.leader, `select public.leader_set_training_days($1, '{1,3,5}')`, [dong]);
    await appoint(g.db, g.leader, dong);
    await g.db.as(g.leader, `select public.set_vice_lead($1, false)`, [dong]);
    expect(await levelOf(dong)).toBe('mid');
    expect(await trains(dong, '2026-11-30')).toBe(true);
    expect(await trains(dong, '2026-12-01')).toBe(false);
  });

  it('A member cannot appoint a vice lead', async () => {
    const leo = await g.member('Leo');
    const becky = await g.member('Becky');
    await rejects(g.db.as(leo, `select public.set_vice_lead($1, true)`, [becky]), 'only the group leader can do this');
    await rejects(g.db.as(leo, `select public.set_vice_lead($1, true)`, [leo]), 'only the group leader can do this');
    expect(await roleOf(becky)).toBe('member');
    expect(await roleOf(leo)).toBe('member');
  });

  it('A vice lead cannot change who is vice lead', async () => {
    const dong = await g.member('Đông');
    const leo = await g.member('Leo');
    await appoint(g.db, g.leader, dong);
    await rejects(g.db.as(dong, `select public.set_vice_lead($1, true)`, [leo]), 'only the group leader can do this');
    await rejects(g.db.as(dong, `select public.set_vice_lead($1, false)`, [dong]), 'only the group leader can do this');
    expect(await roleOf(dong)).toBe('vice_lead');
    expect(await roleOf(leo)).toBe('member');
  });

  it('Leader cannot make themselves the vice lead', async () => {
    await rejects(appoint(g.db, g.leader, g.leader), 'the leader cannot be the vice lead');
    expect(await roleOf(g.leader)).toBe('leader');
  });

  it('Appointing someone outside the group is rejected', async () => {
    const other = await g.db.account('other@example.com');
    await g.db.admin(`select public.bootstrap_group('Another group', $1, 'Other')`, [other]);
    const nobody = await g.db.account('nobody@example.com');
    await rejects(appoint(g.db, g.leader, other), 'not a member of your group');
    await rejects(appoint(g.db, g.leader, nobody), 'not a member of your group');
    expect(await roleOf(other)).toBeUndefined();
    expect(await roleOf(nobody)).toBeUndefined();
  });

  it('Appointing the current vice lead again is rejected', async () => {
    const dong = await g.member('Đông');
    await appoint(g.db, g.leader, dong);
    await rejects(appoint(g.db, g.leader, dong), 'already the vice lead');
    expect(await roleOf(dong)).toBe('vice_lead');
  });

  it('Returning someone who is not vice lead is rejected', async () => {
    const leo = await g.member('Leo');
    await rejects(g.db.as(g.leader, `select public.set_vice_lead($1, false)`, [leo]), 'not the vice lead');
    expect(await roleOf(leo)).toBe('member');
  });

  it('Several vice leads at once', async () => {
    const dong = await g.member('Đông');
    const leo = await g.member('Leo');
    await appoint(g.db, g.leader, dong);
    await appoint(g.db, g.leader, leo);
    expect(await roleOf(dong)).toBe('vice_lead');
    expect(await roleOf(leo)).toBe('vice_lead');
    expect(await roleOf(g.leader)).toBe('leader');
  });

  it('Group without a vice lead', async () => {
    const leo = await g.member('Leo', 'mid');
    await rejects(g.db.as(leo, `select public.assign_workout('mid', null, $1, $2, null)`, [`{${TOMORROW}}`, ITEMS]),
      'only the leader');
    await expect(g.db.as(g.leader, `select public.assign_workout('mid', null, $1, $2, null)`, [`{${TOMORROW}}`, ITEMS]))
      .resolves.toBeDefined();
  });

  it('Returned vice lead loses the leader\'s functions', async () => {
    const dong = await g.member('Đông');
    await appoint(g.db, g.leader, dong);
    await g.db.as(g.leader, `select public.set_vice_lead($1, false)`, [dong]);
    await rejects(g.db.as(dong, `select public.assign_workout('mid', null, $1, $2, null)`, [`{${TOMORROW}}`, ITEMS]),
      'only the leader can do this');
    await rejects(g.db.as(dong, `select public.create_invite()`), 'only the leader can do this');
  });
});

describe('Requirement: Vice lead cannot hand over the leader role', () => {
  it('Vice lead cannot hand over the leader role', async () => {
    const dong = await g.member('Đông');
    const leo = await g.member('Leo');
    await appoint(g.db, g.leader, dong);
    await rejects(g.db.as(dong, `select public.hand_over_leader($1, $2, 'Đông')`, [g.id, dong]), 'permission denied');
    await rejects(g.db.as(dong, `select public.hand_over_leader($1, $2, 'Leo')`, [g.id, leo]), 'permission denied');
    expect(await roleOf(g.leader)).toBe('leader');
  });

  it('Handover to the vice lead makes them the leader', async () => {
    const dong = await g.member('Đông');
    const becky = await g.member('Becky');
    await appoint(g.db, g.leader, dong);
    await appoint(g.db, g.leader, becky);
    await g.db.admin(`select public.hand_over_leader($1, $2, 'Đông')`, [g.id, dong]);
    expect(await roleOf(dong)).toBe('leader');
    expect(await roleOf(g.leader)).toBe('member');
    expect(await roleOf(becky)).toBe('vice_lead');
  });

  it('Handover to someone else keeps the vice lead', async () => {
    const dong = await g.member('Đông');
    const leo = await g.member('Leo');
    await appoint(g.db, g.leader, dong);
    await g.db.admin(`select public.hand_over_leader($1, $2, 'Leo')`, [g.id, leo]);
    expect(await roleOf(leo)).toBe('leader');
    expect(await roleOf(g.leader)).toBe('member');
    expect(await roleOf(dong)).toBe('vice_lead');
  });
});

describe('Requirement: Library is managed by the leader and the vice lead', () => {
  it('Vice lead manages lessons and combos', async () => {
    const dong = await g.member('Đông');
    await appoint(g.db, g.leader, dong);
    const parts = '[{"exercise":"pullup","reps":5},{"exercise":"pushup","reps":10}]';
    await g.db.as(dong, `select public.save_combo(null, '7md', $1)`, [parts]);
    const [{ id }] = await g.db.as<{ id: string }>(dong, `select public.save_lesson(null, 'Pull day A', null, $1) as id`, [ITEMS]);
    const [{ copy }] = await g.db.as<{ copy: string }>(dong, `select public.duplicate_lesson($1) as copy`, [id]);
    await g.db.as(dong, `select public.delete_lesson($1)`, [copy]);
    const combos = await g.db.as<{ code: string }>(dong, `select code from public.combos where code = '7md'`);
    expect(combos).toHaveLength(1);
    const lessons = await g.db.as<{ id: string }>(dong, `select id from public.lessons where group_id = $1`, [g.id]);
    expect(lessons.map((l) => l.id)).toEqual([id]);
  });

  it('Vice lead cannot reuse a combo code', async () => {
    const dong = await g.member('Đông');
    await appoint(g.db, g.leader, dong);
    const parts = '[{"exercise":"pullup","reps":5}]';
    await g.db.as(g.leader, `select public.save_combo(null, '5md', $1)`, [parts]);
    await rejects(g.db.as(dong, `select public.save_combo(null, '5MD', $1)`, [parts]), 'already exists');
  });
});

describe('Requirement: Only the leader and the vice lead assign', () => {
  it('Vice lead assigns a level workout', async () => {
    const dong = await g.member('Đông');
    const leo = await g.member('Leo', 'mid');
    await appoint(g.db, g.leader, dong);
    await g.db.as(dong, `select public.assign_workout('mid', null, $1, $2, null)`, [`{${TOMORROW}}`, ITEMS]);
    const rows = await g.db.as<{ target_level: string }>(dong,
      `select target_level from public.assignment_overview($1::date, $1::date) where target_level = 'mid'`, [TOMORROW]);
    expect(rows).toHaveLength(1);
  });

  it('Vice lead cannot assign a day in the past', async () => {
    const dong = await g.member('Đông');
    await appoint(g.db, g.leader, dong);
    await rejects(g.db.as(dong, `select public.assign_workout('mid', null, '{2026-11-25}', $1, null)`, [ITEMS]),
      'cannot assign a day in the past');
  });

  it('Vice lead deletes a workout', async () => {
    const dong = await g.member('Đông');
    await g.member('Leo', 'mid');
    await appoint(g.db, g.leader, dong);
    await g.db.as(g.leader, `select public.assign_workout('mid', null, $1, $2, null)`, [`{${TOMORROW}}`, ITEMS]);
    const [{ id }] = await g.db.admin<{ id: string }>(
      `select id from public.assignments where group_id = $1 and target_level = 'mid' and day = $2::date`, [g.id, TOMORROW]);
    await g.db.as(dong, `select public.delete_assignment($1)`, [id]);
    const rows = await g.db.admin(
      `select 1 from public.assignments where group_id = $1 and target_level = 'mid' and day = $2::date`, [g.id, TOMORROW]);
    expect(rows).toHaveLength(0);
  });

  it('Vice lead sees the plan', async () => {
    const dong = await g.member('Đông');
    await g.member('Leo', 'mid');
    await appoint(g.db, g.leader, dong);
    await g.db.as(g.leader, `select public.assign_workout('mid', null, $1, $2, null)`, [`{${TOMORROW}}`, ITEMS]);
    const rows = await g.db.as<{ target_level: string; day: string }>(dong,
      `select target_level, day::text from public.assignment_overview($1::date, $1::date) where target_level = 'mid'`, [TOMORROW]);
    expect(rows).toEqual([{ target_level: 'mid', day: TOMORROW }]);
  });

  it('Last save wins between leader and vice lead', async () => {
    const dong = await g.member('Đông');
    await g.member('Leo', 'mid');
    await appoint(g.db, g.leader, dong);
    await g.db.as(g.leader, `select public.assign_workout('mid', null, $1, $2, null)`, [`{${TOMORROW}}`, ITEMS]);
    await g.db.as(dong, `select public.assign_workout('mid', null, $1, $2, null)`, [`{${TOMORROW}}`, PUSH]);
    const rows = await g.db.as<{ items: { exercise: string }[] }>(g.leader,
      `select items from public.assignment_overview($1::date, $1::date) where target_level = 'mid'`, [TOMORROW]);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.items[0]?.exercise).toBe('pushup');
  });
});

describe('Requirement: Event notifications', () => {
  it('Personal workout from the vice lead names the vice lead', async () => {
    const dong = await g.member('Đông');
    const leo = await g.member('Leo', 'mid');
    await appoint(g.db, g.leader, dong);
    await subscribe(leo, 'https://push/leo');
    await g.db.as(dong, `select public.assign_workout(null, $1, $2::date[], $3, null)`, [leo, ['2026-11-27', '2026-11-28'], ITEMS]);
    expect(await queued(leo, 'assigned')).toEqual([{ payload: {
      from: 'Đông', days: ['2026-11-27', '2026-11-28'], edited: false } }]);
  });

  it('Session cancelled by the vice lead', async () => {
    const dong = await g.member('Đông');
    const leo = await g.member('Leo');
    await appoint(g.db, g.leader, dong);
    await subscribe(leo, 'https://push/leo');
    const [{ id }] = await g.db.as<{ id: string }>(g.leader,
      `select public.add_session('2026-11-29', '06:00', 'Test', null, null) as id`);
    await g.db.as(leo, `select public.answer_session($1, true)`, [id]);
    await g.db.as(dong, `select public.cancel_session($1, 'Trời mưa')`, [id]);
    const rows = await queued(leo, 'session_cancelled');
    expect(rows).toHaveLength(1);
    expect((rows[0] as { payload: { reason: string } }).payload.reason).toBe('Trời mưa');
  });
});

describe('Requirement: Fixed weekly schedule', () => {
  it('Vice lead changes the fixed schedule', async () => {
    const dong = await g.member('Đông');
    await appoint(g.db, g.leader, dong);
    await g.db.as(dong, `select public.set_schedule('{1,3}', '18:30')`);
    const rows = await g.db.as<{ dow: number; start: string }>(g.leader,
      `select distinct extract(dow from day)::int as dow, start_time::text as start from public.sessions where kind = 'fixed' order by 1`);
    expect(rows).toEqual([
      { dow: 1, start: '18:30:00' },
      { dow: 3, start: '18:30:00' },
    ]);
  });
});

describe('Requirement: Extra sessions', () => {
  it('Vice lead adds a session', async () => {
    const dong = await g.member('Đông');
    await appoint(g.db, g.leader, dong);
    const [{ id }] = await g.db.as<{ id: string }>(dong,
      `select public.add_session('2026-11-29', '06:00', 'Test chỉ số', 'Test max', null) as id`);
    const rows = await g.db.as<{ kind: string; title: string }>(g.leader,
      `select kind, title from public.sessions where id = $1`, [id]);
    expect(rows[0]).toEqual({ kind: 'extra', title: 'Test chỉ số' });
  });

  it('Member cannot add a session', async () => {
    const leo = await g.member('Leo');
    await rejects(g.db.as(leo, `select public.add_session('2026-11-29', '06:00', 'Test', null, null)`), 'only the leader');
  });
});

describe('Requirement: Cancellation with a reason', () => {
  it('Vice lead cancels a session with a reason', async () => {
    const dong = await g.member('Đông');
    const leo = await g.member('Leo');
    await appoint(g.db, g.leader, dong);
    await g.db.admin(`select public.ensure_fixed_sessions($1)`, [g.id]);
    const [{ id }] = await g.db.admin<{ id: string }>(`select id from public.sessions where day = '2026-12-01'`);
    await g.db.as(dong, `select public.cancel_session($1, 'Trời mưa')`, [id]);
    const rows = await g.db.as<{ cancelled_reason: string }>(leo,
      `select cancelled_reason from public.sessions where id = $1`, [id]);
    expect(rows[0]?.cancelled_reason).toBe('Trời mưa');
    await rejects(g.db.as(leo, `select public.answer_session($1, true)`, [id]), 'cancelled');
  });

  it('Vice lead cannot cancel without a reason', async () => {
    const dong = await g.member('Đông');
    await appoint(g.db, g.leader, dong);
    await g.db.admin(`select public.ensure_fixed_sessions($1)`, [g.id]);
    const [{ id }] = await g.db.admin<{ id: string }>(`select id from public.sessions where day = '2026-12-01'`);
    await rejects(g.db.as(dong, `select public.cancel_session($1, '')`, [id]), 'a reason is required to cancel a session');
  });

  it('Vice lead restores a session', async () => {
    const dong = await g.member('Đông');
    const leo = await g.member('Leo');
    await appoint(g.db, g.leader, dong);
    await g.db.admin(`select public.ensure_fixed_sessions($1)`, [g.id]);
    const [{ id }] = await g.db.admin<{ id: string }>(`select id from public.sessions where day = '2026-12-01'`);
    await g.db.as(dong, `select public.cancel_session($1, 'Trời mưa')`, [id]);
    await g.db.as(dong, `select public.restore_session($1)`, [id]);
    await expect(g.db.as(leo, `select public.answer_session($1, true)`, [id])).resolves.toBeDefined();
  });

  it('Member cannot cancel a session', async () => {
    const leo = await g.member('Leo');
    await g.db.admin(`select public.ensure_fixed_sessions($1)`, [g.id]);
    const [{ id }] = await g.db.admin<{ id: string }>(`select id from public.sessions where day = '2026-12-01'`);
    await rejects(g.db.as(leo, `select public.cancel_session($1, 'Trời mưa')`, [id]), 'only the leader');
  });
});

describe('Requirement: Photo privacy', () => {
  it('Vice lead sees commitment photos', async () => {
    const dong = await g.member('Đông');
    const leo = await g.member('Leo');
    await appoint(g.db, g.leader, dong);
    const c = await challenge('commit', '2026-11-26', '2026-12-25', { min_rate: 0.75 });
    await g.db.as(leo, `select public.join_challenge($1, $2)`, [c, await beforePhoto(leo)]);
    const rows = await g.db.as<{ owner: string }>(dong,
      `select owner from public.photos where kind = 'challenge_before'`);
    expect(rows.map((r) => r.owner)).toEqual([leo]);
  });

  it('A member still sees only their own commitment photos', async () => {
    const dong = await g.member('Đông');
    const leo = await g.member('Leo');
    const becky = await g.member('Becky');
    await appoint(g.db, g.leader, dong);
    const c = await challenge('commit', '2026-11-26', '2026-12-25', { min_rate: 0.75 });
    await g.db.as(leo, `select public.join_challenge($1, $2)`, [c, await beforePhoto(leo)]);
    await g.db.as(becky, `select public.join_challenge($1, $2)`, [c, await beforePhoto(becky)]);
    const rows = await g.db.as<{ owner: string }>(becky,
      `select owner from public.photos where kind = 'challenge_before'`);
    expect(rows.map((r) => r.owner)).toEqual([becky]);
  });
});

describe('Requirement: Creating challenges', () => {
  const core30 = {
    name: 'Core 30 ngày', type: 'commit', start_day: '2026-12-01', end_day: '2026-12-30', min_rate: 0.75, penalty: 'Bao nước',
  };

  it('Vice lead creates a challenge', async () => {
    const dong = await g.member('Đông');
    const leo = await g.member('Leo');
    await appoint(g.db, g.leader, dong);
    await g.db.as(dong, `select public.create_challenge($1::jsonb)`, [JSON.stringify(core30)]);
    const rows = await g.db.as<{ name: string; min_rate: number }>(leo,
      `select name, min_rate::float as min_rate from public.challenges`);
    expect(rows).toEqual([{ name: 'Core 30 ngày', min_rate: 0.75 }]);
  });

  it('Member cannot create a challenge', async () => {
    const leo = await g.member('Leo');
    await rejects(g.db.as(leo, `select public.create_challenge($1::jsonb)`, [JSON.stringify(core30)]), 'only the leader');
  });
});

describe('Requirement: Leader and vice lead see skips', () => {
  it('Skip shown to the vice lead', async () => {
    const dong = await g.member('Đông');
    await appoint(g.db, g.leader, dong);
    const leo = await midMemberWithWorkout('Leo');
    await skip(leo, 3, 'Đau gối');
    const rows = await g.db.as<{ display_name: string; exercise_name: string; reason: string }>(dong,
      `select display_name, exercise_name, reason from public.day_skips($1)`, [TODAY]);
    expect(rows).toEqual([{ display_name: 'Leo', exercise_name: 'Squat', reason: 'Đau gối' }]);
  });

  it('Member cannot read the day\'s skips', async () => {
    const becky = await g.member('Becky');
    await rejects(g.db.as(becky, `select * from public.day_skips($1)`, [TODAY]), 'only the leader');
  });
});

describe('Requirement: Leader and vice lead member view', () => {
  it('Vice lead sees a member\'s attendance', async () => {
    const dong = await g.member('Đông');
    const leo = await g.member('Leo', 'mid');
    await appoint(g.db, g.leader, dong);
    await g.db.admin(`insert into public.member_plans (group_id, user_id, weekdays, effective_from, set_by)
      values ($1, $2, '{1,4,6}', '2026-10-01', $2)`, [g.id, leo]);
    await g.db.admin(`insert into public.day_entries (user_id, group_id, day, completed_at)
      select $1, $2, d::date, d from generate_series('2026-10-29'::date, '2026-11-25'::date, interval '1 day') d
       where extract(dow from d) in (1, 4, 6) order by 3 limit 10`, [leo, g.id]);
    const [a] = await g.db.as<{ done: number; planned: number }>(dong, `select * from public.attendance($1)`, [leo]);
    expect(a).toEqual({ done: 10, planned: 12 });
  });

  it('Vice lead sees a member\'s recent skips', async () => {
    const dong = await g.member('Đông');
    await appoint(g.db, g.leader, dong);
    await g.db.setToday('2026-11-24');
    const leo = await g.member('Leo', 'mid');
    await g.db.as(g.leader, `select public.assign_workout('mid', null, '{2026-11-24}', $1, null)`, [FIVE]);
    await skip(leo, 3, 'Đau gối');
    await g.db.setToday(TODAY);
    const rows = await g.db.as<{ day: string; exercise_name: string; reason: string }>(dong,
      `select day::text as day, exercise_name, reason from public.member_skips($1)`, [leo]);
    expect(rows).toEqual([{ day: '2026-11-24', exercise_name: 'Squat', reason: 'Đau gối' }]);
  });

  it('Strength Score of a private member is hidden from the vice lead', async () => {
    const dong = await g.member('Đông');
    await appoint(g.db, g.leader, dong);
    const leo = await g.member('Leo', 'adv');
    await record(leo, 'pullup', 16);
    await record(leo, 'pushup', 42);
    await record(leo, 'dips', 22);
    await g.db.admin(`update public.profiles set privacy = 'private' where id = $1`, [leo]);
    const [{ s }] = await g.db.as<{ s: number | null }>(dong, `select public.strength_score($1) as s`, [leo]);
    expect(s).toBeNull();
  });

  it('Member cannot read another member\'s attendance', async () => {
    const becky = await g.member('Becky');
    const leo = await g.member('Leo');
    await rejects(g.db.as(becky, `select * from public.attendance($1)`, [leo]), 'only the leader');
  });
});

describe('Requirement: Leader and vice lead override', () => {
  it('Vice lead sets a level\'s default days', async () => {
    const dong = await g.member('Đông');
    const leo = await g.member('Leo');
    await appoint(g.db, g.leader, dong);
    await g.db.as(dong, `select public.set_level_plan('base', '{2,4}')`);
    expect(await trains(leo, TODAY)).toBe(true);
    expect(await trains(leo, '2026-11-30')).toBe(false);
  });

  it('Member cannot set a level\'s default days', async () => {
    const leo = await g.member('Leo');
    await rejects(g.db.as(leo, `select public.set_level_plan('base', '{2,4}')`), 'only the leader');
  });

  it('Vice lead overrides a member\'s days', async () => {
    const dong = await g.member('Đông');
    const leo = await g.member('Leo', 'mid');
    await appoint(g.db, g.leader, dong);
    await g.db.as(dong, `select public.leader_set_training_days($1, '{1,4,6}')`, [leo]);
    expect(await trains(leo, TODAY)).toBe(true);
    expect(await trains(leo, TOMORROW)).toBe(false);
  });

  it('Vice lead cannot change the leader\'s days', async () => {
    const dong = await g.member('Đông');
    await appoint(g.db, g.leader, dong);
    await g.db.as(g.leader, `select public.leader_set_training_days($1, '{2,4}')`, [g.leader]);
    await rejects(g.db.as(dong, `select public.leader_set_training_days($1, '{2,6}')`, [g.leader]),
      'the vice lead cannot change the leader\'s level or days');
    await rejects(g.db.as(dong, `select public.leader_set_training_days($1, null)`, [g.leader]),
      'the vice lead cannot change the leader\'s level or days');
    expect(await trains(g.leader, '2026-12-01')).toBe(true);
  });

  it('Leader still overrides his own days', async () => {
    const dong = await g.member('Đông');
    await appoint(g.db, g.leader, dong);
    await g.db.as(g.leader, `select public.leader_set_training_days($1, '{2,6}')`, [g.leader]);
    expect(await trains(g.leader, '2026-12-01')).toBe(true);
    expect(await trains(g.leader, TODAY)).toBe(false);
  });

  it('Vice lead sees every member\'s schedule', async () => {
    const dong = await g.member('Đông');
    const leo = await g.member('Leo');
    await appoint(g.db, g.leader, dong);
    const rows = await g.db.as<{ user_id: string }>(dong,
      `select user_id from public.member_schedule_overview()`);
    expect(rows.map((r) => r.user_id).sort()).toEqual([g.leader, dong, leo].sort());
  });

  it('Vice lead\'s own days show as self-chosen', async () => {
    const dong = await g.member('Đông');
    await appoint(g.db, g.leader, dong);
    await g.db.as(dong, `select public.set_my_training_days('{1,3,5}')`);
    await g.db.setToday(TOMORROW);
    const rows = await g.db.as<{ user_id: string; self_managed: boolean }>(g.leader,
      `select user_id, self_managed from public.member_schedule_overview()`);
    expect(rows.find((r) => r.user_id === dong)?.self_managed).toBe(true);
    expect(rows.findIndex((r) => r.user_id === dong)).toBeGreaterThan(rows.findIndex((r) => r.user_id === g.leader));
  });

  it('Vice lead sees every member\'s schedule with the role', async () => {
    const dong = await g.member('Đông');
    const leo = await g.member('Leo');
    await appoint(g.db, g.leader, dong);
    const rows = await g.db.as<{ user_id: string; role: string }>(dong,
      `select user_id, role::text as role from public.member_schedule_overview()`);
    const roles = Object.fromEntries(rows.map((r) => [r.user_id, r.role]));
    expect(roles).toEqual({ [g.leader]: 'leader', [dong]: 'vice_lead', [leo]: 'member' });
  });

  it('Member cannot call guard_leader_target directly', async () => {
    const leo = await g.member('Leo');
    await rejects(g.db.as(leo, `select public.guard_leader_target($1, $2)`, [g.id, g.leader]), 'permission denied');
  });
});

describe('Requirement: Group cover is managed by the leader and the vice lead', () => {
  it('Vice lead sets the group cover', async () => {
    const dong = await g.member('Đông');
    await appoint(g.db, g.leader, dong);
    await g.db.as(dong, `select public.add_photo('cover', $1, null, null)`, [`${g.id}/${dong}/cover.jpg`]);
    const rows = await g.db.as<{ id: string }>(dong, `select id from public.photos where kind = 'cover'`);
    expect(rows).toHaveLength(1);
  });

  it('Vice lead removes the group cover', async () => {
    const dong = await g.member('Đông');
    await appoint(g.db, g.leader, dong);
    const [{ id }] = await g.db.as<{ id: string }>(g.leader,
      `select public.add_photo('cover', $1, null, null) as id`, [`${g.id}/${g.leader}/cover.jpg`]);
    const [{ path }] = await g.db.as<{ path: string }>(dong, `select public.group_photo_delete_target($1) as path`, [id]);
    expect(path).toBe(`${g.id}/${g.leader}/cover.jpg`);
  });

  it('A member cannot set the cover', async () => {
    const leo = await g.member('Leo');
    await rejects(g.db.as(leo, `select public.add_photo('cover', $1, null, null)`, [`${g.id}/${leo}/cover.jpg`]), 'only the leader');
  });

  it('A member cannot remove the cover', async () => {
    const leo = await g.member('Leo');
    const [{ id }] = await g.db.as<{ id: string }>(g.leader,
      `select public.add_photo('cover', $1, null, null) as id`, [`${g.id}/${g.leader}/cover.jpg`]);
    await rejects(g.db.as(leo, `select public.group_photo_delete_target($1)`, [id]), 'photo not found or not allowed');
  });
});
