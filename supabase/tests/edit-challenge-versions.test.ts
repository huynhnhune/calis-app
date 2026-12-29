// spec: challenges (Edited by someone else since the form opened, Delete and cancel do not check for edits, Deleting an upcoming challenge, Saving after the challenge changed, No notification for challenge edits) — change edit-challenge
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { rejects } from './harness';
import { Group, setupGroup } from './fixtures';

const TODAY = '2026-11-26';

let g: Group;
beforeEach(async () => { g = await setupGroup(TODAY); });
afterEach(() => g.db.close());

const day = (n: number) => new Date(Date.parse(TODAY + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);

async function challenge(type: string, start: string, end: string, extra: Record<string, unknown> = {}) {
  const [{ id }] = await g.db.as<{ id: string }>(g.leader,
    `select public.create_challenge($1::jsonb) as id`,
    [JSON.stringify({ name: 'Test', type, start_day: start, end_day: end, ...extra })]);
  return id;
}
const beforePhoto = async (u: string) =>
  (await g.db.as<{ id: string }>(u, `select public.add_photo('challenge_before', $1, null, null) as id`, [`${g.id}/${u}/before.jpg`]))[0]!.id;

const appoint = (user: string) => g.db.as(g.leader, `select public.set_vice_lead($1, true)`, [user]);
const versionOf = async (id: string) =>
  (await g.db.admin<{ version: number }>(`select version from public.challenges where id = $1`, [id]))[0]?.version;
const rowOf = async (id: string) =>
  (await g.db.admin<{ name: string; reward: string | null; cancelled_on: string | null; cancelled_by: string | null }>(
    `select name, reward, cancelled_on::text, cancelled_by from public.challenges where id = $1`, [id]))[0];
const countOf = async (sql: string) => Number((await g.db.admin<{ n: string }>(`select count(*)::text as n from ${sql}`))[0]?.n);
const notifyCounts = async () => ({
  queue: await countOf('public.notification_queue'),
  feed: await countOf('public.feed_events'),
});
const subscribe = (u: string, endpoint: string) =>
  g.db.as(u, `select public.subscribe_push($1, 'key', 'auth')`, [endpoint]);
const update = (u: string, id: string, version: number, patch: Record<string, unknown>) =>
  g.db.as(u, `select public.update_challenge($1, $2, $3::jsonb)`, [id, version, JSON.stringify(patch)]);

describe('Requirement: Edited by someone else since the form opened', () => {
  it('Second save of a different field is refused', async () => {
    const id = await challenge('total', day(-2), day(10), { name: 'Không bỏ buổi', target: 5 });
    const dong = await g.member('Đông');
    await appoint(dong);
    const opened = (await versionOf(id))!;
    await update(dong, id, opened, { reward: 'Pizza' });
    await rejects(update(g.leader, id, opened, { name: 'Tên mới' }), /changed by someone else/);
    const row = await rowOf(id);
    expect(row?.reward).toBe('Pizza');
    expect(row?.name).toBe('Không bỏ buổi');
  });

  it('Reopening the form shows the new version and saves', async () => {
    const id = await challenge('total', day(-2), day(10), { name: 'Không bỏ buổi', target: 5 });
    const dong = await g.member('Đông');
    await appoint(dong);
    const opened = (await versionOf(id))!;
    await update(dong, id, opened, { reward: 'Pizza' });
    await rejects(update(g.leader, id, opened, { name: 'Tên mới' }), /changed by someone else/);
    const reopened = (await versionOf(id))!;
    expect((await rowOf(id))?.reward).toBe('Pizza');
    await update(g.leader, id, reopened, { name: 'Tên mới' });
    const row = await rowOf(id);
    expect(row?.name).toBe('Tên mới');
    expect(row?.reward).toBe('Pizza');
  });

  it('Member activity does not block a save', async () => {
    const id = await challenge('total', day(-2), day(10), { name: 'Chăm chỉ 30 ngày', target: 30 });
    const opened = (await versionOf(id))!;
    const leo = await g.member('Leo');
    const nhat = await g.member('Nhật');
    const dong = await g.member('Đông');
    await g.db.as(leo, `select public.join_challenge($1, null)`, [id]);
    await g.db.as(nhat, `select public.join_challenge($1, null)`, [id]);
    await g.db.as(dong, `select public.join_challenge($1, null)`, [id]);
    await g.db.as(nhat, `select public.log_challenge($1, 1)`, [id]);
    await g.db.as(dong, `select public.leave_challenge($1)`, [id]);
    expect(await versionOf(id)).toBe(opened);
    await update(g.leader, id, opened, { name: 'Chăm chỉ 30 ngày mới' });
    expect((await rowOf(id))?.name).toBe('Chăm chỉ 30 ngày mới');
    expect(await versionOf(id)).toBe(opened + 1);
  });

  it('Same editor saves again after their own save', async () => {
    const id = await challenge('total', day(-2), day(10), { name: 'Không bỏ buổi', target: 5 });
    const v0 = (await versionOf(id))!;
    await update(g.leader, id, v0, { name: 'Tên mới' });
    const v1 = (await versionOf(id))!;
    expect(v1).toBe(v0 + 1);
    await update(g.leader, id, v1, { reward: 'Pizza' });
    expect((await rowOf(id))?.reward).toBe('Pizza');
    expect(await versionOf(id)).toBe(v1 + 1);
  });

  it('Retry after a failed request saves', async () => {
    const id = await challenge('total', day(-2), day(10), { name: 'Không bỏ buổi', target: 5 });
    const v0 = (await versionOf(id))!;
    const first = await g.db.as<{ update_challenge: number }>(g.leader,
      `select public.update_challenge($1, $2, $3::jsonb) as update_challenge`, [id, v0, JSON.stringify({ name: 'Tên mới' })]);
    const retry = await g.db.as<{ update_challenge: number }>(g.leader,
      `select public.update_challenge($1, $2, $3::jsonb) as update_challenge`, [id, v0, JSON.stringify({ name: 'Tên mới' })]);
    expect(first[0]?.update_challenge).toBe(v0 + 1);
    expect(retry[0]?.update_challenge).toBe(v0 + 1);
    expect((await rowOf(id))?.name).toBe('Tên mới');
    expect(await versionOf(id)).toBe(v0 + 1);
  });

  it('Cancelled check comes before the edited check', async () => {
    const id = await challenge('total', day(-2), day(10), { name: 'Core 30 ngày', target: 30 });
    const dong = await g.member('Đông');
    await appoint(dong);
    const opened = (await versionOf(id))!;
    await update(dong, id, opened, { name: 'Tên của Đông' });
    await g.db.as(dong, `select public.cancel_challenge($1)`, [id]);
    await rejects(update(g.leader, id, opened, { name: 'Tên của Phi' }), /this challenge was cancelled and is not running/);
  });
});

describe('Requirement: Delete and cancel do not check for edits', () => {
  it('Delete after another editor\'s save goes ahead', async () => {
    const id = await challenge('total', day(7), day(14), { name: 'Không bỏ buổi', target: 5 });
    const dong = await g.member('Đông');
    await appoint(dong);
    const opened = (await versionOf(id))!;
    await update(dong, id, opened, { name: 'Tên của Đông' });
    await g.db.as(g.leader, `select public.delete_challenge($1)`, [id]);
    expect(await rowOf(id)).toBeUndefined();
  });

  it('Cancel after another editor\'s save goes ahead', async () => {
    const id = await challenge('total', day(-2), day(10), { name: 'Core 30 ngày', target: 30 });
    const dong = await g.member('Đông');
    await appoint(dong);
    const opened = (await versionOf(id))!;
    await update(dong, id, opened, { reward: 'Pizza' });
    await g.db.as(g.leader, `select public.cancel_challenge($1)`, [id]);
    expect((await rowOf(id))?.cancelled_on).toBe(TODAY);
    expect(await versionOf(id)).toBe(opened + 1);
  });
});

describe('Requirement: Deleting an upcoming challenge', () => {
  it('Database refuses deleting a running challenge', async () => {
    const id = await challenge('total', day(-2), day(10), { name: 'Core 30 ngày', target: 30 });
    const leo = await g.member('Leo');
    await g.db.as(leo, `select public.join_challenge($1, null)`, [id]);
    await g.db.as(leo, `select public.log_challenge($1, 1)`, [id]);
    await rejects(g.db.as(g.leader, `select public.delete_challenge($1)`, [id]), /only an upcoming challenge can be deleted/);
    expect(await rowOf(id)).toBeDefined();
    expect(await countOf(`public.challenge_members where challenge_id = '${id}'`)).toBe(1);
    expect(await countOf(`public.challenge_entries where challenge_id = '${id}'`)).toBe(1);
  });

  it('Deleting a commit challenge keeps before photos private', async () => {
    const id = await challenge('commit', day(3), day(20), { name: 'Commit 3 tuần', min_rate: 0.75 });
    const leo = await g.member('Leo');
    const becky = await g.member('Becky');
    const dong = await g.member('Đông');
    await appoint(dong);
    const photo = (await g.db.as<{ id: string }>(leo, `select public.add_photo('challenge_before', $1, null, null) as id`,
      [`${g.id}/${leo}/before.jpg`]))[0]!.id;
    await g.db.as(leo, `select public.join_challenge($1, $2)`, [id, photo]);
    await g.db.as(g.leader, `select public.delete_challenge($1)`, [id]);
    const readable = async (u: string) =>
      (await g.db.as<{ id: string }>(u, `select id from public.photos where id = $1`, [photo])).length;
    expect(await readable(leo)).toBe(1);
    expect(await readable(g.leader)).toBe(1);
    expect(await readable(dong)).toBe(1);
    expect(await readable(becky)).toBe(0);
    const album = await g.db.as<{ path: string }>(becky, `select path from public.album()`);
    expect(album.map((r) => r.path)).not.toContain(`${g.id}/${leo}/before.jpg`);
  });

  it('Challenge deleted while the form is open', async () => {
    const id = await challenge('total', day(7), day(14), { name: 'Không bỏ buổi', target: 5 });
    const dong = await g.member('Đông');
    await appoint(dong);
    const opened = (await versionOf(id))!;
    await g.db.as(dong, `select public.delete_challenge($1)`, [id]);
    await rejects(update(g.leader, id, opened, { name: 'Tên mới' }), /challenge not found/);
    expect(await countOf(`public.challenges where name = 'Tên mới'`)).toBe(0);
    expect(await countOf(`public.challenges`)).toBe(0);
  });

  it('Second delete of the same challenge', async () => {
    const id = await challenge('total', day(7), day(14), { name: 'Không bỏ buổi', target: 5 });
    const dong = await g.member('Đông');
    await appoint(dong);
    await g.db.as(dong, `select public.delete_challenge($1)`, [id]);
    await rejects(g.db.as(g.leader, `select public.delete_challenge($1)`, [id]), /challenge not found/);
  });

  it('Editing and deleting notify nobody', async () => {
    const id = await challenge('total', day(7), day(14), { name: 'Không bỏ buổi', target: 5 });
    const leo = await g.member('Leo');
    await subscribe(leo, 'https://push/leo');
    await g.db.as(leo, `select public.join_challenge($1, null)`, [id]);
    const before = await notifyCounts();
    await update(g.leader, id, (await versionOf(id))!, { start_day: day(8) });
    await g.db.as(g.leader, `select public.delete_challenge($1)`, [id]);
    expect(await notifyCounts()).toEqual(before);
  });

  it('Cancelling notifies nobody', async () => {
    const id = await challenge('total', day(-2), day(10), { name: 'Core 30 ngày', target: 30 });
    const leo = await g.member('Leo');
    await subscribe(leo, 'https://push/leo');
    await g.db.as(leo, `select public.join_challenge($1, null)`, [id]);
    const before = await notifyCounts();
    await g.db.as(g.leader, `select public.cancel_challenge($1)`, [id]);
    expect(await notifyCounts()).toEqual(before);
  });

  it('Member joins a deleted challenge', async () => {
    const id = await challenge('total', day(7), day(14), { name: 'Không bỏ buổi', target: 5 });
    const leo = await g.member('Leo');
    await g.db.as(g.leader, `select public.delete_challenge($1)`, [id]);
    await rejects(g.db.as(leo, `select public.join_challenge($1, null)`, [id]), /challenge not found/);
    expect(await countOf(`public.challenge_members where user_id = '${leo}'`)).toBe(0);
  });
});

describe('Requirement: Saving after the challenge changed', () => {
  it('Second save of the same field is refused (database)', async () => {
    const id = await challenge('total', day(-2), day(10), { name: 'Không bỏ buổi', target: 5 });
    const dong = await g.member('Đông');
    await appoint(dong);
    const v = (await versionOf(id))!;
    await update(dong, id, v, { name: 'Không bỏ buổi B' });
    await rejects(update(g.leader, id, v, { name: 'Không bỏ buổi C' }), /changed by someone else/);
    expect((await rowOf(id))?.name).toBe('Không bỏ buổi B');
  });

  it('Leader of another group cannot reach the challenge (database)', async () => {
    const id = await challenge('total', day(-2), day(10), { name: 'Core 30 ngày', target: 30 });
    const other = await g.db.account('other@example.com');
    await g.db.admin(`select public.bootstrap_group('Other', $1, 'Other Leader') as id`, [other]);
    const v = (await versionOf(id))!;
    await rejects(update(other, id, v, { name: 'Hack' }), /challenge not found/);
    await rejects(g.db.as(other, `select public.delete_challenge($1)`, [id]), /challenge not found/);
    await rejects(g.db.as(other, `select public.cancel_challenge($1)`, [id]), /challenge not found/);
    const row = await rowOf(id);
    expect(row?.name).toBe('Core 30 ngày');
    expect(row?.cancelled_on).toBeNull();
    expect(await versionOf(id)).toBe(v);
  });
});

describe('Requirement: Editing an upcoming challenge', () => {
  it('Rejoin after leave and a type change to commit stores the before photo (database)', async () => {
    const id = await challenge('consistency', day(5), day(20), { target: 2 });
    const leo = await g.member('Leo');
    await g.db.as(leo, `select public.join_challenge($1, null)`, [id]);
    await g.db.as(leo, `select public.leave_challenge($1)`, [id]);
    await update(g.leader, id, (await versionOf(id))!, { type: 'commit' });
    const photo = await beforePhoto(leo);
    await g.db.as(leo, `select public.join_challenge($1, $2)`, [id, photo]);
    const [member] = await g.db.admin<{ before_photo: string | null; left_at: string | null }>(
      `select before_photo, left_at from public.challenge_members where challenge_id = $1 and user_id = $2`, [id, leo]);
    expect(member?.before_photo).toBe(photo);
    expect(member?.left_at).toBeNull();
  });

  it('Rejoin by an active participant never replaces the before photo (database)', async () => {
    const id = await challenge('commit', day(5), day(20), { min_rate: 0.75 });
    const leo = await g.member('Leo');
    const photoA = await beforePhoto(leo);
    await g.db.as(leo, `select public.join_challenge($1, $2)`, [id, photoA]);
    const photoB = await beforePhoto(leo);
    await g.db.as(leo, `select public.join_challenge($1, $2)`, [id, photoB]);
    const [member] = await g.db.admin<{ before_photo: string | null }>(
      `select before_photo from public.challenge_members where challenge_id = $1 and user_id = $2`, [id, leo]);
    expect(member?.before_photo).toBe(photoA);
  });
});
