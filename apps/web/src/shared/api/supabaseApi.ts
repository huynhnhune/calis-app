import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { vnToday } from '@calis/domain';
import { bucketFor, resizePhoto } from '../photos';
import { IOS_REDIRECT, iosAuthStorage, iosWebAuth, isIosApp } from '../ios/iosBridge';
import type {
  Api, CheckinDay, Photo, Assignment, BodyRow, Challenge, Combo, DayEntry, Exercise, FeedEvent, Item, Lesson, Level, Me, MemberSchedule, PlanCell, ProfileData, RosterRow, Session, StrengthRow, TestRow,
} from './types';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
export const configured = Boolean(url && anonKey);

const sb: SupabaseClient | null = configured
  ? createClient(url!, anonKey!, { auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: !isIosApp, ...(isIosApp ? { storage: iosAuthStorage } : {}) } })
  : null;
function db(): SupabaseClient {
  if (!sb) throw new Error('Supabase is not configured (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY)');
  return sb;
}

/** Throws the database message so the UI can map it to Vietnamese. */
function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}
async function rpc<T = unknown>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  return check(await db().rpc(fn, args)) as T;
}
async function uid(): Promise<string> {
  const { data } = await db().auth.getUser();
  if (!data.user) throw new Error('not signed in');
  return data.user.id;
}
const SIGN_IN_KEY = 'calis.google-sign-in';
const AUTH_PARAMS = ['code', 'error', 'error_code', 'error_description'];
const redirectTo = () => location.origin + location.pathname;
function cleanAuthParams(): void {
  const params = new URLSearchParams(location.search);
  if (!AUTH_PARAMS.some((p) => params.has(p))) return;
  for (const p of AUTH_PARAMS) params.delete(p);
  const search = params.toString();
  history.replaceState(history.state, '', location.pathname + (search ? `?${search}` : '') + location.hash);
}
const hhmm = (t: string) => t.slice(0, 5);
const toItems = (raw: unknown): Item[] => (raw as Item[] | null) ?? [];

