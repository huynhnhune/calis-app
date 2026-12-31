// Api implementation for trial mode: SQL against the in-page PGlite database, signed in as a sample member.
// Business rules run in the same SQL functions as production; reads mirror supabaseApi's mapping.
import { vnToday } from '@calis/domain';
import { resizePhoto } from '../../photos';
import type { Api, Assignment, BodyRow, CheckinDay, Challenge, Item, Level, Me, MemberSchedule, Photo, ProfileData, Role, RosterRow, Session, TestRow } from '../types';
import type { LocalDb, Row, Tx } from './localDb';

let state: Promise<{ db: LocalDb; ids: Record<string, string> }> | null = null;
let current = '';
const files = new Map<string, string>(); // storage path → object URL

function boot() {
  state ??= (async () => {
    const [{ openLocalDb }, { seed }] = await Promise.all([import('./localDb'), import('./seed')]);
    const db = await openLocalDb();
    const ids = await seed(db);
    const wanted = new URLSearchParams(location.search).get('as') ?? 'Leo';
    current = ids[wanted] ?? ids.Leo!;
    return { db, ids };
  })();
  return state;
}

/** Trial bar: the sample members, and switching who is signed in. */
export async function trialMembers(): Promise<{ current: string; members: Array<{ id: string; name: string; role: Role }> }> {
  const { db, ids } = await boot();
  const roles = new Map((await db.admin<{ id: string; role: Role }>('select user_id::text as id, role::text as role from public.memberships')).map((r) => [r.id, r.role]));
  const members = Object.entries(ids).map(([name, id]) => {
    const role = roles.get(id);
    if (!role) throw new Error(`trial member ${name} (${id}) has no membership row`);
    return { id, name, role };
  });
  return { current, members };
}
export function switchTrialUser(id: string): void { current = id; }

async function as<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
  const { db } = await boot();
  return db.as(current, fn);
}
async function q<T extends Row = Row>(sql: string, params: unknown[] = []): Promise<T[]> {
  return as(async (tx) => (await tx.query<T>(sql, params)).rows);
}
const toParam = (v: unknown): unknown => {
  if (Array.isArray(v)) return v.some((x) => x !== null && typeof x === 'object') ? JSON.stringify(v) : `{${v.join(',')}}`;
  if (v !== null && typeof v === 'object') return JSON.stringify(v);
  return v;
};
/** Like supabase.rpc: scalar results are unwrapped, set-returning functions give rows. */
async function rpc<T = unknown>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const names = Object.keys(args);
  const sql = `select * from public.${fn}(${names.map((n, i) => `${n} => $${i + 1}`).join(', ')})`;
  return as(async (tx) => {
    const r = await tx.query<Row>(sql, names.map((n) => toParam(args[n])));
    if (r.fields.length === 1 && r.fields[0]!.name === fn) return (r.rows[0]?.[fn] ?? null) as T;
    return r.rows as T;
  });
}
const toItems = (raw: unknown): Item[] => (raw as Item[] | null) ?? [];

