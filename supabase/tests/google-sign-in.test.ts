// spec: membership (Access only for members, Sign out, Leader signs in with Google, Joining with a code) — change google-sign-in
// "Today" is Thursday 2026-11-26.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Row, rejects } from './harness';
import { Group, setupGroup } from './fixtures';

let g: Group;
beforeEach(async () => { g = await setupGroup('2026-11-26'); });
afterEach(() => g.db.close());

const NOBODY = '00000000-0000-0000-0000-000000000000';
const items = JSON.stringify([{ section: 'main', exercise: 'pullup', sets: 4, reps: 6 }]);

type Run = (sql: string, params?: unknown[]) => Promise<Row[]>;

async function groupReads(run: Run, self: string) {
  return {
    memberships: (await run(`select * from public.memberships`)).length,
    profiles: (await run(`select * from public.profiles where id <> $1`, [self])).length,
    assignments: (await run(`select * from public.assignments`)).length,
    sessions: (await run(`select * from public.sessions`)).length,
    challenges: (await run(`select * from public.challenges`)).length,
    feed_events: (await run(`select * from public.feed_events`)).length,
    day_roster: (await run(`select * from public.day_roster('2026-11-26')`)).length,
  };
}

async function seedGroupData(): Promise<string> {
  const member = await g.member('Mai', 'mid');
  await g.db.as(g.leader, `select public.add_session('2026-11-27', '06:00', 'Test', null, null)`);
  const [{ id: session }] = await g.db.as<{ id: string }>(g.leader,
    `select public.add_session('2026-11-28', '06:00', 'Test huỷ', null, null) as id`);
  await g.db.as(g.leader, `select public.cancel_session($1, 'Trời mưa')`, [session]);
  await g.db.as(g.leader,
    `select public.assign_workout('mid', null, '{2026-11-27}', $1::jsonb, null)`, [items]);
  await g.db.as(g.leader,
    `select public.create_challenge($1::jsonb)`,
    [JSON.stringify({ name: 'Test', type: 'commit', start_day: '2026-11-26', end_day: '2026-12-25', min_rate: 0.75 })]);
  return member;
}

