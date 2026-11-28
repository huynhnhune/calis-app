import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { vnToday } from '@calis/domain';
import type {
  Api, Assignment, Challenge, DayEntry, FeedEvent, Item, Lesson, Me, PlanCell, RosterRow, Session, StrengthRow, TestRow,
} from './types';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
export const configured = Boolean(url && anonKey);

const sb: SupabaseClient | null = configured ? createClient(url!, anonKey!) : null;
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
const hhmm = (t: string) => t.slice(0, 5);
const toItems = (raw: unknown): Item[] => (raw as Item[] | null) ?? [];

export const supabaseApi: Api = {
  today: () => vnToday(),

  async signIn(email) {
    check(await db().auth.signInWithOtp({ email, options: { shouldCreateUser: true } }));
  },
  async verifyCode(email, code) {
    check(await db().auth.verifyOtp({ email, token: code, type: 'email' }));
  },
  async signOut() {
    await db().auth.signOut();
  },

  async me(): Promise<Me | null> {
    const id = await uid();
    const m = check(await db().from('memberships')
      .select('role, level, group_id, profiles!inner(display_name, privacy)').eq('user_id', id).maybeSingle());
    if (!m) return null;
    const today = vnToday();
    const planDays = await rpc<number[]>('plan_days', { p_user: id, p_day: today });
    const pending = check(await db().from('member_plans').select('weekdays, to_default, effective_from')
      .eq('user_id', id).gt('effective_from', today).order('effective_from', { ascending: false }).limit(1).maybeSingle());
    const p = (m as unknown as { profiles: { display_name: string; privacy: Me['privacy'] } }).profiles;
    return {
      id, name: p.display_name, privacy: p.privacy, role: m.role, level: m.level, groupId: m.group_id, planDays,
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
      .select('id, day, start_time, title, plan, place, kind, cancelled_reason, rsvps(user_id, going, profiles(display_name)), checkins(user_id)')
      .gte('day', from).lte('day', to).order('day').order('start_time'));
    type Row = { id: string; day: string; start_time: string; title: string; plan: string | null; place: string | null; kind: Session['kind']; cancelled_reason: string | null;
      rsvps: Array<{ user_id: string; going: boolean; profiles: { display_name: string } | null }>; checkins: Array<{ user_id: string }> };
    return (rows as unknown as Row[]).map((s) => ({
      id: s.id, day: s.day, startTime: hhmm(s.start_time), title: s.title, plan: s.plan, place: s.place, kind: s.kind,
      cancelledReason: s.cancelled_reason,
      going: s.rsvps.filter((r) => r.going).map((r) => ({ userId: r.user_id, name: r.profiles?.display_name ?? '' })),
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
      .select('id, actor, kind, payload, created_at, profiles(display_name), reactions(user_id, emoji), comments(body, created_at, profiles(display_name))')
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
  async poke(userId) { await rpc('poke', { p_user: userId }); },

  async challenges(): Promise<Challenge[]> {
    const id = await uid();
    const rows = check(await db().from('challenges').select('id, name, type, start_day, end_day, penalty, challenge_members(user_id)').order('start_day', { ascending: false }));
    type Row = { id: string; name: string; type: Challenge['type']; start_day: string; end_day: string; penalty: string | null; challenge_members: Array<{ user_id: string }> };
    return Promise.all((rows as unknown as Row[]).map(async (c) => {
      const joined = c.challenge_members.some((m) => m.user_id === id);
      let progress: Challenge['progress'] = null;
      if (joined && c.type === 'commit') {
        const [p] = await rpc<Array<{ total: number; need: number; done: number; days_left: number; possible: boolean; passed: boolean; penalised: boolean }>>('commit_progress', { p_id: c.id, p_user: id });
        if (p) progress = { total: p.total, need: p.need, done: p.done, daysLeft: p.days_left, possible: p.possible, passed: p.passed, penalised: p.penalised };
      }
      const ranking = joined ? await rpc<Array<{ user_id: string; rank: number }>>('challenge_ranking', { p_id: c.id }) : [];
      return { id: c.id, name: c.name, type: c.type, startDay: c.start_day, endDay: c.end_day, joined, penalty: c.penalty, progress,
        myRank: ranking.find((r) => r.user_id === id)?.rank ?? null, participants: c.challenge_members.length };
    }));
  },

  async testSummary(userId): Promise<TestRow[]> {
    return rpc<TestRow[]>('test_summary', { p_user: userId });
  },
  async strengths(userId): Promise<StrengthRow[]> {
    return rpc<StrengthRow[]>('strengths', { p_user: userId });
  },
  async setMyTrainingDays(days) { await rpc('set_my_training_days', { p_days: days }); },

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
};
