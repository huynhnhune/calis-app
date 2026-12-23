// spec: openspec/specs/park-sessions/spec.md
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { rejects } from './harness';
import { Group, setupGroup } from './fixtures';

let g: Group;
beforeEach(async () => { g = await setupGroup('2026-11-26'); }); // a Thursday
afterEach(() => g.db.close());

async function addExtra(day: string, title = 'Test chỉ số', place: string | null = null) {
  const [{ id }] = await g.db.as<{ id: string }>(g.leader,
    `select public.add_session($1::date, '06:00', $2, 'Test max', $3) as id`, [day, title, place]);
  return id;
}

describe('Requirement: Fixed weekly schedule', () => {
  it('Sessions are generated ahead', async () => {
    await g.db.admin(`select public.ensure_fixed_sessions($1)`, [g.id]);
    await g.db.admin(`select public.ensure_fixed_sessions($1)`, [g.id]); // idempotent
    const rows = await g.db.as<{ day: string; start_time: string }>(g.leader,
      `select day::text, start_time::text from public.sessions where kind = 'fixed' order by day`);
    expect(rows).toEqual([
      { day: '2026-11-26', start_time: '18:00:00' },
      { day: '2026-12-01', start_time: '18:00:00' },
      { day: '2026-12-03', start_time: '18:00:00' },
      { day: '2026-12-08', start_time: '18:00:00' },
    ]);
  });

  it('Member cannot change the schedule', async () => {
    const leo = await g.member('Leo');
    await rejects(g.db.as(leo, `select public.set_schedule('{1,3}', '06:00')`), 'only the leader');
    await g.db.as(g.leader, `select public.set_schedule('{1,3}', '06:00')`);
    const rows = await g.db.as<{ dow: number }>(leo,
      `select distinct extract(dow from day)::int as dow from public.sessions where kind = 'fixed' order by 1`);
    expect(rows.map((r) => r.dow)).toEqual([1, 3]);
  });
});

describe('Requirement: Extra sessions', () => {
  it('Leader adds a test session', async () => {
    const leo = await g.member('Leo');
    const id = await addExtra('2026-11-29');
    const rows = await g.db.as<{ kind: string; title: string }>(leo,
      `select kind, title from public.sessions where id = $1`, [id]);
    expect(rows[0]).toEqual({ kind: 'extra', title: 'Test chỉ số' });
    await rejects(addExtra('2026-11-20'), 'past');
  });
});

describe('Requirement: Cancellation with a reason', () => {
  it('Cancel because of an event', async () => {
    const leo = await g.member('Leo');
    await g.db.admin(`select public.ensure_fixed_sessions($1)`, [g.id]);
    const [{ id }] = await g.db.admin<{ id: string }>(`select id from public.sessions where day = '2026-12-01'`);
    await g.db.as(g.leader, `select public.cancel_session($1, 'Công viên đóng cửa do có sự kiện')`, [id]);
    const rows = await g.db.as<{ cancelled_reason: string }>(leo,
      `select cancelled_reason from public.sessions where id = $1`, [id]);
    expect(rows[0]?.cancelled_reason).toBe('Công viên đóng cửa do có sự kiện');
    await rejects(g.db.as(leo, `select public.answer_session($1, true)`, [id]), 'cancelled');
    await g.db.as(g.leader, `select public.restore_session($1)`, [id]);
    await g.db.as(leo, `select public.answer_session($1, true)`, [id]);
  });

  it('Cancel without a reason', async () => {
    const id = await addExtra('2026-11-29');
    await rejects(g.db.as(g.leader, `select public.cancel_session($1, '  ')`, [id]), 'reason');
  });
});

describe('Requirement: Attendance answers', () => {
  it('Going', async () => {
    const leo = await g.member('Leo');
    const id = await addExtra('2026-11-29');
    await g.db.as(leo, `select public.answer_session($1, true)`, [id]);
    const rows = await g.db.as<{ going: boolean }>(g.leader,
      `select going from public.rsvps where session_id = $1 and user_id = $2`, [id, leo]);
    expect(rows[0]?.going).toBe(true);
  });

  it('No change of answer after check-in', async () => {
    const leo = await g.member('Leo');
    await g.db.admin(`select public.ensure_fixed_sessions($1)`, [g.id]);
    const [{ id }] = await g.db.admin<{ id: string }>(`select id from public.sessions where day = '2026-11-26'`);
    await g.db.as(leo, `select public.check_in($1)`, [id]);
    await rejects(g.db.as(leo, `select public.answer_session($1, false)`, [id]), 'already checked in');
    await rejects(g.db.as(leo, `select public.confirm_day('2026-11-26', 'rest')`), 'already checked in');
    await rejects(g.db.as(leo, `select public.confirm_day('2026-11-26', null)`), 'already checked in');
    await g.db.as(leo, `select public.answer_session($1, true)`, [id]);
    const rows = await g.db.as<{ going: boolean }>(g.leader,
      `select going from public.rsvps where session_id = $1 and user_id = $2`, [id, leo]);
    expect(rows[0]?.going).toBe(true);
  });
});

describe('Requirement: Check-in and photos', () => {
  it('Photo without check-in', async () => {
    const leo = await g.member('Leo');
    const vy = await g.member('Vy');
    await g.db.admin(`select public.ensure_fixed_sessions($1)`, [g.id]);
    const [{ id }] = await g.db.admin<{ id: string }>(`select id from public.sessions where day = '2026-11-26'`);
    await g.db.as(leo, `select public.check_in($1)`, [id]);
    await g.db.as(leo, `select public.add_photo('session', $2, null, $1)`, [id, `${g.id}/${leo}/1.jpg`]);
    await rejects(g.db.as(vy, `select public.add_photo('session', $2, null, $1)`, [id, `${g.id}/${vy}/1.jpg`]), 'check in');
    const future = await addExtra('2026-11-29');
    await rejects(g.db.as(leo, `select public.check_in($1)`, [future]), 'day of the session');
  });
});

describe('Requirement: Location', () => {
  it('Session elsewhere', async () => {
    const home = await addExtra('2026-11-29');
    const away = await addExtra('2026-11-30', 'Leo núi', 'Núi Bà Đen');
    const rows = await g.db.as<{ id: string; place: string | null }>(g.leader,
      `select id, place from public.sessions where id in ($1, $2)`, [home, away]);
    expect(Object.fromEntries(rows.map((r) => [r.id, r.place]))).toEqual({ [home]: null, [away]: 'Núi Bà Đen' });
  });
});