export const supabaseApi: Api = {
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
  async setStreakGoal(days) { check(await db().from('profiles').update({ streak_goal: days }).eq('id', await uid())); },
  async deleteGroupPhoto(id) {
    const path = await rpc<string>('group_photo_delete_target', { p_id: id });
    check(await db().storage.from('group-media').remove([path]));
    await rpc('delete_group_photo', { p_id: id });
  },
  today: () => vnToday(),

  async signInWithGoogle() {
    if (isIosApp) {
      const { data, error } = await db().auth.signInWithOAuth({
        provider: 'google', options: { redirectTo: IOS_REDIRECT, skipBrowserRedirect: true, queryParams: { prompt: 'select_account' } },
      });
      if (!data?.url) throw new Error(error?.message ?? 'sign-in could not start');
      const params = new URL(await iosWebAuth(data.url)).searchParams;
      const code = params.get('code');
      if (!code) throw new Error(params.get('error_description') ?? 'sign-in failed');
      const exchange = await db().auth.exchangeCodeForSession(code);
      if (exchange.error) throw new Error(exchange.error.message);
      return;
    }
    sessionStorage.setItem(SIGN_IN_KEY, 'pending');
    const { error } = await db().auth.signInWithOAuth({
      provider: 'google', options: { redirectTo: redirectTo(), queryParams: { prompt: 'select_account' } },
    });
    if (error) { sessionStorage.removeItem(SIGN_IN_KEY); throw new Error(error.message); }
  },
  async lastSignInFailed() {
    const params = new URLSearchParams(location.search);
    const urlError = params.has('error') || params.has('error_description');
    const { data } = await db().auth.getSession();
    const pending = sessionStorage.getItem(SIGN_IN_KEY) === 'pending';
    sessionStorage.removeItem(SIGN_IN_KEY);
    cleanAuthParams();
    return !data.session && (urlError || pending);
  },
  async signOut() {
    sessionStorage.removeItem(SIGN_IN_KEY);
    const { error } = await db().auth.signOut({ scope: 'local' });
    if (error) throw new Error(error.message);
  },

  async me(): Promise<Me | null> {
    const id = await uid();
    sessionStorage.removeItem(SIGN_IN_KEY);
    cleanAuthParams();
    const m = check(await db().from('memberships')
      .select('role, level, group_id, profiles!inner(display_name, privacy, streak_goal)').eq('user_id', id).maybeSingle());
    if (!m) return null;
    const today = vnToday();
    const planDays = await rpc<number[]>('plan_days', { p_user: id, p_day: today });
    const pending = check(await db().from('member_plans').select('weekdays, to_default, effective_from')
      .eq('user_id', id).gt('effective_from', today).order('effective_from', { ascending: false }).limit(1).maybeSingle());
    const p = (m as unknown as { profiles: { display_name: string; privacy: Me['privacy']; streak_goal: number | null } }).profiles;
    return {
      id, name: p.display_name, privacy: p.privacy, streakGoal: p.streak_goal, role: m.role, level: m.level, groupId: m.group_id, planDays,
      pendingPlan: pending ? { days: pending.to_default ? null : pending.weekdays, from: pending.effective_from } : null,
    };
  },
  async createInvite() { return rpc<string>('create_invite'); },
  async joinGroup(code, name) {
    await rpc('join_group', { p_code: code, p_display_name: name });
  },

  async roster(day): Promise<RosterRow[]> {
    const rows = await rpc<Array<{ user_id: string; display_name: string; level: RosterRow['level']; status: RosterRow['status']; done: boolean }>>('day_roster', { p_day: day });
    return rows.map((r) => ({ userId: r.user_id, name: r.display_name, level: r.level, status: r.status, done: r.done }));
  },
  async dayEntry(day): Promise<DayEntry | null> {
    const id = await uid();
    const r = check(await db().from('day_entries').select('day, mode, progress, completed_at').eq('user_id', id).eq('day', day).maybeSingle());
    return r ? { day: r.day, mode: r.mode, progress: r.progress ?? [], completedAt: r.completed_at } : null;
  },
  async myAssignment(day): Promise<Assignment | null> {
    const rows = await rpc<Array<{ id: string; target_level: Assignment['targetLevel']; target_user: string | null; note: string | null; items: unknown }>>('my_assignment', { p_day: day });
    const a = rows[0];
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
    const id = await uid();
    const rows = check(await db().from('sessions')
      .select('id, day, start_time, title, plan, place, kind, cancelled_reason, rsvps(user_id, going, profiles(display_name)), checkins(user_id, profiles(display_name))')
      .gte('day', from).lte('day', to).order('day').order('start_time'));
    type Row = { id: string; day: string; start_time: string; title: string; plan: string | null; place: string | null; kind: Session['kind']; cancelled_reason: string | null;
      rsvps: Array<{ user_id: string; going: boolean; profiles: { display_name: string } | null }>; checkins: Array<{ user_id: string; profiles: { display_name: string } | null }> };
    return (rows as unknown as Row[]).map((s) => ({
      id: s.id, day: s.day, startTime: hhmm(s.start_time), title: s.title, plan: s.plan, place: s.place, kind: s.kind,
      cancelledReason: s.cancelled_reason,
      going: s.rsvps.filter((r) => r.going).map((r) => ({ userId: r.user_id, name: r.profiles?.display_name ?? '' })),
      checkedInMembers: s.checkins.map((c) => ({ userId: c.user_id, name: c.profiles?.display_name ?? '' })),
      declinedCount: s.rsvps.filter((r) => !r.going).length,
      myAnswer: s.rsvps.find((r) => r.user_id === id)?.going ?? null,
      checkedIn: s.checkins.some((c) => c.user_id === id),
    }));
  },
  async answerSession(id, going) { await rpc('answer_session', { p_session: id, p_going: going }); },
  async checkIn(id) { await rpc('check_in', { p_session: id }); },
  async cancelSession(id, reason) { await rpc('cancel_session', { p_session: id, p_reason: reason }); },
  async restoreSession(id) { await rpc('restore_session', { p_session: id }); },

  async feed(): Promise<FeedEvent[]> {
    const rows = check(await db().from('feed_events')
      // `reactions` (event_id, user_id in its key) also links feed_events to profiles, so the actor's profile must be named.
      .select('id, actor, kind, payload, created_at, profiles!feed_events_actor_fkey(display_name), reactions(user_id, emoji), comments(body, created_at, profiles(display_name))')
      // Check-ins are recorded as events but not shown; filtered here so they do not use up the limit.
      .neq('kind', 'checkin')
      .order('created_at', { ascending: false }).limit(50));
    type Row = { id: string; actor: string | null; kind: string; payload: Record<string, unknown>; created_at: string; profiles: { display_name: string } | null;
      reactions: Array<{ user_id: string; emoji: FeedEvent['reactions'] extends Partial<Record<infer E, unknown>> ? E : never }>;
      comments: Array<{ body: string; profiles: { display_name: string } | null }> };
    return (rows as unknown as Row[]).map((e) => {
      const reactions: FeedEvent['reactions'] = {};
      for (const r of e.reactions) (reactions[r.emoji] ??= []).push(r.user_id);
      return { id: e.id, actorId: e.actor, actorName: e.profiles?.display_name ?? '', kind: e.kind, payload: e.payload, createdAt: e.created_at,
        reactions, comments: e.comments.map((c) => ({ name: c.profiles?.display_name ?? '', body: c.body })) };
    });
  },
  async toggleReaction(eventId, emoji) { await rpc('toggle_reaction', { p_event: eventId, p_emoji: emoji }); },
  async addComment(eventId, body) { check(await db().from('comments').insert({ event_id: eventId, user_id: await uid(), body })); },
  async poke(userId) { await rpc('poke', { p_user: userId }); },

  async challenges(): Promise<Challenge[]> {
    const id = await uid();
    const today = vnToday();
    const rows = check(await db().from('challenges')
      .select('id, name, type, start_day, end_day, penalty, target, team_target, min_rate, lesson_id, exercise_id, cancelled_on, version, description, reward, challenge_members(user_id, left_at, before:photos!challenge_members_before_photo_fkey(path), after:photos!challenge_members_after_photo_fkey(path))')
      .order('start_day', { ascending: false }));
    type Row = { id: string; name: string; type: Challenge['type']; start_day: string; end_day: string; penalty: string | null; target: number | null; team_target: number | null; min_rate: number | null; lesson_id: string | null; exercise_id: string | null; cancelled_on: string | null; version: number; description: string | null; reward: string | null;
      challenge_members: Array<{ user_id: string; left_at: string | null; before: { path: string } | null; after: { path: string } | null }> };
    const mine = check(await db().from('challenge_entries').select('challenge_id').eq('user_id', id).eq('day', today)) as Array<{ challenge_id: string }>;
    return Promise.all((rows as unknown as Row[]).map(async (c) => {
      const active = c.challenge_members.filter((member) => !member.left_at);
      const me = active.find((m) => m.user_id === id);
      let progress: Challenge['progress'] = null;
      if (me && c.type === 'commit') {
        const [p] = await rpc<Array<{ total: number; need: number; done: number; days_left: number; possible: boolean; passed: boolean; penalised: boolean }>>('challenge_commit_progress', { p_id: c.id, p_user: id });
        if (p) progress = { total: p.total, need: p.need, done: p.done, daysLeft: p.days_left, possible: p.possible, passed: p.passed, penalised: p.penalised };
      }
      const ranking = me || c.team_target ? await rpc<Array<{ user_id: string; rank: number; value: number | null }>>('challenge_ranking', { p_id: c.id }) : [];
      return { id: c.id, name: c.name, type: c.type, startDay: c.start_day, endDay: c.end_day, joined: Boolean(me), teamTarget: c.team_target === null ? null : Number(c.team_target), teamTotal: ranking.reduce((sum, row) => sum + Number(row.value ?? 0), 0), penalty: c.penalty, progress,
        myRank: ranking.find((r) => r.user_id === id)?.rank ?? null, participants: active.length,
        target: c.target === null ? null : Number(c.target), minRate: c.min_rate === null ? null : Number(c.min_rate), checkedToday: mine.some((e) => e.challenge_id === c.id),
        lessonId: c.lesson_id, exerciseId: c.exercise_id, cancelledOn: c.cancelled_on, version: Number(c.version), description: c.description, reward: c.reward, myBeforePhoto: me?.before?.path ?? null, myAfterPhoto: me?.after?.path ?? null,
        myCheckins: me && c.type === 'consistency' ? Number(ranking.find((r) => r.user_id === id)?.value ?? 0) : null };
    }));
  },
  async challengeRanking(id) {
    const rows = await rpc<Array<{ user_id: string; value: number | null; pct: number | null; rank: number }>>('challenge_ranking', { p_id: id });
    return rows.map((r) => ({ userId: r.user_id, value: r.value === null ? null : Number(r.value),
      percent: r.pct === null ? null : Number(r.pct), rank: r.rank }));
  },
  async challengeDays(id) { return rpc<CheckinDay[]>('challenge_days', { p_id: id }); },
  async createChallenge(c) {
    return rpc<string>('create_challenge', { p: {
      name: c.name, type: c.type, start_day: c.startDay, end_day: c.endDay, min_rate: c.minRate,
      penalty: c.penalty || null, target: c.target, team_target: c.teamTarget ?? null, exercise_id: c.exerciseId, lesson_id: c.lessonId, description: c.description || null, reward: c.reward || null,
    } });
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
    const id = await uid();
    const m = check(await db().from('memberships').select('group_id').eq('user_id', id).single()) as { group_id: string };
    const blob = await resizePhoto(file);
    const path = `${m.group_id}/${id}/${crypto.randomUUID()}.jpg`;
    const bucket = db().storage.from(bucketFor(kind));
    const up = await bucket.upload(path, blob, { contentType: 'image/jpeg', upsert: false });
    if (up.error) throw new Error(up.error.message);
    try {
      return await rpc<string>('add_photo', { p_kind: kind, p_path: path, p_caption: caption, p_session: sessionId });
    } catch (e) {
      await bucket.remove([path]); // no orphan files
      throw e;
    }
  },
  async photoUrl(kind, path) {
    const r = await db().storage.from(bucketFor(kind)).createSignedUrl(path, 3600);
    if (r.error) throw new Error(r.error.message);
    return r.data.signedUrl;
  },
  async downloadPhoto(kind, path) {
    const r = await db().storage.from(bucketFor(kind)).download(path, { cacheNonce: String(Date.now()) });
    if (r.error) {
      const e = r.error as { status?: number; statusCode?: string; message: string };
      if (e.status === 404 || e.statusCode === '404') throw new Error('photo not found');
      throw new Error(e.message);
    }
    return r.data;
  },
  async album(): Promise<Photo[]> {
    const rows = check(await db().from('photos').select('id, kind, path, caption, created_at, session_id, profiles(display_name)')
      .in('kind', ['album', 'session']).order('created_at', { ascending: false }).limit(60));
    type Row = { id: string; kind: Photo['kind']; path: string; caption: string | null; created_at: string; session_id: string | null; profiles: { display_name: string } | null };
    return (rows as unknown as Row[]).map((p) => ({ id: p.id, kind: p.kind, path: p.path, caption: p.caption, ownerName: p.profiles?.display_name ?? '',
      createdAt: p.created_at, sessionId: p.session_id }));
  },
  async groupCover(): Promise<Photo | null> {
    const row = check(await db().from('photos').select('id, kind, path, caption, created_at, session_id, profiles(display_name)')
      .eq('kind', 'cover').order('created_at', { ascending: false }).limit(1).maybeSingle());
    if (!row) return null;
    const p = row as unknown as { id: string; kind: Photo['kind']; path: string; caption: string | null; created_at: string; session_id: string | null; profiles: { display_name: string } | null };
    return { id: p.id, kind: p.kind, path: p.path, caption: p.caption, ownerName: p.profiles?.display_name ?? '',
      createdAt: p.created_at, sessionId: p.session_id };
  },

  async subscribePush(endpoint, p256dh, auth) { await rpc('subscribe_push', { p_endpoint: endpoint, p_p256dh: p256dh, p_auth: auth }); },
  async unsubscribePush(endpoint) { await rpc('unsubscribe_push', { p_endpoint: endpoint }); },
  async subscribeApns(token, environment) { await rpc('subscribe_apns', { p_token: token, p_environment: environment }); },

  async avatar(userId) {
    const row = check(await db().from('photos').select('path').eq('owner', userId).eq('kind', 'avatar')
      .order('created_at', { ascending: false }).limit(1).maybeSingle());
    return row?.path ?? null;
  },
  async profileData() {
    const id = await uid();
    const [tests, body, skills] = await Promise.all([
      db().from('fitness_tests').select('test, value, day:measured_on').eq('user_id', id).order('measured_on').order('id'),
      db().from('body_metrics').select('metric, value, day:measured_on').eq('user_id', id).order('measured_on').order('id'),
      db().from('skill_progress').select('skill, stage, best, achieved_on').eq('user_id', id),
    ]);
    return {
      tests: (check(tests) as ProfileData['tests']).map((row) => ({ ...row, value: Number(row.value) })),
      body: (check(body) as ProfileData['body']).map((row) => ({ ...row, value: Number(row.value) })),
      skills: check(skills) as ProfileData['skills'],
    };
  },
  async recordTest(test, value) { await rpc('record_test', { p_test: test, p_value: value }); },
  async recordBodyMetric(metric, value) { await rpc('record_body_metric', { p_metric: metric, p_value: value }); },
  async advanceSkill(skill) { await rpc('record_skill_stage', { p_skill: skill, p_best: null }); },
  async setPrivacy(privacy) { check(await db().from('profiles').update({ privacy }).eq('id', await uid())); },
  async testSummary(userId): Promise<TestRow[]> {
    return rpc<TestRow[]>('test_summary', { p_user: userId });
  },
  async strengths(userId): Promise<StrengthRow[]> {
    return rpc<StrengthRow[]>('strengths', { p_user: userId });
  },
  async setMyTrainingDays(days) { await rpc('set_my_training_days', { p_days: days }); },

  async assignmentOverview(from, to) {
    const rows = await rpc<Array<{ day: string; id: string; target_level: Level | null; target_user: string | null; note: string | null; items: unknown }>>(
      'assignment_overview', { p_from: from, p_to: to });
    return rows.map((a) => ({ day: a.day, id: a.id, targetLevel: a.target_level, targetUser: a.target_user, note: a.note, items: toItems(a.items) }));
  },
  async deleteAssignment(id) { await rpc('delete_assignment', { p_id: id }); },
  async planOverview(): Promise<PlanCell[]> { return rpc<PlanCell[]>('plan_overview', {}); },
  async lessons(): Promise<Lesson[]> {
    const rows = check(await db().from('lessons')
      .select('id, name, note, lesson_items(position, section, exercise_id, combo_id, sets, reps, exercises(name, unit), combos(code, parts))').order('name'));
    type Row = { id: string; name: string; note: string | null; lesson_items: Array<{ position: number; section: Item['section']; exercise_id: string | null; combo_id: string | null; sets: number; reps: number;
      exercises: { name: string; unit: 'rep' | 's' } | null; combos: { code: string; parts: Item['parts'] } | null }> };
    return (rows as unknown as Row[]).map((l) => ({
      id: l.id, name: l.name, note: l.note,
      items: [...l.lesson_items].sort((a, b) => a.position - b.position).map((i) => ({
        position: i.position, section: i.section, exercise: i.exercise_id, combo: i.combo_id, sets: i.sets, reps: i.reps,
        name: i.exercises?.name ?? i.combos?.code ?? '', unit: i.combo_id ? 'round' : (i.exercises?.unit ?? 'rep'), parts: i.combos?.parts ?? null,
      })),
    }));
  },
  async assignWorkout(target, days, items, note) {
    return rpc<number>('assign_workout', { p_level: target.level, p_user: target.user, p_days: days, p_items: items, p_note: note });
  },

  async exercises() {
    return check(await db().from('exercises').select('id, name, unit').order('name')) as Exercise[];
  },
  async saveLesson(id, name, note, items) {
    return rpc<string>('save_lesson', { p_id: id, p_name: name, p_note: note, p_items: items });
  },
  async duplicateLesson(id) { return rpc<string>('duplicate_lesson', { p_id: id }); },
  async deleteLesson(id) { await rpc('delete_lesson', { p_id: id }); },
  async combos() {
    return check(await db().from('combos').select('id, code, parts').order('code')) as Combo[];
  },
  async saveCombo(id, code, parts) { return rpc<string>('save_combo', { p_id: id, p_code: code, p_parts: parts }); },
  async deleteCombo(id) { await rpc('delete_combo', { p_id: id }); },

  async memberSchedules() { return rpc<MemberSchedule[]>('member_schedule_overview'); },
  async memberDetail(userId) {
    const today = vnToday();
    const [att, tests, body, skips, planDays, plan] = await Promise.all([
      rpc<Array<{ done: number; planned: number }>>('attendance', { p_user: userId, p_days: 28 }),
      rpc<TestRow[]>('test_summary', { p_user: userId }),
      rpc<Array<{ metric: BodyRow['metric']; first_value: number | null; last_value: number | null; pct_change: number | null }>>('body_summary', { p_user: userId }),
      rpc<Array<{ day: string; exercise_name: string; reason: string }>>('member_skips', { p_user: userId, p_days: 28 }),
      rpc<number[]>('plan_days', { p_user: userId, p_day: today }),
      db().from('member_plans').select('to_default').eq('user_id', userId).lte('effective_from', today)
        .order('effective_from', { ascending: false }).order('created_at', { ascending: false }).limit(1).maybeSingle().then(check),
    ]);
    const num = (v: number | string | null) => (v === null ? null : Number(v));
    return {
      attendance: att[0] ?? { done: 0, planned: 0 },
      tests,
      body: body.map((b) => ({ metric: b.metric, firstValue: num(b.first_value), lastValue: num(b.last_value), pctChange: num(b.pct_change) })),
      skips: skips.map((r) => ({ day: r.day, exerciseName: r.exercise_name, reason: r.reason })),
      planDays,
      ownPlan: Boolean(plan && !(plan as { to_default: boolean }).to_default),
    };
  },
  async setLevel(userId, level) { await rpc('set_level', { p_user: userId, p_level: level }); },
  async setViceLead(userId, on) { await rpc('set_vice_lead', { p_user: userId, p_on: on }); },
  async leaderSetTrainingDays(userId, days) { await rpc('leader_set_training_days', { p_user: userId, p_days: days }); },
  async levelPlans() {
    const rows = check(await db().from('level_plans').select('level, weekdays')) as Array<{ level: Level; weekdays: number[] }>;
    const out: Record<Level, number[]> = { base: [], mid: [], adv: [] };
    for (const r of rows) out[r.level] = [...r.weekdays].sort();
    return out;
  },
  async setLevelPlan(level, days) { await rpc('set_level_plan', { p_level: level, p_days: days }); },

  async schedule() {
    const r = check(await db().from('group_schedule').select('weekdays, start_time').maybeSingle()) as { weekdays: number[]; start_time: string } | null;
    return r ? { weekdays: [...r.weekdays].sort(), time: hhmm(r.start_time) } : { weekdays: [2, 4], time: '18:00' };
  },
  async setSchedule(weekdays, time) { await rpc('set_schedule', { p_weekdays: weekdays, p_start: time }); },
  async addSession(s) {
    return rpc<string>('add_session', { p_day: s.day, p_start: s.time, p_title: s.title, p_plan: s.plan || null, p_place: s.place || null });
  },
};
