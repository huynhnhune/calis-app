// spec: challenges (Editing an upcoming challenge, Editing a running challenge, Edited by someone else since the form opened, Cancelled challenge is frozen, Cancelled challenge after its end day, Deleting an upcoming challenge) — change edit-challenge
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { rejects } from './harness';
import { Group, setupGroup } from './fixtures';

const TODAY = '2026-11-26';
const SEED = 20261229;
const SEQUENCES = 25;
const EVENTS = 12;
const TIMEOUT = 120_000;
const TYPES = ['commit', 'total', 'progress', 'consistency'];

const day = (n: number) => new Date(Date.parse(TODAY + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Run {
  g: Group;
  leader: string;
  dong: string;
  leo: string;
  becky: string;
  rnd: () => number;
  dayIndex: number;
  seq: number;
  id: string;
  photoN: number;
  snaps: Map<string, string>;
  versions: Map<string, number>;
  deleted: { id: string; photos: string[] }[];
  bodies: Map<string, string>;
  commitAfterLeft: boolean;
}

interface Ev {
  n: number;
  kind: string;
  refused: boolean;
  error?: string;
  staleName?: boolean;
}

interface Action {
  kind: string;
  staleName?: boolean;
  midnight?: boolean;
  rejoinAfterCommit?: boolean;
  run: () => Promise<unknown>;
}

interface Stats {
  attempts: Record<string, number>;
  accepted: Record<string, number>;
  staleAttempts: number;
  midnights: number;
  rejoinsAfterCommit: number;
}

type Check = (r: Run, ev: Ev) => Promise<void>;

const version = async (r: Run) =>
  (await r.g.db.admin<{ version: number }>(`select version from public.challenges where id = $1`, [r.id]))[0]?.version ?? 0;

async function newPhoto(r: Run, u: string): Promise<string> {
  r.photoN += 1;
  const [{ id }] = await r.g.db.as<{ id: string }>(u,
    `select public.add_photo('challenge_before', $1, null, null) as id`, [`${r.g.id}/${u}/before-${r.photoN}.jpg`]);
  return id;
}

async function create(r: Run, type: string, start: number, end: number): Promise<string> {
  const extra = type === 'commit' ? { min_rate: 0.75 }
    : type === 'consistency' ? { target: Math.min(2 + Math.floor(r.rnd() * 4), end - start + 1) }
    : type === 'total' ? { target: 100 } : {};
  const [{ id }] = await r.g.db.as<{ id: string }>(r.leader, `select public.create_challenge($1::jsonb) as id`,
    [JSON.stringify({ name: `Seq ${r.seq}`, type, start_day: day(start), end_day: day(end), ...extra })]);
  return id;
}

function pickPatch(r: Run, n: number): Record<string, unknown> {
  switch (Math.floor(r.rnd() * 8)) {
    case 0: return { name: `Edit ${r.seq}-${n}` };
    case 1: return { description: `mô tả ${n}` };
    case 2: return { reward: `thưởng ${n}` };
    case 3: return { end_day: day(r.dayIndex + 1 + Math.floor(r.rnd() * 8)) };
    case 4: return { start_day: day(r.dayIndex + Math.floor(r.rnd() * 4)) };
    case 5: return { target: 1 + Math.floor(r.rnd() * 5) };
    case 6: return { type: TYPES[Math.floor(r.rnd() * TYPES.length)] };
    default: return { penalty: `phạt ${n}` };
  }
}

async function nextAction(r: Run, n: number): Promise<Action> {
  const x = r.rnd();
  const who = r.rnd() < 0.5 ? r.leo : r.becky;
  const editor = r.rnd() < 0.5 ? r.leader : r.dong;
  const id = r.id;
  if (!r.commitAfterLeft && r.rnd() < 0.5) {
    return {
      kind: 'edit',
      run: async () => {
        await r.g.db.as(r.leo, `select public.join_challenge($1, null)`, [id]);
        await r.g.db.as(r.leo, `select public.leave_challenge($1)`, [id]);
        await r.g.db.as(r.becky, `select public.leave_challenge($1)`, [id]);
        await r.g.db.as(editor, `select public.update_challenge($1, $2, $3::jsonb)`,
          [id, await version(r), JSON.stringify({ type: 'commit' })]);
        r.commitAfterLeft = true;
      },
    };
  }
  if (r.commitAfterLeft && r.rnd() < 0.5) {
    const photo = await newPhoto(r, r.leo);
    return {
      kind: 'join', rejoinAfterCommit: true,
      run: () => r.g.db.as(r.leo, `select public.join_challenge($1, $2)`, [id, photo]),
    };
  }
  if (x < 0.12) {
    const days = Math.floor(r.rnd() * 3);
    return {
      kind: 'advance', midnight: days > 0,
      run: async () => { r.dayIndex += days; await r.g.db.setToday(day(r.dayIndex)); },
    };
  }
  if (x < 0.26) {
    const photo = r.rnd() < 0.6 ? await newPhoto(r, who) : null;
    return { kind: 'join', run: () => r.g.db.as(who, `select public.join_challenge($1, $2)`, [id, photo]) };
  }
  if (x < 0.32) return { kind: 'leave', run: () => r.g.db.as(who, `select public.leave_challenge($1)`, [id]) };
  if (x < 0.44) {
    const value = 1 + Math.floor(r.rnd() * 10);
    return { kind: 'checkin', run: () => r.g.db.as(who, `select public.log_challenge($1, $2)`, [id, value]) };
  }
  if (x < 0.72) {
    const stale = r.rnd() < 0.4;
    const current = await version(r);
    const patch = stale ? { ...pickPatch(r, n), name: `Stale ${r.seq}-${n}` } : pickPatch(r, n);
    const v = stale ? current - 1 : current;
    return {
      kind: 'edit', staleName: stale,
      run: () => r.g.db.as(editor, `select public.update_challenge($1, $2, $3::jsonb)`, [id, v, JSON.stringify(patch)]),
    };
  }
  if (x < 0.76) {
    return {
      kind: 'delete',
      run: async () => {
        const photos = (await r.g.db.admin<{ before_photo: string }>(
          `select before_photo from public.challenge_members where challenge_id = $1 and before_photo is not null`, [id]))
          .map((p) => p.before_photo);
        await r.g.db.as(editor, `select public.delete_challenge($1)`, [id]);
        r.deleted.push({ id, photos });
      },
    };
  }
  if (x < 0.79) return { kind: 'cancel', run: () => r.g.db.as(editor, `select public.cancel_challenge($1)`, [id]) };
  const days = Math.floor(r.rnd() * 3);
  return {
    kind: 'advance', midnight: days > 0,
    run: async () => { r.dayIndex += days; await r.g.db.setToday(day(r.dayIndex)); },
  };
}

function emptyStats(): Stats {
  return { attempts: {}, accepted: {}, staleAttempts: 0, midnights: 0, rejoinsAfterCommit: 0 };
}

async function runSequences(g: Group, check: Check): Promise<Stats> {
  const dong = await g.member('Đông');
  await g.db.as(g.leader, `select public.set_vice_lead($1, true)`, [dong]);
  const leo = await g.member('Leo');
  const becky = await g.member('Becky');
  const r: Run = {
    g, leader: g.leader, dong, leo, becky, rnd: mulberry32(SEED), dayIndex: 0, seq: 0, id: '',
    photoN: 0, snaps: new Map(), versions: new Map(), deleted: [], bodies: new Map(), commitAfterLeft: false,
  };
  const stats = emptyStats();
  for (let seq = 0; seq < SEQUENCES; seq++) {
    r.seq = seq;
    r.commitAfterLeft = false;
    const start = r.dayIndex + Math.floor(r.rnd() * 4);
    const len = 3 + Math.floor(r.rnd() * 6);
    const type = TYPES[Math.floor(r.rnd() * TYPES.length)]!;
    r.id = await create(r, type, start, start + len - 1);
    r.versions.set(r.id, await version(r));
    const events: Ev[] = [];
    let last: Action | undefined;
    for (let n = 0; n < EVENTS; n++) {
      const twice = last !== undefined && r.rnd() < 0.08;
      const action: Action = twice && last ? { ...last, kind: 'double', midnight: false } : await nextAction(r, n);
      stats.attempts[action.kind] = (stats.attempts[action.kind] ?? 0) + 1;
      if (action.staleName) stats.staleAttempts += 1;
      let refused = false;
      let error: string | undefined;
      try {
        await action.run();
      } catch (e) {
        refused = true;
        error = (e as Error).message;
      }
      if (!refused) {
        stats.accepted[action.kind] = (stats.accepted[action.kind] ?? 0) + 1;
        if (action.midnight) stats.midnights += 1;
        if (action.rejoinAfterCommit) stats.rejoinsAfterCommit += 1;
      }
      const ev: Ev = { n, kind: action.kind, refused, error, staleName: action.staleName };
      events.push(ev);
      last = action;
      try {
        await check(r, ev);
      } catch (e) {
        throw new Error(JSON.stringify({ seed: SEED, sequence: seq, failure: (e as Error).message, events }));
      }
    }
  }
  return stats;
}

async function i1(r: Run) {
  const [{ n }] = await r.g.db.admin<{ n: number }>(
    `select count(*)::int as n from public.challenge_members m join public.challenges c on c.id = m.challenge_id
      where c.type = 'commit' and m.left_at is null and m.before_photo is null`);
  if (n > 0) throw new Error(`${n} participant(s) of a commit challenge have no before photo`);
}

async function i2(r: Run) {
  const rows = await r.g.db.admin<{ id: string; fields: string; started: boolean }>(
    `select id, json_build_object('type', type, 'start_day', start_day, 'end_day', end_day, 'min_rate', min_rate,
        'penalty', penalty, 'target', target, 'team_target', team_target, 'lesson_id', lesson_id,
        'exercise_id', exercise_id)::text as fields, start_day <= $1::date as started
      from public.challenges`, [day(r.dayIndex)]);
  for (const x of rows) {
    if (!x.started) continue;
    const key = `I2:${x.id}`;
    const prev = r.snaps.get(key);
    if (prev === undefined) r.snaps.set(key, x.fields);
    else if (prev !== x.fields) throw new Error(`started challenge ${x.id} changed: ${prev} -> ${x.fields}`);
  }
}

async function i3(r: Run) {
  const rows = await r.g.db.admin<{ id: string; ch: string; mem: string; ent: string }>(
    `select c.id, to_jsonb(c)::text as ch,
        (select coalesce(jsonb_agg(to_jsonb(m) order by m.user_id), '[]'::jsonb)::text
           from public.challenge_members m where m.challenge_id = c.id) as mem,
        (select coalesce(jsonb_agg(to_jsonb(e) order by e.user_id, e.day), '[]'::jsonb)::text
           from public.challenge_entries e where e.challenge_id = c.id) as ent
      from public.challenges c where c.cancelled_on is not null`);
  for (const x of rows) {
    const snap = `${x.ch}\n${x.mem}\n${x.ent}`;
    const key = `I3:${x.id}`;
    const prev = r.snaps.get(key);
    if (prev === undefined) r.snaps.set(key, snap);
    else if (prev !== snap) throw new Error(`cancelled challenge ${x.id} changed after the cancel`);
  }
}

async function i4(r: Run) {
  const cancelled = await r.g.db.admin<{ id: string }>(`select id from public.challenges where cancelled_on is not null`);
  for (const { id } of cancelled) {
    const ranking = await r.g.db.as(r.leader,
      `select user_id, value, pct, rank from public.challenge_ranking($1) order by user_id`, [id]);
    const progress = await r.g.db.as<{ user_id: string; penalised: boolean }>(r.leader,
      `select m.user_id, p.* from public.challenge_members m
         cross join lateral public.challenge_commit_progress(m.challenge_id, m.user_id) p
        where m.challenge_id = $1 and m.left_at is null order by m.user_id`, [id]);
    if (progress.some((p) => p.penalised)) throw new Error(`a member of cancelled challenge ${id} is penalised`);
    const snap = JSON.stringify({ ranking, progress });
    const key = `I4:${id}`;
    const prev = r.snaps.get(key);
    if (prev === undefined) r.snaps.set(key, snap);
    else if (prev !== snap) throw new Error(`ranking or progress of cancelled challenge ${id} changed as days passed`);
  }
}

async function i5(r: Run) {
  const [{ n }] = await r.g.db.admin<{ n: number }>(
    `select count(*)::int as n from public.challenge_entries e join public.challenges c on c.id = e.challenge_id
      where e.day < c.start_day or e.day > c.end_day or (c.cancelled_on is not null and e.day > c.cancelled_on)`);
  if (n > 0) throw new Error(`${n} entr(ies) lie outside the challenge days`);
}

async function i6(r: Run, ev: Ev) {
  if (ev.staleName && !ev.refused) throw new Error('an older version that changes the name was stored');
  const rows = await r.g.db.admin<{ id: string; version: number; body: string }>(
    `select id, version, (to_jsonb(challenges) - 'version' - 'cancelled_on' - 'cancelled_by')::text as body from public.challenges`);
  for (const { id, version: now, body } of rows) {
    const prevBody = r.bodies.get(id);
    r.bodies.set(id, body);
    const prev = r.versions.get(id);
    if (prev === undefined) {
      r.versions.set(id, now);
      continue;
    }
    const delta = now - prev;
    const editSaved = (ev.kind === 'edit' || ev.kind === 'double') && !ev.refused;
    if (delta !== 0 && !(delta === 1 && editSaved)) {
      throw new Error(`version of ${id} moved from ${prev} to ${now} on ${ev.kind}`);
    }
    if (editSaved && prevBody !== undefined && prevBody !== body && delta !== 1) {
      throw new Error(`an accepted edit changed ${id} but its version moved by ${delta}, not 1`);
    }
    r.versions.set(id, now);
  }
}

async function i7(r: Run) {
  for (const d of r.deleted) {
    const [{ m, e }] = await r.g.db.admin<{ m: number; e: number }>(
      `select (select count(*) from public.challenge_members where challenge_id = $1)::int as m,
              (select count(*) from public.challenge_entries where challenge_id = $1)::int as e`, [d.id]);
    if (m > 0 || e > 0) throw new Error(`deleted challenge ${d.id} still has ${m} member(s) and ${e} entr(ies)`);
    for (const photo of d.photos) {
      const [{ n }] = await r.g.db.admin<{ n: number }>(`select count(*)::int as n from public.photos where id = $1`, [photo]);
      if (n !== 1) throw new Error(`before photo ${photo} of deleted challenge ${d.id} is gone`);
    }
  }
}

let g: Group;
beforeEach(async () => { g = await setupGroup(TODAY); });
afterEach(() => g.db.close());

describe('Invariants: edit-challenge', () => {
  it('I1: A participant of a commit challenge always has a before photo.', () => runSequences(g, i1), TIMEOUT);
  it('I2: Once a challenge has started, its type, dates, minimum rate, penalty, targets, lesson and exercise never change.', () => runSequences(g, i2), TIMEOUT);
  it('I3: A cancelled challenge never changes again: its row, members and entries stay as they were at the cancel.', () => runSequences(g, i3), TIMEOUT);
  it('I4: Nobody in a cancelled challenge is penalised, and its ranking and progress stay the same as days pass.', () => runSequences(g, i4), TIMEOUT);
  it('I5: Every entry lies between the start day and the end day, and never after the cancel day.', () => runSequences(g, i5), TIMEOUT);
  it('I6: The version grows by one with each saved edit and never otherwise, and a save sent with an older version that would change something is never stored.', () => runSequences(g, i6), TIMEOUT);
  it('I7: A deleted challenge leaves no members and no entries, and its before photos remain.', () => runSequences(g, i7), TIMEOUT);

  it('I1: A participant of a commit challenge always has a before photo. (leave, type to commit, rejoin)', async () => {
    const leo = await g.member('Leo');
    const [{ id }] = await g.db.as<{ id: string }>(g.leader, `select public.create_challenge($1::jsonb) as id`,
      [JSON.stringify({ name: 'Seq scripted', type: 'consistency', target: 2, start_day: day(5), end_day: day(20) })]);
    await g.db.as(leo, `select public.join_challenge($1, null)`, [id]);
    await g.db.as(leo, `select public.leave_challenge($1)`, [id]);
    const [{ version }] = await g.db.admin<{ version: number }>(`select version from public.challenges where id = $1`, [id]);
    await g.db.as(g.leader, `select public.update_challenge($1, $2, $3::jsonb)`, [id, version, JSON.stringify({ type: 'commit' })]);
    const [{ photo }] = await g.db.as<{ photo: string }>(leo,
      `select public.add_photo('challenge_before', $1, null, null) as photo`, [`${g.id}/${leo}/scripted.jpg`]);
    await g.db.as(leo, `select public.join_challenge($1, $2)`, [id, photo]);
    await i1({ g } as unknown as Run);
  }, TIMEOUT);

  it('I1: A participant of a commit challenge always has a before photo. (join, type to commit with an active member)', async () => {
    const leo = await g.member('Leo');
    const [{ id }] = await g.db.as<{ id: string }>(g.leader, `select public.create_challenge($1::jsonb) as id`,
      [JSON.stringify({ name: 'Seq lock', type: 'consistency', target: 2, start_day: day(5), end_day: day(20) })]);
    await g.db.as(leo, `select public.join_challenge($1, null)`, [id]);
    const [{ version }] = await g.db.admin<{ version: number }>(`select version from public.challenges where id = $1`, [id]);
    await g.db.as(g.leader, `select public.update_challenge($1, $2, $3::jsonb)`, [id, version, JSON.stringify({ type: 'commit' })])
      .catch(() => undefined);
    await i1({ g } as unknown as Run);
  }, TIMEOUT);

  it('I3: A cancelled challenge never changes again: a second cancel is refused, also on the same day (database)', async () => {
    const [{ id }] = await g.db.as<{ id: string }>(g.leader, `select public.create_challenge($1::jsonb) as id`,
      [JSON.stringify({ name: 'Cancel twice', type: 'total', target: 5, start_day: day(-2), end_day: day(10) })]);
    await g.db.as(g.leader, `select public.cancel_challenge($1)`, [id]);
    await rejects(g.db.as(g.leader, `select public.cancel_challenge($1)`, [id]), /this challenge was cancelled/);
  }, TIMEOUT);

  it('I3: A cancelled challenge never changes again: a check-in after the cancel is refused (database)', async () => {
    const leo = await g.member('Leo');
    const [{ id }] = await g.db.as<{ id: string }>(g.leader, `select public.create_challenge($1::jsonb) as id`,
      [JSON.stringify({ name: 'Check in after cancel', type: 'total', target: 5, start_day: day(-2), end_day: day(10) })]);
    await g.db.as(leo, `select public.join_challenge($1, null)`, [id]);
    await g.db.as(g.leader, `select public.cancel_challenge($1)`, [id]);
    await rejects(g.db.as(leo, `select public.log_challenge($1, 1)`, [id]), /this challenge was cancelled/);
  }, TIMEOUT);

  it('generator reaches the interesting events', async () => {
    const stats = await runSequences(g, async () => {});
    expect(stats.rejoinsAfterCommit).toBeGreaterThan(0);
    expect(stats.accepted['join'] ?? 0).toBeGreaterThan(0);
    expect(stats.accepted['cancel'] ?? 0).toBeGreaterThan(0);
    expect(stats.accepted['delete'] ?? 0).toBeGreaterThan(0);
    expect(stats.staleAttempts).toBeGreaterThan(0);
    expect(stats.midnights).toBeGreaterThan(0);
  }, TIMEOUT);
});
