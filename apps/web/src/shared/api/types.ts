// Shapes the UI works with. The real implementation (./supabaseApi.ts) maps database rows to these.

export type Level = 'base' | 'mid' | 'adv';
export type Mode = 'park' | 'self' | 'rest';
export type Section = 'warm' | 'skill' | 'main' | 'acc' | 'cool';
export type Emoji = 'fire' | 'muscle' | 'clap' | 'wow';
export type PhotoKind = 'album' | 'session' | 'avatar' | 'cover' | 'challenge_before' | 'challenge_after';
export type ChallengeType = 'total' | 'progress' | 'consistency' | 'commit';
export type TestName = 'pushup' | 'pullup' | 'dips' | 'plank' | 'hang';

export type Role = 'leader' | 'vice_lead' | 'member';

export interface Me {
  id: string;
  name: string;
  role: Role;
  level: Level;
  groupId: string;
  /** Weekdays (0 = Sunday) the member trains today. */
  planDays: number[];
  /** A self-chosen plan waiting to take effect (tomorrow), if any. */
  pendingPlan: { days: number[] | null; from: string } | null;
  privacy: 'private' | 'pct' | 'public';
  streakGoal?: number | null;
}

export interface Item {
  position: number;
  section: Section;
  exercise: string | null;
  combo: string | null;
  sets: number;
  reps: number;
  name: string;
  unit: 'rep' | 's' | 'round';
  parts: Array<{ exercise: string; reps: number }> | null;
}

export interface ItemInput {
  section: Section;
  exercise: string | null;
  combo: string | null;
  sets: number;
  reps: number;
}

export interface Assignment {
  id: string;
  targetLevel: Level | null;
  targetUser: string | null;
  note: string | null;
  items: Item[];
}

export interface Progress { done: boolean; skip: string | null }

export interface DayEntry {
  day: string;
  mode: Mode | null;
  progress: Progress[];
  completedAt: string | null;
}

export interface MemberSchedule {
  user_id: string;
  name: string;
  level: Level;
  days: number[];
  role: Role;
  own_plan: boolean;
  self_managed: boolean;
  pending_from: string | null;
}

export interface RosterRow {
  userId: string;
  name: string;
  level: Level;
  status: 'park' | 'self' | 'rest' | 'none';
  done: boolean;
}

export interface Session {
  id: string;
  day: string;
  startTime: string; // HH:MM
  title: string;
  plan: string | null;
  place: string | null; // null = home park, not displayed
  kind: 'fixed' | 'extra';
  cancelledReason: string | null;
  going: Array<{ userId: string; name: string }>;
  checkedInMembers?: Array<{ userId: string; name: string }>;
  declinedCount?: number;
  myAnswer: boolean | null;
  checkedIn: boolean;
}

export interface FeedEvent {
  id: string;
  actorId: string | null;
  actorName: string;
  kind: string;
  payload: Record<string, unknown>;
  createdAt: string;
  reactions: Partial<Record<Emoji, string[]>>;
  comments: Array<{ name: string; body: string }>;
}

export interface CommitProgress {
  total: number;
  need: number;
  done: number;
  daysLeft: number;
  possible: boolean;
  passed: boolean;
  penalised: boolean;
}

export interface Challenge {
  id: string;
  name: string;
  type: ChallengeType;
  startDay: string;
  endDay: string;
  joined: boolean;
  penalty: string | null;
  progress: CommitProgress | null;
  myRank: number | null;
  participants: number;
  target: number | null;
  teamTarget?: number | null;
  teamTotal?: number | null;
  /** Commit challenges: the share of days needed, e.g. 0.75. */
  minRate: number | null;
  /** The signed-in member already logged today. */
  checkedToday: boolean;
  /** Storage paths of the member's own commit-challenge photos. */
  myBeforePhoto: string | null;
  myAfterPhoto: string | null;
  lessonId?: string | null;
  description?: string | null;
  reward?: string | null;
  /** Consistency challenges the member has joined: their check-in day count (challenge_ranking value); otherwise null. */
  myCheckins?: number | null;
  exerciseId?: string | null;
  /** The Vietnam day it was cancelled; null or absent: not cancelled. */
  cancelledOn?: string | null;
  /** Bumped by every saved edit; the edit form sends the one it opened with. */
  version?: number;
}

export interface ChallengePatch {
  name?: string; type?: ChallengeType; startDay?: string; endDay?: string; minRate?: number | null; penalty?: string | null;
  target?: number | null; teamTarget?: number | null; exerciseId?: string | null; lessonId?: string | null;
  description?: string | null; reward?: string | null;
}

export interface ChallengeRank { userId: string; value: number | null; percent: number | null; rank: number }

export type CheckinDayState = 'done' | 'missed' | 'today_open' | 'today_done' | 'upcoming';
export interface CheckinDay { n: number; day: string; state: CheckinDayState }