export const localApi: Api = {
  incomingPokes(day) { return rpc('incoming_pokes', { p_day: day }); },
  dayLog(userId, day) { return rpc('day_log', { p_user: userId, p_day: day }); },
  myTrainingHistory(from, to) { return rpc('my_training_history', { p_from: from, p_to: to }); },
  async undoSkip(index) { await rpc('undo_skip', { p_index: index }); },
  async completeExtraDay() { await rpc('complete_extra_day'); },
  sessionResults(sessionId) { return rpc('session_results', { p_session: sessionId }); },
  async daySkips(day) {
    const rows = await rpc<Array<{ user_id: string; display_name: string; exercise_name: string; reason: string }>>('day_skips', { p_day: day });
    return rows.map((row) => ({ userId: row.user_id, name: row.display_name, exerciseName: row.exercise_name, reason: row.reason }));
  },
  async leaveChallenge(id) { await rpc('leave_challenge', { p_id: id }); },
  challengeParticipantPhotos(id) { return rpc('challenge_participant_photos', { p_id: id }); },
  async resetMyTrainingDays() { await rpc('reset_my_training_days'); },
  activeInvite() { return rpc('active_invite'); },
  async setStreakGoal(days) { await q('update profiles set streak_goal = $1 where id = auth.uid()', [days]); },
  async deleteGroupPhoto(id) {
    const path = await rpc<string>('group_photo_delete_target', { p_id: id });
    await rpc('delete_group_photo', { p_id: id });
    const url = files.get(path);
    if (url) URL.revokeObjectURL(url);
    files.delete(path);
  },
  today: () => vnToday(),
  async signInWithGoogle() {}, async lastSignInFailed() { return false; }, async signOut() {},

  async me(): Promise<Me | null> {
    await boot();
    const [m] = await q<{ role: Me['role']; level: Level; group_id: string; display_name: string; privacy: Me['privacy']; streak_goal: number | null }>(
      `select m.role, m.level, m.group_id, p.display_name, p.privacy, p.streak_goal from memberships m join profiles p on p.id = m.user_id where m.user_id = auth.uid()`);
    if (!m) return null;
    const today = vnToday();
    const planDays = await rpc<number[]>('plan_days', { p_user: current, p_day: today });
    const [pending] = await q<{ weekdays: number[]; to_default: boolean; effective_from: string }>(
      `select weekdays, to_default, effective_from from member_plans where user_id = auth.uid() and effective_from > $1::date order by effective_from desc limit 1`, [today]);
    return { id: current, name: m.display_name, privacy: m.privacy, streakGoal: m.streak_goal, role: m.role, level: m.level, groupId: m.group_id, planDays,
      pendingPlan: pending ? { days: pending.to_default ? null : pending.weekdays, from: pending.effective_from } : null };
  },
  async createInvite() { return rpc<string>('create_invite'); },
  async joinGroup(code, name) { await rpc('join_group', { p_code: code, p_display_name: name }); },

  async roster(day): Promise<RosterRow[]> {
    const rows = await rpc<Array<{ user_id: string; display_name: string; level: Level; status: RosterRow['status']; done: boolean }>>('day_roster', { p_day: day });
    return rows.map((r) => ({ userId: r.user_id, name: r.display_name, level: r.level, status: r.status, done: r.done }));
  },
  async dayEntry(day) {
    const [r] = await q<{ day: string; mode: Session['kind'] | null; progress: unknown; completed_at: string | null }>(
      `select day, mode, progress, completed_at from day_entries where user_id = auth.uid() and day = $1::date`, [day]);
    return r ? { day: r.day, mode: r.mode as never, progress: (r.progress as never) ?? [], completedAt: r.completed_at } : null;
  },
  async myAssignment(day): Promise<Assignment | null> {
    const [a] = await rpc<Array<{ id: string; target_level: Level | null; target_user: string | null; note: string | null; items: unknown }>>('my_assignment', { p_day: day });
    return a ? { id: a.id, targetLevel: a.target_level, targetUser: a.target_user, note: a.note, items: toItems(a.items) } : null;
  },
  async confirmDay(day, mode) { await rpc('confirm_day', { p_day: day, p_mode: mode }); },
  async tick(index, done) { await rpc('tick_item', { p_index: index, p_done: done }); },
  async skip(index, reason) { await rpc('skip_item', { p_index: index, p_reason: reason }); },
  async completeDay() { await rpc('complete_day'); },
  async streak(userId) { return rpc<number | null>('streak', { p_user: userId }); },
  async weekCount(userId) {
    const rows = await rpc<Array<{ done: number; planned: number }>>('week_count', { p_user: userId });
    return rows[0] ?? { done: 0, planned: 0 };
  },

  async sessions(from, to): Promise<Session[]> {
    const rows = await q<{ id: string; day: string; start_time: string; title: string; plan: string | null; place: string | null; kind: Session['kind'];
      cancelled_reason: string | null; going: Session['going']; checked_in_members: Session['going']; declined_count: number; my_answer: boolean | null; checked_in: boolean }>(`
      select s.id, s.day, to_char(s.start_time, 'HH24:MI') as start_time, s.title, s.plan, s.place, s.kind, s.cancelled_reason,
             coalesce((select json_agg(json_build_object('userId', r.user_id, 'name', p.display_name) order by p.display_name)
                         from rsvps r join profiles p on p.id = r.user_id where r.session_id = s.id and r.going), '[]') as going,
             coalesce((select json_agg(json_build_object('userId', c.user_id, 'name', p.display_name) order by p.display_name)
                         from checkins c join profiles p on p.id = c.user_id where c.session_id = s.id), '[]') as checked_in_members,
             (select count(*)::int from rsvps r where r.session_id = s.id and not r.going) as declined_count,
             (select r.going from rsvps r where r.session_id = s.id and r.user_id = auth.uid()) as my_answer,
             exists (select 1 from checkins c where c.session_id = s.id and c.user_id = auth.uid()) as checked_in
        from sessions s where s.day between $1::date and $2::date order by s.day, s.start_time`, [from, to]);
    return rows.map((s) => ({ id: s.id, day: s.day, startTime: s.start_time, title: s.title, plan: s.plan, place: s.place, kind: s.kind,
      cancelledReason: s.cancelled_reason, going: s.going, checkedInMembers: s.checked_in_members, declinedCount: s.declined_count, myAnswer: s.my_answer, checkedIn: s.checked_in }));
  },
  async answerSession(id, going) { await rpc('answer_session', { p_session: id, p_going: going }); },
  async checkIn(id) { await rpc('check_in', { p_session: id }); },
  async cancelSession(id, reason) { await rpc('cancel_session', { p_session: id, p_reason: reason }); },
  async restoreSession(id) { await rpc('restore_session', { p_session: id }); },

  async feed() {
    const rows = await q<{ id: string; actor: string | null; kind: string; payload: Record<string, unknown>; created_at: string; name: string | null;
      reactions: Array<{ user_id: string; emoji: 'fire' | 'muscle' | 'clap' | 'wow' }>; comments: Array<{ name: string; body: string }> }>(`
      select e.id, e.actor, e.kind, e.payload, e.created_at, p.display_name as name,
             coalesce((select json_agg(json_build_object('user_id', r.user_id, 'emoji', r.emoji)) from reactions r where r.event_id = e.id), '[]') as reactions,
             coalesce((select json_agg(json_build_object('name', cp.display_name, 'body', c.body) order by c.created_at)
                         from comments c join profiles cp on cp.id = c.user_id where c.event_id = e.id), '[]') as comments
        from feed_events e left join profiles p on p.id = e.actor
       where e.kind <> 'checkin' order by e.created_at desc limit 50`);
    return rows.map((e) => {
      const reactions: Partial<Record<'fire' | 'muscle' | 'clap' | 'wow', string[]>> = {};
      for (const r of e.reactions) (reactions[r.emoji] ??= []).push(r.user_id);
      return { id: e.id, actorId: e.actor, actorName: e.name ?? '', kind: e.kind, payload: e.payload, createdAt: e.created_at, reactions, comments: e.comments };
    });
  },
  async toggleReaction(eventId, emoji) { await rpc('toggle_reaction', { p_event: eventId, p_emoji: emoji }); },
  async addComment(eventId, body) { await q('insert into comments (event_id, user_id, body) values ($1, auth.uid(), $2)', [eventId, body]); },
  async poke(userId) { await rpc('poke', { p_user: userId }); },

  async challenges(): Promise<Challenge[]> {
    const today = vnToday();
    const rows = await q<{ id: string; name: string; type: Challenge['type']; start_day: string; end_day: string; penalty: string | null; target: number | null; team_target: number | null; min_rate: number | null; lesson_id: string | null; exercise_id: string | null; cancelled_on: string | null; version: number; description: string | null; reward: string | null;
      participants: number; joined: boolean; before: string | null; after: string | null; checked: boolean }>(`
      select c.id, c.name, c.type, c.start_day, c.end_day, c.penalty, c.target, c.team_target, c.min_rate, c.lesson_id, c.exercise_id, c.cancelled_on, c.version, c.description, c.reward,
             (select count(*)::int from challenge_members m where m.challenge_id = c.id and m.left_at is null) as participants,
             me.user_id is not null as joined,
             (select path from photos where id = me.before_photo) as before, (select path from photos where id = me.after_photo) as after,
             exists (select 1 from challenge_entries e where e.challenge_id = c.id and e.user_id = auth.uid() and e.day = $1::date) as checked
        from challenges c left join challenge_members me on me.challenge_id = c.id and me.user_id = auth.uid() and me.left_at is null
       order by c.start_day desc`, [today]);
    return Promise.all(rows.map(async (c) => {
      let progress: Challenge['progress'] = null;
      if (c.joined && c.type === 'commit') {
        const [p] = await rpc<Array<{ total: number; need: number; done: number; days_left: number; possible: boolean; passed: boolean; penalised: boolean }>>('challenge_commit_progress', { p_id: c.id, p_user: current });
        if (p) progress = { total: p.total, need: p.need, done: p.done, daysLeft: p.days_left, possible: p.possible, passed: p.passed, penalised: p.penalised };
      }
      const ranking = c.joined || c.team_target ? await rpc<Array<{ user_id: string; rank: number; value: number | null }>>('challenge_ranking', { p_id: c.id }) : [];
      return { id: c.id, name: c.name, type: c.type, startDay: c.start_day, endDay: c.end_day, joined: c.joined, teamTarget: c.team_target, teamTotal: ranking.reduce((sum, row) => sum + Number(row.value ?? 0), 0), penalty: c.penalty, progress,
        myRank: ranking.find((r) => r.user_id === current)?.rank ?? null, participants: c.participants, target: c.target,
        minRate: c.min_rate === null ? null : Number(c.min_rate),
        lessonId: c.lesson_id, exerciseId: c.exercise_id, cancelledOn: c.cancelled_on, version: c.version, description: c.description, reward: c.reward, checkedToday: c.checked, myBeforePhoto: c.before, myAfterPhoto: c.after,
        myCheckins: c.joined && c.type === 'consistency' ? Number(ranking.find((r) => r.user_id === current)?.value ?? 0) : null };
    }));
  },
  async challengeRanking(id) {
    const rows = await rpc<Array<{ user_id: string; value: number | null; pct: number | null; rank: number }>>('challenge_ranking', { p_id: id });
    return rows.map((r) => ({ userId: r.user_id, value: r.value === null ? null : Number(r.value),
      percent: r.pct === null ? null : Number(r.pct), rank: r.rank }));
  },
  async challengeDays(id) { return rpc<CheckinDay[]>('challenge_days', { p_id: id }); },
  async createChallenge(c) {
    return rpc<string>('create_challenge', { p: { name: c.name, type: c.type, start_day: c.startDay, end_day: c.endDay, min_rate: c.minRate,
      penalty: c.penalty || null, target: c.target, team_target: c.teamTarget ?? null, exercise_id: c.exerciseId, lesson_id: c.lessonId, description: c.description || null, reward: c.reward || null } });
  },
  updateChallenge(id, version, patch) {
    const keys: Record<string, string> = { startDay: 'start_day', endDay: 'end_day', minRate: 'min_rate', teamTarget: 'team_target', exerciseId: 'exercise_id', lessonId: 'lesson_id' };
    const p = Object.fromEntries(Object.entries(patch).map(([k, v]) => [keys[k] ?? k, v]));
    return rpc<number>('update_challenge', { p_id: id, p_version: version, p });
  },
  async deleteChallenge(id) { await rpc('delete_challenge', { p_id: id }); },
  async cancelChallenge(id) { await rpc('cancel_challenge', { p_id: id }); },
  async joinChallenge(id, beforePhoto) { await rpc('join_challenge', { p_id: id, p_before_photo: beforePhoto }); },
  async logChallenge(id, value) { await rpc('log_challenge', { p_id: id, p_value: value }); },
  async setAfterPhoto(id, photo) { await rpc('set_after_photo', { p_id: id, p_photo: photo }); },

  async uploadPhoto(kind, file, caption, sessionId) {
    const [m] = await q<{ group_id: string }>(`select group_id from memberships where user_id = auth.uid()`);
    const blob = await resizePhoto(file);
    const path = `${m!.group_id}/${current}/${crypto.randomUUID()}.jpg`;
    const id = await rpc<string>('add_photo', { p_kind: kind, p_path: path, p_caption: caption, p_session: sessionId });
    files.set(path, URL.createObjectURL(blob));
    return id;
  },
  async photoUrl(_kind, path) {
    const url = files.get(path);
    if (!url) throw new Error('photo not found');
    return url;
  },
  async downloadPhoto(_kind, path) {
    const url = files.get(path);
    if (!url) throw new Error('photo not found');
    return (await fetch(url)).blob();
  },
  async album(): Promise<Photo[]> {
    const rows = await q<{ id: string; kind: Photo['kind']; path: string; caption: string | null; created_at: string; session_id: string | null; name: string }>(`
      select a.id, a.kind, a.path, a.caption, a.created_at, a.session_id, p.display_name as name
        from public.album() a join profiles p on p.id = a.owner limit 60`);
    return rows.map((p) => ({ id: p.id, kind: p.kind, path: p.path, caption: p.caption, ownerName: p.name, createdAt: p.created_at, sessionId: p.session_id }));
  },
  async groupCover(): Promise<Photo | null> {
    const [p] = await q<{ id: string; kind: Photo['kind']; path: string; caption: string | null; created_at: string; session_id: string | null; name: string }>(`
      select p.id, p.kind, p.path, p.caption, p.created_at, p.session_id, pr.display_name as name
        from photos p join profiles pr on pr.id = p.owner where p.kind = 'cover' order by p.created_at desc limit 1`);
    return p ? { id: p.id, kind: p.kind, path: p.path, caption: p.caption, ownerName: p.name, createdAt: p.created_at, sessionId: p.session_id } : null;
  },
  async subscribePush(endpoint, p256dh, auth) { await rpc('subscribe_push', { p_endpoint: endpoint, p_p256dh: p256dh, p_auth: auth }); },
  async unsubscribePush(endpoint) { await rpc('unsubscribe_push', { p_endpoint: endpoint }); },
  async subscribeApns(token, environment) { await rpc('subscribe_apns', { p_token: token, p_environment: environment }); },

  async avatar(userId) {
    const [row] = await q<{ path: string }>("select path from photos where owner = $1 and kind = 'avatar' order by created_at desc limit 1", [userId]);
    return row?.path ?? null;
  },
  async profileData() {
    return as(async (tx) => {
      const tests = await tx.query<ProfileData['tests'][number]>(
        'select test, value, measured_on as day from fitness_tests where user_id = auth.uid() order by measured_on, id');
      const body = await tx.query<ProfileData['body'][number]>(
        'select metric, value, measured_on as day from body_metrics where user_id = auth.uid() order by measured_on, id');
      const skills = await tx.query<ProfileData['skills'][number]>(
        'select skill, stage, best, achieved_on from skill_progress where user_id = auth.uid()');
      return { tests: tests.rows, body: body.rows, skills: skills.rows };
    });
  },
  async recordTest(test, value) { await rpc('record_test', { p_test: test, p_value: value }); },
  async recordBodyMetric(metric, value) { await rpc('record_body_metric', { p_metric: metric, p_value: value }); },
  async advanceSkill(skill) { await rpc('record_skill_stage', { p_skill: skill, p_best: null }); },
  async setPrivacy(privacy) { await q('update profiles set privacy = $1 where id = auth.uid()', [privacy]); },
  async testSummary(userId) { return rpc<TestRow[]>('test_summary', { p_user: userId }); },
  async strengths(userId) { return rpc('strengths', { p_user: userId }); },
  async setMyTrainingDays(days) { await rpc('set_my_training_days', { p_days: days }); },

  async assignmentOverview(from, to) {
    const rows = await rpc<Array<{ day: string; id: string; target_level: Level | null; target_user: string | null; note: string | null; items: unknown }>>(
      'assignment_overview', { p_from: from, p_to: to });
    return rows.map((a) => ({ day: a.day, id: a.id, targetLevel: a.target_level, targetUser: a.target_user, note: a.note, items: toItems(a.items) }));
  },
  async deleteAssignment(id) { await rpc('delete_assignment', { p_id: id }); },
  async planOverview() { return rpc('plan_overview'); },
  async lessons() {
    const rows = await q<{ id: string; name: string; note: string | null; items: Item[] | null }>(`
      select l.id, l.name, l.note,
             (select json_agg(json_build_object('position', i.position, 'section', i.section, 'exercise', i.exercise_id, 'combo', i.combo_id,
                       'sets', i.sets, 'reps', i.reps, 'name', coalesce(x.name, c.code, ''),
                       'unit', case when i.combo_id is not null then 'round' else coalesce(x.unit, 'rep') end, 'parts', c.parts) order by i.position)
                from lesson_items i left join exercises x on x.id = i.exercise_id left join combos c on c.id = i.combo_id
               where i.lesson_id = l.id) as items
        from lessons l order by l.name`);
    return rows.map((l) => ({ id: l.id, name: l.name, note: l.note, items: l.items ?? [] }));
  },
  async assignWorkout(target, days, items, note) {
    return rpc<number>('assign_workout', { p_level: target.level, p_user: target.user, p_days: days, p_items: items, p_note: note });
  },

  async exercises() { return q(`select id, name, unit from exercises order by name`) as never; },
  async saveLesson(id, name, note, items) { return rpc<string>('save_lesson', { p_id: id, p_name: name, p_note: note, p_items: items }); },
  async duplicateLesson(id) { return rpc<string>('duplicate_lesson', { p_id: id }); },
  async deleteLesson(id) { await rpc('delete_lesson', { p_id: id }); },
  async combos() { return q(`select id, code, parts from combos order by code`) as never; },
  async saveCombo(id, code, parts) { return rpc<string>('save_combo', { p_id: id, p_code: code, p_parts: parts }); },
  async deleteCombo(id) { await rpc('delete_combo', { p_id: id }); },

  async memberSchedules() { return rpc<MemberSchedule[]>('member_schedule_overview'); },
  async memberDetail(userId) {
    const today = vnToday();
    const att = await rpc<Array<{ done: number; planned: number }>>('attendance', { p_user: userId, p_days: 28 });
    const tests = await rpc<TestRow[]>('test_summary', { p_user: userId });
    const body = await rpc<Array<{ metric: BodyRow['metric']; first_value: number | null; last_value: number | null; pct_change: number | null }>>('body_summary', { p_user: userId });
    const skips = await rpc<Array<{ day: string; exercise_name: string; reason: string }>>('member_skips', { p_user: userId, p_days: 28 });
    const planDays = await rpc<number[]>('plan_days', { p_user: userId, p_day: today });
    const [plan] = await q<{ to_default: boolean }>(`select to_default from member_plans where user_id = $1 and effective_from <= $2::date
      order by effective_from desc, created_at desc limit 1`, [userId, today]);
    return {
      attendance: att[0] ?? { done: 0, planned: 0 }, tests,
      body: body.map((b) => ({ metric: b.metric, firstValue: b.first_value, lastValue: b.last_value, pctChange: b.pct_change })),
      skips: skips.map((r) => ({ day: r.day, exerciseName: r.exercise_name, reason: r.reason })),
      planDays, ownPlan: Boolean(plan && !plan.to_default),
    };
  },
  async setLevel(userId, level) { await rpc('set_level', { p_user: userId, p_level: level }); },
  async setViceLead(userId, on) { await rpc('set_vice_lead', { p_user: userId, p_on: on }); },
  async leaderSetTrainingDays(userId, days) { await rpc('leader_set_training_days', { p_user: userId, p_days: days }); },
  async levelPlans() {
    const out: Record<Level, number[]> = { base: [], mid: [], adv: [] };
    for (const r of await q<{ level: Level; weekdays: number[] }>(`select level, weekdays from level_plans`)) out[r.level] = [...r.weekdays].sort();
    return out;
  },
  async setLevelPlan(level, days) { await rpc('set_level_plan', { p_level: level, p_days: days }); },
  async schedule() {
    const [r] = await q<{ weekdays: number[]; start_time: string }>(`select weekdays, to_char(start_time, 'HH24:MI') as start_time from group_schedule`);
    return r ? { weekdays: [...r.weekdays].sort(), time: r.start_time } : { weekdays: [2, 4], time: '18:00' };
  },
  async setSchedule(weekdays, time) { await rpc('set_schedule', { p_weekdays: weekdays, p_start: time }); },
  async addSession(s) {
    return rpc<string>('add_session', { p_day: s.day, p_start: s.time, p_title: s.title, p_plan: s.plan || null, p_place: s.place || null });
  },
};
