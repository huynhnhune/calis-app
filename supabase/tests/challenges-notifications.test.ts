// spec: openspec/specs/challenges/spec.md and openspec/specs/notifications/spec.md — "today" is 2026-11-26.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { rejects } from './harness';
import { Group, setupGroup } from './fixtures';

let g: Group;
beforeEach(async () => { g = await setupGroup('2026-11-26'); });
afterEach(() => g.db.close());

async function challenge(type: string, start: string, end: string, extra: Record<string, unknown> = {}) {
  const [{ id }] = await g.db.as<{ id: string }>(g.leader,
    `select public.create_challenge($1::jsonb) as id`,
    [JSON.stringify({ name: 'Test', type, start_day: start, end_day: end, ...extra })]);
  return id;
}
const beforePhoto = async (u: string) =>
  (await g.db.as<{ id: string }>(u, `select public.add_photo('challenge_before', $1, null, null) as id`, [`${g.id}/${u}/before.jpg`]))[0]!.id;
const progress = async (c: string, u: string) =>
  (await g.db.as<Record<string, unknown>>(u, `select * from public.commit_progress($1, $2)`, [c, u]))[0]!;
async function checkinDays(c: string, u: string, from: string, n: number) {
  await g.db.admin(`insert into public.challenge_entries (challenge_id, user_id, day, value)
    select $1, $2, d::date, 1 from generate_series($3::date, $3::date + ($4 - 1), interval '1 day') d`, [c, u, from, n]);
}

describe('challenges', () => {
  describe('Requirement: Challenge types and ranking', () => {
    it('Progress ranking', async () => {
      const vy = await g.member('Vy');
      const c = await challenge('progress', '2026-11-11', '2026-12-11', { exercise_id: 'hang' });
      for (const u of [vy, g.leader]) await g.db.as(u, `select public.join_challenge($1, null)`, [c]);
      await g.db.as(vy, `select public.log_challenge($1, 25)`, [c]);
      await g.db.as(vy, `select public.log_challenge($1, 41)`, [c]);
      await g.db.as(g.leader, `select public.log_challenge($1, 95)`, [c]);
      await g.db.as(g.leader, `select public.log_challenge($1, 118)`, [c]);
      const rows = await g.db.as<{ user_id: string }>(vy, `select user_id from public.challenge_ranking($1) order by rank`, [c]);
      expect(rows.map((r) => r.user_id)).toEqual([vy, g.leader]);
    });
  });

  describe('Requirement: Commitment progress', () => {
    it('Core 30 ngày', async () => {
      const leo = await g.member('Leo');
      const c = await challenge('commit', '2026-11-26', '2026-12-25', { min_rate: 0.75, penalty: 'Bao nước' });
      await g.db.as(leo, `select public.join_challenge($1, $2)`, [c, await beforePhoto(leo)]);
      expect(await progress(c, leo)).toMatchObject({ total: 30, need: 23, done: 0 });
    });

    it('Minimum no longer reachable', async () => {
      const leo = await g.member('Leo');
      const c = await challenge('commit', '2026-11-06', '2026-12-05', { min_rate: 0.75 });
      await g.db.as(leo, `select public.join_challenge($1, $2)`, [c, await beforePhoto(leo)]);
      await checkinDays(c, leo, '2026-11-06', 12);
      expect(await progress(c, leo)).toMatchObject({ done: 12, need: 23, days_left: 10, possible: false });
    });
  });

  describe('Requirement: Joining a commit challenge needs a before photo', () => {
    it('Join without a photo', async () => {
      const leo = await g.member('Leo');
      const c = await challenge('commit', '2026-11-26', '2026-12-25', { min_rate: 0.75 });
      await rejects(g.db.as(leo, `select public.join_challenge($1, null)`, [c]), 'before photo');
      await rejects(g.db.as(leo, `select public.set_after_photo($1, $2)`, [c, await beforePhoto(leo)]), 'last three days');
    });

    it('After photo in the last three days', async () => {
      const leo = await g.member('Leo');
      const c = await challenge('commit', '2026-11-01', '2026-11-28', { min_rate: 0.75 });
      await g.db.as(leo, `select public.join_challenge($1, $2)`, [c, await beforePhoto(leo)]);
      const [{ id: after }] = await g.db.as<{ id: string }>(leo,
        `select public.add_photo('challenge_after', $1, null, null) as id`, [`${g.id}/${leo}/after.jpg`]);
      await g.db.as(leo, `select public.set_after_photo($1, $2)`, [c, after]);
      const [row] = await g.db.admin<{ after_photo: string }>(`select after_photo from public.challenge_members where challenge_id = $1`, [c]);
      expect(row!.after_photo).toBe(after);
    });
  });

  describe('Requirement: Photo privacy', () => {
    it('Another member reads a photo', async () => {
      const leo = await g.member('Leo');
      const vy = await g.member('Vy');
      const photo = await beforePhoto(leo);
      expect(await g.db.as(vy, `select 1 from public.photos where id = $1`, [photo])).toHaveLength(0);
      expect(await g.db.as(g.leader, `select 1 from public.photos where id = $1`, [photo])).toHaveLength(1);
      expect(await g.db.as(vy, `select 1 from public.feed_events where payload::text like '%' || $1 || '%'`, [photo])).toHaveLength(0);
    });
  });

  describe('Requirement: One check-in per day', () => {
    it('Second check-in', async () => {
      const leo = await g.member('Leo');
      const c = await challenge('commit', '2026-11-26', '2026-12-25', { min_rate: 0.75 });
      await g.db.as(leo, `select public.join_challenge($1, $2)`, [c, await beforePhoto(leo)]);
      await g.db.as(leo, `select public.log_challenge($1, 1)`, [c]);
      await g.db.as(leo, `select public.log_challenge($1, 1)`, [c]);
      expect(await progress(c, leo)).toMatchObject({ done: 1 });
    });
  });

  describe('Requirement: Result and penalty', () => {
    it('Below minimum at the end', async () => {
      const leo = await g.member('Leo');
      const c = await challenge('commit', '2026-10-26', '2026-11-24', { min_rate: 0.75, penalty: 'Bao nước' });
      await g.db.admin(`insert into public.challenge_members (challenge_id, user_id) values ($1, $2)`, [c, leo]);
      await checkinDays(c, leo, '2026-10-26', 20);
      expect(await progress(c, leo)).toMatchObject({ done: 20, need: 23, passed: false, penalised: true });
    });
  });
});