export interface NewChallenge {
  name: string;
  type: ChallengeType;
  startDay: string;
  endDay: string;
  minRate: number | null;
  penalty: string;
  target: number | null;
  teamTarget?: number | null;
  teamTotal?: number | null;
  exerciseId: string | null;
  lessonId?: string | null;
  description?: string;
  reward?: string;
}

export interface Photo { id: string; ownerId?: string; kind: PhotoKind; path: string; caption: string | null; ownerName: string; createdAt: string; sessionId: string | null }

export interface ProfileData {
  tests: Array<{ test: TestName; value: number; day: string }>;
  body: Array<{ metric: BodyMetric; value: number; day: string }>;
  skills: Array<{ skill: 'front_lever' | 'planche' | 'handstand' | 'muscle_up'; stage: number; best: string | null; achieved_on: string | null }>;
}

export interface TestRow { test: TestName; best: number; latest: number; first: number; measurements: number }
export interface StrengthRow { area: 'pull' | 'push' | 'core'; score: number }
export interface PlanCell { day: string; level: Level; state: 'assigned' | 'missing' | 'rest' }
export interface Lesson { id: string; name: string; note: string | null; items: Item[] }
export interface Exercise { id: string; name: string; unit: 'rep' | 's' }
export interface ComboPart { exercise: string; reps: number }
export interface Combo { id: string; code: string; parts: ComboPart[] }
export type BodyMetric = 'weight' | 'waist' | 'chest' | 'arm' | 'rhr';
/** Values are null when the member shares percent change only. */
export interface BodyRow { metric: BodyMetric; firstValue: number | null; lastValue: number | null; pctChange: number | null }
export interface SkipRow { day: string; exerciseName: string; reason: string }
export interface MemberDetail {
  attendance: { done: number; planned: number };
  tests: TestRow[];
  body: BodyRow[];
  skips: SkipRow[];
  /** Weekdays the member trains today, and whether they come from a personal plan rather than the level default. */
  planDays: number[];
  ownPlan: boolean;
}
export interface NewSession { day: string; time: string; title: string; plan: string; place: string }

export interface PokeNotice { fromUserId: string; name: string; day: string }
export interface WorkoutSnapshot { items: Item[]; progress: Progress[] }
export type TrainingHistoryDay = Pick<DayEntry, 'day' | 'mode' | 'completedAt'>;
export interface SessionResult { userId: string; name: string; completedAt: string | null; snapshot: WorkoutSnapshot | null }
export interface DaySkip { userId: string; name: string; exerciseName: string; reason: string }
export interface ChallengeParticipantPhoto { userId: string; name: string; before: string | null; after: string | null }
export interface InviteInfo { code: string; expiresAt: string }

export interface Api {
  incomingPokes(day: string): Promise<PokeNotice[]>;
  dayLog(userId: string, day: string): Promise<WorkoutSnapshot | null>;
  myTrainingHistory(from: string, to: string): Promise<TrainingHistoryDay[]>;
  undoSkip(index: number): Promise<void>;
  completeExtraDay(): Promise<void>;
  sessionResults(sessionId: string): Promise<SessionResult[]>;
  daySkips(day: string): Promise<DaySkip[]>;
  leaveChallenge(id: string): Promise<void>;
  challengeParticipantPhotos(id: string): Promise<ChallengeParticipantPhoto[]>;
  resetMyTrainingDays(): Promise<void>;
  setStreakGoal(days: number): Promise<void>;
  activeInvite(): Promise<InviteInfo | null>;
  deleteGroupPhoto(id: string): Promise<void>;
  today(): string;
  /** Sends the browser to Google; resolves only if the redirect could not start (then it rejects). */
  signInWithGoogle(): Promise<void>;
  /** True once after a Google sign-in that was cancelled or failed; clears what it read. */
  lastSignInFailed(): Promise<boolean>;
  /** Ends this device's session; rejects when the server could not be reached. */
  signOut(): Promise<void>;
  /** The signed-in member, or null when signed in but not yet in a group. */
  me(): Promise<Me | null>;
  joinGroup(code: string, name: string): Promise<void>;
  /** Leader: a new seven-day code; older codes stop working. */
  createInvite(): Promise<string>;

  roster(day: string): Promise<RosterRow[]>;
  dayEntry(day: string): Promise<DayEntry | null>;
  myAssignment(day: string): Promise<Assignment | null>;
  confirmDay(day: string, mode: Mode | null): Promise<void>;
  tick(index: number, done: boolean): Promise<void>;
  skip(index: number, reason: string): Promise<void>;
  completeDay(): Promise<void>;
  streak(userId: string): Promise<number | null>;
  weekCount(userId: string): Promise<{ done: number; planned: number }>;

