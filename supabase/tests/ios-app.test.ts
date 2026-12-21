// spec: ios-app (Apple's review uses a separate demo group, Same group data and rules on the iOS app) — change ios-app-testflight
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { rejects } from './harness';
import { Group, setupGroup } from './fixtures';
import { resetDemoGroup } from '../scripts/demo-group.ts';
import type { LocalDb } from '../../apps/web/src/shared/api/local/localDbTypes.ts';

let g: Group;
beforeEach(async () => { g = await setupGroup('2026-11-26'); });
afterEach(() => g.db.close());

const demoEmail = 'demo@example.com';
const adapter = (): LocalDb => ({
  admin: (s, p) => g.db.admin(s, p),
  as: (u, fn) => g.db.asTx(u, fn),
});
const record = (u: string, test: string, v: number) => g.db.as(u, `select public.record_test($1, $2)`, [test, v]);
const groupOf = async (userId: string) =>
  (await g.db.admin<{ group_id: string }>(`select group_id from public.memberships where user_id = $1`, [userId]))[0]?.group_id;
const membersOf = async (groupId: string) =>
  (await g.db.admin<{ user_id: string }>(`select user_id from public.memberships where group_id = $1`, [groupId]))
    .map((r) => r.user_id).sort();
const perPersonCounts = async (userId: string) => {
  const count = async (table: string) =>
    (await g.db.admin<{ n: number }>(`select count(*)::int as n from public.${table} where user_id = $1`, [userId]))[0]!.n;
  return {
    day_entries: await count('day_entries'),
    fitness_tests: await count('fitness_tests'),
    body_metrics: await count('body_metrics'),
    skill_progress: await count('skill_progress'),
  };
};
const rosterOf = async (u: string) =>
  (await g.db.as<{ user_id: string }>(u, `select user_id from public.day_roster(app_today())`)).map((r) => r.user_id).sort();

describe('ios-app', () => {
  describe('Requirement: Apple\'s review uses a separate demo group', () => {
    it('Demo account sees only the demo group', async () => {
      const leo = await g.member('Leo', 'adv');
      await record(leo, 'pullup', 10);
      await record(leo, 'pullup', 12);
      const demo = await g.db.account(demoEmail);
      const { groupId, leaderId } = await resetDemoGroup(adapter(), demoEmail, 's1');
      expect(leaderId).toBe(demo);
      const demoMembers = await membersOf(groupId);
      expect(demoMembers).toContain(demo);
      expect(await rosterOf(demo)).toEqual(demoMembers);
      expect(await g.db.as(demo, `select 1 from public.feed_events where group_id = $1`, [g.id])).toHaveLength(0);
      expect(await g.db.as(demo, `select 1 from public.challenges where group_id = $1`, [g.id])).toHaveLength(0);
      expect(await g.db.as(demo, `select p.id from public.profiles p join public.memberships m on m.user_id = p.id where m.group_id = $1`, [g.id])).toHaveLength(0);
      expect(await g.db.as(demo, `select 1 from public.memberships where group_id = $1`, [g.id])).toHaveLength(0);
    });

    it('Real member sees nothing of the demo group', async () => {
      const leo = await g.member('Leo', 'adv');
      const demo = await g.db.account(demoEmail);
      const { groupId } = await resetDemoGroup(adapter(), demoEmail, 's1');
      const demoMembers = await membersOf(groupId);
      expect(demoMembers).toContain(demo);
      expect((await rosterOf(leo)).filter((id) => demoMembers.includes(id))).toEqual([]);
      expect(await g.db.as(leo, `select 1 from public.feed_events where actor = any($1::uuid[])`, [demoMembers])).toHaveLength(0);
      expect(await g.db.as(leo, `select 1 from public.challenges where group_id = $1`, [groupId])).toHaveLength(0);
      expect(await g.db.as(leo, `select 1 from public.memberships where group_id = $1`, [groupId])).toHaveLength(0);
    });

    it('Hidden body metrics stay hidden on iOS', async () => {
      const leo = await g.member('Leo');
      const becky = await g.member('Becky', 'mid');
      await g.db.admin(`update public.profiles set privacy = 'private' where id = $1`, [becky]);
      await g.db.as(becky, `select public.record_body_metric('waist', 80, '2026-11-25'::date)`);
      await g.db.as(becky, `select public.record_body_metric('waist', 79, '2026-11-26'::date)`);
      expect(await g.db.as(leo, `select * from public.body_summary($1)`, [becky])).toHaveLength(0);
    });
  });

  describe('Support: demo group reset', () => {
    it('resetDemoGroup twice moves the demo account to a fresh group and leaves the real group untouched', async () => {
      const leo = await g.member('Leo');
      const demo = await g.db.account(demoEmail);
      const first = await resetDemoGroup(adapter(), demoEmail, 's1');
      const countsAfterFirst = await perPersonCounts(demo);
      const second = await resetDemoGroup(adapter(), demoEmail, 's2');
      expect(second.groupId).not.toBe(first.groupId);
      expect(await groupOf(demo)).toBe(second.groupId);
      expect(await perPersonCounts(demo)).toEqual(countsAfterFirst);
      expect(await membersOf(g.id)).toEqual([g.leader, leo].sort());
    });

    it('resetDemoGroup refuses when the demo account is in a real group', async () => {
      const demo = await g.db.account(demoEmail);
      const [{ code }] = await g.db.as<{ code: string }>(g.leader, `select public.create_invite() as code`);
      await g.db.as(demo, `select public.join_group($1, $2)`, [code, 'Demo']);
      const before = await membersOf(g.id);
      await rejects(resetDemoGroup(adapter(), demoEmail, 's1'), 'the demo account is in a real group; nothing was changed');
      expect(await groupOf(demo)).toBe(g.id);
      expect(await membersOf(g.id)).toEqual(before);
    });

    it('resetDemoGroup throws when the demo email is unknown', async () => {
      await rejects(resetDemoGroup(adapter(), 'nobody@example.com', 's1'), 'demo account not found: sign in once with it first');
    });
  });
});
