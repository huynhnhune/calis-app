// spec: notifications (Opt-in on the iOS app, Sign-out on the iOS app stops that iPhone's notifications, Delivery to the iOS app, Hint against duplicate notifications on the iOS app); ios-app (Web app keeps working alongside the iOS app) — change ios-app-testflight
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { rejects } from './harness';
import { Group, setupGroup } from './fixtures';

let g: Group;
beforeEach(async () => { g = await setupGroup('2026-11-26'); });
afterEach(() => g.db.close());

const token = 'ab'.repeat(32);
const subscribeWeb = (u: string, endpoint: string) =>
  g.db.as(u, `select public.subscribe_push($1, 'key', 'auth')`, [endpoint]);
const subscribeApns = (u: string, t: string, env: string) =>
  g.db.as(u, `select public.subscribe_apns($1, $2)`, [t, env]);
const queued = (u: string, kind: string) =>
  g.db.admin(`select payload from public.notification_queue where user_id = $1 and kind = $2`, [u, kind]);
const endpointsOf = (u: string) =>
  g.db.admin<{ endpoint: string }>(`select endpoint from public.push_subscriptions where user_id = $1 order by endpoint`, [u]);

describe('Turn notifications on in the iOS app', () => {
  it('Turn notifications on in the iOS app', async () => {
    const leo = await g.member('Leo', 'mid');
    await subscribeApns(leo, token.toUpperCase(), 'production');
    expect(await g.db.admin(
      `select user_id, kind, endpoint, p256dh, auth, apns_environment from public.push_subscriptions where user_id = $1`, [leo]))
      .toEqual([{ user_id: leo, kind: 'apns', endpoint: token, p256dh: null, auth: null, apns_environment: 'production' }]);
    await g.db.as(g.leader, `select public.poke($1)`, [leo]);
    expect(await queued(leo, 'poke')).toHaveLength(1);
    await rejects(subscribeApns(leo, 'ab'.repeat(32), 'beta'), 'invalid apns environment');
    await rejects(subscribeApns(leo, 'xyz', 'production'), 'invalid device token');
    await rejects(g.db.anon(`select public.subscribe_apns($1, 'production')`, [token]), /sign in first|permission denied/);
    const becky = await g.member('Becky', 'mid');
    await subscribeApns(becky, token, 'production');
    expect(await g.db.admin(`select user_id from public.push_subscriptions where endpoint = $1`, [token]))
      .toEqual([{ user_id: becky }]);
  });
});

describe('Turning off on iOS keeps the web device', () => {
  it('Turning off on iOS keeps the web device', async () => {
    const becky = await g.member('Becky', 'mid');
    await subscribeWeb(becky, 'https://push/becky-web');
    await subscribeApns(becky, token, 'production');
    await g.db.as(becky, `select public.unsubscribe_push($1)`, [token]);
    expect(await endpointsOf(becky)).toEqual([{ endpoint: 'https://push/becky-web' }]);
    await g.db.as(g.leader, `select public.poke($1)`, [becky]);
    expect(await queued(becky, 'poke')).toHaveLength(1);
  });
});

describe('Sign-out on iOS keeps the web device\'s notifications', () => {
  it('Sign-out on iOS keeps the web device\'s notifications', async () => {
    const leo = await g.member('Leo', 'mid');
    const becky = await g.member('Becky', 'mid');
    await subscribeWeb(leo, 'https://push/leo-web');
    await subscribeApns(leo, token, 'production');
    await g.db.as(leo, `select public.unsubscribe_push($1)`, [token]);
    expect(await endpointsOf(leo)).toEqual([{ endpoint: 'https://push/leo-web' }]);
    await g.db.as(becky, `select public.poke($1)`, [leo]);
    expect(await queued(leo, 'poke')).toHaveLength(1);
  });
});

describe('Poke reaches the iOS app', () => {
  it('Poke reaches the iOS app', async () => {
    const leo = await g.member('Leo', 'mid');
    const becky = await g.member('Becky', 'mid');
    await subscribeApns(leo, token, 'production');
    await g.db.as(becky, `select public.poke($1)`, [leo]);
    expect(await queued(leo, 'poke')).toHaveLength(1);
  });
});

describe('Web-only member keeps web notifications', () => {
  it('Web-only member keeps web notifications', async () => {
    const leo = await g.member('Leo', 'mid');
    const becky = await g.member('Becky', 'mid');
    await subscribeWeb(becky, 'https://push/becky-web');
    await g.db.as(leo, `select public.poke($1)`, [becky]);
    expect(await queued(becky, 'poke')).toHaveLength(1);
    expect(await g.db.admin(`select kind from public.push_subscriptions where user_id = $1`, [becky]))
      .toEqual([{ kind: 'web' }]);
  });
});

describe('apns_provider_token is private', () => {
  it('apns_provider_token is unreadable as a member', async () => {
    const leo = await g.member('Leo', 'mid');
    await rejects(g.db.as(leo, `select * from public.apns_provider_token`), 'permission denied');
  });
});