  sessions(from: string, to: string): Promise<Session[]>;
  answerSession(id: string, going: boolean): Promise<void>;
  checkIn(id: string): Promise<void>;
  cancelSession(id: string, reason: string): Promise<void>;
  restoreSession(id: string): Promise<void>;

  feed(): Promise<FeedEvent[]>;
  toggleReaction(eventId: string, emoji: Emoji): Promise<void>;
  addComment(eventId: string, body: string): Promise<void>;
  poke(userId: string): Promise<void>;
  challenges(): Promise<Challenge[]>;
  challengeRanking(id: string): Promise<ChallengeRank[]>;
  /** The member's own day states for a joined commit or consistency challenge (challenge_days). */
  challengeDays(id: string): Promise<CheckinDay[]>;
  /** Leader only. */
  createChallenge(c: NewChallenge): Promise<string>;
  /** Sends only the changed fields; returns the new version. */
  updateChallenge(id: string, version: number, patch: ChallengePatch): Promise<number>;
  deleteChallenge(id: string): Promise<void>;
  cancelChallenge(id: string): Promise<void>;
  /** A commit challenge needs the id of a before photo from uploadPhoto. */
  joinChallenge(id: string, beforePhoto: string | null): Promise<void>;
  /** Check-in (commit, consistency) or today's value (total, progress). */
  logChallenge(id: string, value: number): Promise<void>;
  setAfterPhoto(id: string, photo: string): Promise<void>;

  /** Resizes, uploads to private Storage and records the photo; returns its id. */
  uploadPhoto(kind: PhotoKind, file: Blob, caption: string, sessionId: string | null): Promise<string>;
  /** A link that expires after one hour. */
  photoUrl(kind: PhotoKind, path: string): Promise<string>;
  /** The stored JPEG itself, fetched now (never from the cached signed link). Rejects with Error('photo not found') when the file is gone or not readable; any other rejection means the network or the server failed. */
  downloadPhoto(kind: PhotoKind, path: string): Promise<Blob>;
  /** Group photos newest first, without challenge photos. */
  album(): Promise<Photo[]>;
  groupCover(): Promise<Photo | null>;

  /** Saves this device's Web Push subscription for the signed-in member. */
  subscribePush(endpoint: string, p256dh: string, auth: string): Promise<void>;
  unsubscribePush(endpoint: string): Promise<void>;
  /** Saves this iPhone's APNs device token for the signed-in member (iOS app). */
  subscribeApns(token: string, environment: 'sandbox' | 'production'): Promise<void>;

  avatar(userId: string): Promise<string | null>;
  profileData(): Promise<ProfileData>;
  recordTest(test: TestName, value: number): Promise<void>;
  recordBodyMetric(metric: BodyMetric, value: number): Promise<void>;
  advanceSkill(skill: ProfileData['skills'][number]['skill']): Promise<void>;
  setPrivacy(privacy: Me['privacy']): Promise<void>;
  testSummary(userId: string): Promise<TestRow[]>;
  strengths(userId: string): Promise<StrengthRow[]>;
  setMyTrainingDays(days: number[]): Promise<void>;

  assignmentOverview(from: string, to: string): Promise<Array<Assignment & { day: string }>>;
  deleteAssignment(id: string): Promise<void>;
  planOverview(): Promise<PlanCell[]>;
  lessons(): Promise<Lesson[]>;
  assignWorkout(target: { level: Level | null; user: string | null }, days: string[], items: ItemInput[], note: string): Promise<number>;

  // Leader: library
  exercises(): Promise<Exercise[]>;
  /** Creates when id is null; returns the lesson id. */
  saveLesson(id: string | null, name: string, note: string, items: ItemInput[]): Promise<string>;
  duplicateLesson(id: string): Promise<string>;
  deleteLesson(id: string): Promise<void>;
  combos(): Promise<Combo[]>;
  saveCombo(id: string | null, code: string, parts: ComboPart[]): Promise<string>;
  deleteCombo(id: string): Promise<void>;

  // Leader: members
  memberSchedules(): Promise<MemberSchedule[]>;
  memberDetail(userId: string): Promise<MemberDetail>;
  setLevel(userId: string, level: Level): Promise<void>;
  /** Leader only: makes a member vice lead, or takes the role back. */
  setViceLead(userId: string, on: boolean): Promise<void>;
  /** Effective today; null returns the member to the level default. */
  leaderSetTrainingDays(userId: string, days: number[] | null): Promise<void>;
  levelPlans(): Promise<Record<Level, number[]>>;
  setLevelPlan(level: Level, days: number[]): Promise<void>;

  // Leader: park schedule
  schedule(): Promise<{ weekdays: number[]; time: string }>;
  setSchedule(weekdays: number[], time: string): Promise<void>;
  addSession(s: NewSession): Promise<string>;
}