describe('notifications', () => {
  const subscribe = (u: string, endpoint: string) =>
    g.db.as(u, `select public.subscribe_push($1, 'key', 'auth')`, [endpoint]);
  const queued = (u: string, kind: string) =>
    g.db.admin(`select payload from public.notification_queue where user_id = $1 and kind = $2`, [u, kind]);

  describe('Requirement: Evening reminder', () => {
    it('Unfinished training day', async () => {
      const becky = await g.member('Becky', 'mid'); // trains on Thursday
      const vy = await g.member('Vy', 'base'); // planned rest on Thursday
      await subscribe(becky, 'https://push/becky');
      await subscribe(vy, 'https://push/vy');
      await g.db.admin(`select public.evening_reminders()`);
      await g.db.admin(`select public.evening_reminders()`);
      expect(await queued(becky, 'reminder')).toHaveLength(1);
      expect(await queued(vy, 'reminder')).toHaveLength(0);
    });
  });

  describe('Requirement: Event notifications', () => {
    it('Session cancelled', async () => {
      const leo = await g.member('Leo');
      await subscribe(leo, 'https://push/leo');
      const [{ id }] = await g.db.as<{ id: string }>(g.leader,
        `select public.add_session('2026-11-29', '06:00', 'Test', null, null) as id`);
      await g.db.as(leo, `select public.answer_session($1, true)`, [id]);
      await g.db.as(g.leader, `select public.cancel_session($1, 'Trời mưa')`, [id]);
      const rows = await queued(leo, 'session_cancelled');
      expect(rows).toHaveLength(1);
      expect((rows[0] as { payload: { reason: string } }).payload.reason).toBe('Trời mưa');
    });

    const personal = (user: string, days: string[], note: string | null = null) => g.db.as(g.leader,
      `select public.assign_workout(null, $1, $2::date[], $3, $4)`,
      [user, days, JSON.stringify([{ section: 'main', exercise: 'pullup', sets: 3, reps: 5 }]), note]);

    it('Personal workout for several days', async () => {
      const dong = await g.member('Đông', 'mid');
      await subscribe(dong, 'https://push/dong');
      await personal(dong, ['2026-11-27', '2026-11-28', '2026-11-30', '2026-12-01']);
      expect(await queued(dong, 'assigned')).toEqual([{ payload: {
        from: 'Phi Le', days: ['2026-11-27', '2026-11-28', '2026-11-30', '2026-12-01'], edited: false } }]);
    });

    it('Personal workout edited', async () => {
      const dong = await g.member('Đông', 'mid');
      await personal(dong, ['2026-11-26']); // before Đông allowed notifications: nothing queued
      await subscribe(dong, 'https://push/dong');
      await personal(dong, ['2026-11-26'], 'Bỏ dips.');
      expect(await queued(dong, 'assigned')).toEqual([{ payload: { from: 'Phi Le', days: ['2026-11-26'], edited: true } }]);
      // A group workout sends nothing.
      await g.db.as(g.leader, `select public.assign_workout('mid', null, '{2026-11-27}', $1, null)`,
        [JSON.stringify([{ section: 'main', exercise: 'pullup', sets: 3, reps: 5 }])]);
      expect(await queued(dong, 'assigned')).toHaveLength(1);
    });

    it('New and replaced days together', async () => {
      const dong = await g.member('Đông', 'mid');
      await personal(dong, ['2026-11-27']); // before Đông allowed notifications: nothing queued
      await subscribe(dong, 'https://push/dong');
      await personal(dong, ['2026-11-27', '2026-11-28']);
      expect(await queued(dong, 'assigned')).toEqual([{ payload: { from: 'Phi Le', days: ['2026-11-27', '2026-11-28'], edited: false } }]);
    });

    it('Personal workout deleted', async () => {
      const dong = await g.member('Đông', 'mid');
      await subscribe(dong, 'https://push/dong');
      await personal(dong, ['2026-11-27']);
      const [{ id }] = await g.db.admin<{ id: string }>(`select id from public.assignments where target_user = $1`, [dong]);
      await g.db.as(g.leader, `select public.delete_assignment($1)`, [id]);
      // Only the notification for assigning it: deleting sends nothing, to keep notifications few.
      expect(await g.db.admin(`select kind from public.notification_queue where user_id = $1`, [dong])).toEqual([{ kind: 'assigned' }]);
    });

    it('Comment on my post', async () => {
      const becky = await g.member('Becky', 'mid');
      const dong = await g.member('Đông', 'mid');
      await subscribe(becky, 'https://push/becky');
      await subscribe(dong, 'https://push/dong');
      const [{ id }] = await g.db.admin<{ id: string }>(
        `insert into public.feed_events (group_id, actor, kind) values ($1, $2, 'checkin') returning id`, [g.id, becky]);
      const comment = (u: string, body: string) =>
        g.db.as(u, `insert into public.comments (event_id, user_id, body) values ($1, auth.uid(), $2)`, [id, body]);
      await comment(dong, 'Đỉnh quá!');
      await comment(becky, 'Cảm ơn nha');
      await g.db.as(dong, `select public.toggle_reaction($1, 'fire')`, [id]);
      expect(await queued(becky, 'comment')).toEqual([{ payload: { event_id: id, from: 'Đông', body: 'Đỉnh quá!' } }]);
      expect(await queued(dong, 'comment')).toHaveLength(0);
      expect(await g.db.admin(`select kind from public.notification_queue where user_id = $1`, [becky])).toHaveLength(1);
    });
  });

  describe('Requirement: Opt-in subscriptions', () => {
    it('No permission', async () => {
      const leo = await g.member('Leo', 'mid');
      const becky = await g.member('Becky', 'mid');
      await g.db.as(leo, `select public.poke($1)`, [becky]);
      expect(await queued(becky, 'poke')).toHaveLength(0);
      await subscribe(becky, 'https://push/becky');
      await g.db.as(g.leader, `select public.poke($1)`, [becky]);
      expect(await queued(becky, 'poke')).toHaveLength(1);
    });
  });

  describe('Requirement: Opt-in subscriptions (turning off)', () => {
    it('Turn notifications off', async () => {
      const becky = await g.member('Becky', 'mid');
      const leo = await g.member('Leo', 'mid');
      await subscribe(becky, 'https://push/becky');
      await subscribe(leo, 'https://push/leo');
      await g.db.as(leo, `select public.unsubscribe_push('https://push/becky')`); // not Leo's device: no effect
      await g.db.as(becky, `select public.unsubscribe_push('https://push/becky')`);
      await g.db.as(leo, `select public.poke($1)`, [becky]);
      expect(await queued(becky, 'poke')).toHaveLength(0);
      expect(await g.db.admin(`select 1 from public.push_subscriptions where endpoint = 'https://push/leo'`)).toHaveLength(1);
    });
  });

  describe('Requirement: Delivery', () => {
    it('Delivered once', async () => {
      const becky = await g.member('Becky', 'mid');
      await subscribe(becky, 'https://push/becky');
      await g.db.as(g.leader, `select public.poke($1)`, [becky]);
      const first = await g.db.admin<{ user_id: string; kind: string }>(`select user_id, kind from public.claim_notifications(100)`);
      const second = await g.db.admin(`select * from public.claim_notifications(100)`);
      expect(first).toEqual([{ user_id: becky, kind: 'poke' }]);
      expect(second).toHaveLength(0);
      await rejects(g.db.as(becky, `select * from public.claim_notifications(100)`), 'permission denied');
    });
  });
});
