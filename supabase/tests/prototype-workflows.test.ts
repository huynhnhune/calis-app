import { afterEach, beforeEach, expect, it } from 'vitest';
import { setupGroup, type Group } from './fixtures';
import { rejects } from './harness';

let g: Group;
beforeEach(async () => { g = await setupGroup(); });
afterEach(() => g.db.close());

it('keeps workout history immutable and allows undo only before completion', async () => {
  const leo = await g.member('Leo', 'mid');
  const items = JSON.stringify([{ section: 'main', exercise: 'pullup', sets: 1, reps: 5 }]);
  await g.db.as(g.leader, "select assign_workout(null, $1, '{2026-11-26}', $2, '')", [leo, items]);
  await g.db.as(leo, "select confirm_day('2026-11-26', 'self')");
  await g.db.as(leo, "select skip_item(0, 'Thiếu dụng cụ')");
  await g.db.as(leo, 'select undo_skip(0)');
  await rejects(g.db.as(leo, 'select complete_day()'), 'every exercise');
  await g.db.as(leo, "select skip_item(0, 'Thiếu dụng cụ')");
  await g.db.as(leo, 'select complete_day()');
  await rejects(g.db.as(leo, 'select undo_skip(0)'), 'no editable skipped item');
  const [row] = await g.db.as(leo, "select day_log($1, '2026-11-26') as log", [leo]);
  expect(row?.log).toMatchObject({ progress: [{ done: false, skip: 'Thiếu dụng cụ' }] });
});

it('records an extra workout once on a scheduled rest day', async () => {
  const leo = await g.member('Leo');
  await g.db.as(leo, 'select complete_extra_day()');
  await g.db.as(leo, 'select complete_extra_day()');
  const rows = await g.db.as(leo, "select * from my_training_history('2026-11-01', '2026-11-26')");
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({ mode: 'self', completedAt: expect.anything() });
});

it('retains challenge entries after leaving and excludes the member from ranking until rejoining', async () => {
  const leo = await g.member('Leo');
  const [{ id }] = await g.db.as<{ id: string }>(g.leader, 'select create_challenge($1::jsonb) as id',
    [JSON.stringify({ name: 'Push', type: 'total', start_day: '2026-11-26', end_day: '2026-12-01', target: 30 })]);
  await g.db.as(leo, 'select join_challenge($1, null)', [id]);
  await g.db.as(leo, 'select log_challenge($1, 10)', [id]);
  await g.db.as(leo, 'select leave_challenge($1)', [id]);
  expect(await g.db.as(g.leader, 'select * from challenge_ranking($1)', [id])).toEqual([]);
  await rejects(g.db.as(leo, 'select log_challenge($1, 10)', [id]), 'join the challenge first');
  await g.db.as(leo, 'select join_challenge($1, null)', [id]);
  const [row] = await g.db.as(g.leader, 'select value::int from challenge_ranking($1)', [id]);
  expect(row?.value).toBe(10);
});

it('limits active invites and photo removal to authorized users', async () => {
  const leo = await g.member('Leo');
  const [leader] = await g.db.as(g.leader, 'select active_invite() as invite');
  const [member] = await g.db.as(leo, 'select active_invite() as invite');
  expect(leader?.invite).toMatchObject({ code: expect.any(String) });
  expect(member?.invite).toBeNull();
  const [photo] = await g.db.as(leo, "select add_photo('album', $1, 'Ảnh thử', null) as id", [`${g.id}/${leo}/test.jpg`]);
  await rejects(g.db.as(g.leader, 'select delete_group_photo($1)', [photo?.id]), 'not allowed');
  await g.db.as(leo, 'select delete_group_photo($1)', [photo?.id]);
  expect(await g.db.as(leo, 'select id from album()')).toEqual([]);
  expect(await g.db.as(leo, "select id from feed_events where kind = 'photo'")).toEqual([]);
});