describe('membership', () => {
  it('Signed-in non-member reads no group data', async () => {
    const member = await seedGroupData();
    const member_reads = await groupReads((sql, p) => g.db.as(member, sql, p), member);
    for (const [table, n] of Object.entries(member_reads)) expect(n, `member sees ${table}`).toBeGreaterThanOrEqual(1);

    const outsider = await g.db.account('outsider@example.com');
    const reads = await groupReads((sql, p) => g.db.as(outsider, sql, p), outsider);
    expect(reads).toEqual({
      memberships: 0, profiles: 0, assignments: 0, sessions: 0,
      challenges: 0, feed_events: 0, day_roster: 0,
    });
  });

  it('Signed-out visitor reads no group data', async () => {
    await seedGroupData();
    const reads = await groupReads((sql, p) => g.db.anon(sql, p), NOBODY);
    expect(reads).toEqual({
      memberships: 0, profiles: 0, assignments: 0, sessions: 0,
      challenges: 0, feed_events: 0, day_roster: 0,
    });
  });

  it('Signed-out session cannot read group data', async () => {
    const member = await seedGroupData();
    const memberReads = await groupReads((sql, p) => g.db.as(member, sql, p), member);
    expect(Object.values(memberReads).every((n) => n >= 1)).toBe(true);

    const anonReads = await groupReads((sql, p) => g.db.anon(sql, p), NOBODY);
    expect(Object.values(anonReads).every((n) => n === 0)).toBe(true);
  });

  it("Leader's Google account becomes the leader", async () => {
    const google = await g.db.account('google@example.com');
    await g.db.admin('select public.hand_over_leader($1, $2, $3)', [g.id, google, 'Phi Le']);

    const [{ role: newRole }] = await g.db.admin<{ role: string }>(
      'select role from public.memberships where user_id = $1', [google]);
    expect(newRole).toBe('leader');

    const [{ n: leaders }] = await g.db.admin<{ n: number }>(
      `select count(*)::int as n from public.memberships where group_id = $1 and role = 'leader'`, [g.id]);
    expect(leaders).toBe(1);

    const [{ role: oldRole }] = await g.db.admin<{ role: string }>(
      'select role from public.memberships where user_id = $1', [g.leader]);
    expect(oldRole).toBe('member');

    const [{ code }] = await g.db.as<{ code: string }>(google, 'select public.create_invite() as code');
    expect(code).toMatch(/^LVT-[A-Z2-9]{4}$/);

    const member = await g.member('Leo');
    await rejects(g.db.as(member, 'select public.hand_over_leader($1, $2, $3)', [g.id, member, 'Leo']), 'permission denied');
    await rejects(g.db.anon('select public.hand_over_leader($1, $2, $3)', [g.id, member, 'Leo']), 'permission denied');

    await rejects(g.db.admin('select public.hand_over_leader($1, $2, $3)',
      ['00000000-0000-0000-0000-000000000001', google, 'Phi Le']), 'no such group');
    await rejects(g.db.admin('select public.hand_over_leader($1, $2, $3)',
      [g.id, '00000000-0000-0000-0000-000000000002', 'Phi Le']), 'no such account');

    await g.db.admin('select public.hand_over_leader($1, $2, $3)', [g.id, google, 'Phi Le']);
    const [{ role: againNew }] = await g.db.admin<{ role: string }>(
      'select role from public.memberships where user_id = $1', [google]);
    const [{ role: againOld }] = await g.db.admin<{ role: string }>(
      'select role from public.memberships where user_id = $1', [g.leader]);
    const [{ n: againLeaders }] = await g.db.admin<{ n: number }>(
      `select count(*)::int as n from public.memberships where group_id = $1 and role = 'leader'`, [g.id]);
    expect(againNew).toBe('leader');
    expect(againOld).toBe('member');
    expect(againLeaders).toBe(1);
  });

  it('Invalid code shows a Vietnamese message', async () => {
    const outsider = await g.db.account('outsider@example.com');
    await rejects(g.db.as(outsider, `select public.join_group('LVT-ZZZZ', 'Leo')`), 'invite code is invalid');
    const rows = await g.db.admin('select 1 from public.memberships where user_id = $1', [outsider]);
    expect(rows).toHaveLength(0);
  });

  it('Replaced code is rejected as invalid', async () => {
    const [{ code: first }] = await g.db.as<{ code: string }>(g.leader, 'select public.create_invite() as code');
    await g.db.as(g.leader, 'select public.create_invite()');
    const outsider = await g.db.account('outsider@example.com');
    await rejects(g.db.as(outsider, 'select public.join_group($1, $2)', [first, 'Leo']), 'invite code is invalid');
    const rows = await g.db.admin('select 1 from public.memberships where user_id = $1', [outsider]);
    expect(rows).toHaveLength(0);
  });

  it('Joining without signing in is rejected', async () => {
    const [{ code }] = await g.db.as<{ code: string }>(g.leader, 'select public.create_invite() as code');
    const [{ n: before }] = await g.db.admin<{ n: number }>('select count(*)::int as n from public.memberships');
    await rejects(g.db.anon('select public.join_group($1, $2)', [code, 'X']), 'sign in first');
    const [{ n: after }] = await g.db.admin<{ n: number }>('select count(*)::int as n from public.memberships');
    expect(after).toBe(before);
  });

  it('One code lets several people join', async () => {
    const [{ code }] = await g.db.as<{ code: string }>(g.leader, 'select public.create_invite() as code');
    const a = await g.db.account('a@example.com');
    const b = await g.db.account('b@example.com');
    await g.db.as(a, 'select public.join_group($1, $2)', [code, 'An']);
    await g.db.as(b, 'select public.join_group($1, $2)', [code, 'Bình']);
    for (const uid of [a, b]) {
      const [row] = await g.db.admin<{ role: string; level: string }>(
        'select role, level from public.memberships where user_id = $1', [uid]);
      expect(row).toEqual({ role: 'member', level: 'base' });
    }
  });
});
