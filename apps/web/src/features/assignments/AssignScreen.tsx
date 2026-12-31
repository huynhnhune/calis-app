import { Select } from '../../shared/ui/Select';
import { Input, Textarea } from '@chakra-ui/react';
import { ViewTabs } from '../../shared/ui/ViewTabs';
import { DayGrid } from '../../shared/ui/DayGrid';
import { ActionButton } from '../../shared/ui/ActionButton';
import { Panel } from '../../shared/ui/Panel';
import { ConfirmDialog } from '../../shared/ui/ConfirmDialog';
import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { addDays, dayLabel, dose, rowProblem, type Unit, unitWords, WEEKDAY_SHORT, weekday } from '@calis/domain';
import { Fragment, useEffect, useLayoutEffect, useState } from 'react';
import { api } from '../../shared/api';
import { forgetWork, keepWork, keptWork, type UnsavedWorkout } from '../../shared/keptWork';
import { leads } from '../../shared/roles';
import type { Assignment, ItemInput, Lesson, Level } from '../../shared/api/types';
import { errorText, LEVEL_NAME } from '../../shared/labels';
import { LibraryPanel } from './LibraryPanel';
import { MembersPanel } from './MembersPanel';
import { useMe } from '../../shared/useMe';
import { useOnceMutation } from '../../shared/useOnceMutation';

const LEVELS = LEVEL_NAME;

type Tab = 'assign' | 'library' | 'members';
const TABS: Array<[Tab, string]> = [['assign', 'Giao bài'], ['library', 'Thư viện'], ['members', 'Thành viên']];

/** Where the editor's back control goes: the day on Giao bài, the library, or the member it was opened from. */
export type ReturnTo = { kind: 'assign' } | { kind: 'library' } | { kind: 'member'; member: string };

/** Leader workspace: assigning, the lesson library and members. */
export function AssignScreen() {
  const me = useMe();
  const qc = useQueryClient();
  const [tab, setTab] = useState<Tab>('assign');
  const [showLessons, setShowLessons] = useState(false);
  const [profile, setProfile] = useState<string | null>(null);
  const [preset, setPreset] = useState<{ lesson?: Lesson; member?: string }>({});
  const [editorOpen, setEditorOpen] = useState(false);
  // One visit to this screen; a day in its link (#assign/<day>, from Lịch) is the day shown first.
  const [visit] = useState<Visit>(() => ({ day: location.hash.split('/')[1] }));
  const openAssign = (value: typeof preset) => {
    setShowLessons(false);
    setProfile(null);
    setPreset(value);
    setTab('assign');
  };
  const goBack = (to: ReturnTo) => {
    setEditorOpen(false);
    setPreset({});
    if (to.kind === 'library') { setShowLessons(true); setTab('library'); }
    else if (to.kind === 'member') { setProfile(to.member); setTab('members'); }
  };
  useEffect(() => {
    if (me.data && !leads(me.data.role)) forgetWork(qc);
  }, [me.data, qc]);
  if (!me.data) return null;
  if (!leads(me.data.role)) return <div className="screen"><p className="muted">Chỉ trưởng nhóm và vice lead giao bài.</p></div>;
  return (
    <div className="screen">
      {!showLessons && profile === null && !editorOpen && <>
      <a className="btn ghost back" href="#today">← Lịch</a>
      <h2>Giao bài</h2>
      </>}
      <ViewTabs label="Mục quản lý" value={tab} options={TABS} hideList={showLessons || profile !== null || editorOpen}
        onChange={(next) => { setPreset({}); setTab(next); }}>
        {tab === 'assign' && <AssignPanel preset={preset} userId={me.data.id} visit={visit} onEditorChange={setEditorOpen} onBack={goBack} />}
        {tab === 'library' && <LibraryPanel userId={me.data.id} showLessons={showLessons} onLessons={(open) => {
          setShowLessons(open); document.body.scrollIntoView?.();
        }} onAssign={(lesson) => openAssign({ lesson })} />}
        {tab === 'members' && <MembersPanel initialProfile={profile} onProfileChange={setProfile} onAssign={(member) => openAssign({ member })} />}
      </ViewTabs>
    </div>
  );
}

const LEVEL_ORDER = Object.keys(LEVELS) as Level[];
const STATE_LABEL = { assigned: 'đã giao bài', missing: 'chưa giao bài', rest: 'nghỉ' };
const itemInput = ({ section, exercise, combo, sets, reps }: ItemInput): ItemInput => ({ section, exercise, combo, sets, reps });
const assignmentTarget = (a: Assignment) => a.targetLevel ? `level:${a.targetLevel}` : `member:${a.targetUser}`;

type Dated = Assignment & { day: string };
type Row = ItemInput & { key: number };
/** What the editor holds: who, which days, the rows, and where the rows came from (shown so the leader knows).
 *  `base` is the rows and note the workout opened with, or was last copied to; a hand edit is any change from it. */
type Draft = { target: string; dates: string[]; rows: Row[]; note: string; editing: Dated | null; source: string | null; base: string };
/** A change of workout or a copy that waits for the leader to agree, since it would drop unsaved work. */
type Pending = { kind: 'open'; next: Draft } | { kind: 'close' } | { kind: 'copy'; rows: Row[]; note: string; source: string };

const blankRow = (section: ItemInput['section'] = 'main'): Row => ({ section, exercise: null, combo: null, sets: 3, reps: 10, key: rowKey++ });
const work = (rows: ItemInput[], note: string) => JSON.stringify([rows.map(itemInput), note.trim()]);
const snapshot = (d: Draft) => JSON.stringify([d.target, [...d.dates].sort(), d.rows.map(itemInput), d.note.trim()]);

type Visit = { day?: string };
/** What the leader leaves on Giao bài: the day looked at and the workout being written, with its unsaved state. */
type Kept = { userId: string; visit: Visit; day: string; draft: Draft | null; pristine: string; moreDays: boolean; lessonName: string | null; returnTo: ReturnTo };
// Shared by every visit, so rows kept from an earlier one never share a key with new rows.
let rowKey = 0;

/**
 * One flow: the 7-day grid picks a level and day, the day card lists what is assigned, and the editor opens only
 * when the leader starts a workout (a grid cell, "Sửa", "+ Giao bài", a lesson or a member). The editor is a screen
 * of its own in place of the plan: assigning, saving or deleting goes back to the day, and its back control returns
 * to where it was opened from. A new workout starts from the target's last one, one day by default; more days are
 * one tap away. Both the day and an unsaved workout stay when the leader goes to another tab or screen and comes back.
 */
function AssignPanel({ preset, userId, visit, onEditorChange, onBack }: {
  preset: { lesson?: Lesson; member?: string }; userId: string; visit: Visit;
  onEditorChange: (open: boolean) => void; onBack: (to: ReturnTo) => void;
}) {
  const today = api.today();
  const next14 = Array.from({ length: 14 }, (_, i) => addDays(today, i));
  const next7 = next14.slice(0, 7);
  const qc = useQueryClient();
  // What this leader left here before, without the days that have passed since.
  const [left] = useState(() => {
    const before = keptWork(qc)?.state as Kept | undefined;
    if (before?.userId !== userId) return undefined;
    if (before.draft) rowKey = Math.max(rowKey, ...before.draft.rows.map((r) => r.key + 1));
    if (!before.draft) return before;
    const draft = { ...before.draft, dates: before.draft.dates.filter((d) => d >= today) };
    return { ...before, draft, pristine: snapshot(before.draft) === before.pristine ? snapshot(draft) : before.pristine };
  });
  const plan = useQuery({ queryKey: ['plan'], queryFn: () => api.planOverview() });
  const lessons = useQuery({ queryKey: ['lessons'], queryFn: () => api.lessons() });
  const exercises = useQuery({ queryKey: ['exercises'], queryFn: () => api.exercises() });
  const combos = useQuery({ queryKey: ['combos'], queryFn: () => api.combos() });
  const from = addDays(today, -14);
  const to = next14[13]!;
  const assignments = useQuery({ queryKey: ['assignment-overview', from, to], queryFn: () => api.assignmentOverview(from, to) });
  const rosters = useQueries({ queries: next14.map((day) => ({ queryKey: ['roster', day], queryFn: () => api.roster(day) })) });
  // A day in a new link wins; coming back from Thư viện or Thành viên keeps the day the leader picked.
  const [initialDay] = useState(() => [left?.visit === visit ? undefined : visit.day, left?.day]
    .find((d): d is string => d !== undefined && next14.includes(d)) ?? today);
  const [day, setDay] = useState(initialDay);
  const [draft, setDraft] = useState<Draft | null>(left?.draft ?? null);
  const [pristine, setPristine] = useState(left?.pristine ?? '');
  const [pending, setPending] = useState<Pending | null>(null);
  const [moreDays, setMoreDays] = useState(left?.moreDays ?? false);
  const [lessonName, setLessonName] = useState<string | null>(left?.lessonName ?? null);
  // Which screen the editor's back control returns to: where its workout was opened from.
  const [returnTo, setReturnTo] = useState<ReturnTo>(left?.returnTo ?? { kind: 'assign' });
  // Where a message belongs: the day card (assigned, deleted) or the editor (lesson saved, errors).
  const [message, setMessage] = useState<{ text: string; at: 'day' | 'form' } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  // The tabs and the Giao bài heading hide while the editor takes the screen; useLayoutEffect keeps them from flashing.
  const editing = Boolean(draft);
  useLayoutEffect(() => onEditorChange(editing), [editing, onEditorChange]);

  const allAssignments = assignments.data ?? [];
  const rosterOf = (d: string) => rosters[next14.indexOf(d)]?.data;
  const everyone = rosters.find((r) => r.data)?.data ?? [];
  const memberName = (userId: string | null) => everyone.find((r) => r.userId === userId)?.name ?? 'Thành viên';
  const targetLabel = (target: string) => {
    const [k, v] = target.split(':');
    return k === 'level' ? `Nhóm ${LEVELS[v as Level]}` : memberName(v ?? null);
  };
  const targetName = (a: Assignment) => targetLabel(assignmentTarget(a));
  const trainsOn = (target: string, d: string) => {
    const [k, v] = target.split(':');
    return rosterOf(d)?.some((r) => (k === 'level' ? r.level === v : r.userId === v) && r.status !== 'rest');
  };
  const roster = rosterOf(day);
  const rest = roster?.filter((r) => r.status === 'rest') ?? [];
  const onDate = allAssignments.filter((a) => a.day === day);
  const skips = useQuery({ queryKey: ['day-skips', day], queryFn: () => api.daySkips(day), enabled: onDate.length > 0 });
  const outcomes = useQueries({ queries: (onDate.length ? roster ?? [] : []).map((member) => ({
    queryKey: ['assignment-outcome', member.userId, day],
    queryFn: () => api.dayLog(member.userId, day),
    enabled: member.done,
  })) });
  const completed = new Map((roster ?? []).map((member, i) => [member.userId, outcomes[i]?.data]));

  const rowsOf = (source?: Pick<Lesson, 'items'>): Row[] =>
    source?.items.length ? source.items.map((item) => ({ ...itemInput(item), key: rowKey++ })) : [blankRow()];
  /** A new workout starts empty: one blank row, no note, no source. Only a workout opened for editing or a lesson fills it. */
  const draftFor = (target: string, d: string, opts: { lesson?: Lesson; editing?: Dated } = {}): Draft => {
    const rows = rowsOf(opts.editing ?? opts.lesson);
    const note = (opts.editing ?? opts.lesson)?.note ?? '';
    return { target, dates: [d], rows, note, editing: opts.editing ?? null,
      source: opts.editing ? null : opts.lesson ? `giáo án ${opts.lesson.name}` : null, base: work(rows, note) };
  };
  /** The unit of a row: a combo counts rounds; an exercise's own unit, or reps while it is not picked yet. */
  const unitOf = (row: Row): Unit => row.combo ? 'round' : exercises.data?.find((x) => x.id === row.exercise)?.unit ?? 'rep';
  /** The level to suggest for a day: one that trains and has no workout yet, else one that trains. */
  const defaultTarget = (d: string) => {
    const trains = LEVEL_ORDER.filter((level) => trainsOn(`level:${level}`, d));
    const open = trains.find((level) => !allAssignments.some((a) => a.day === d && a.targetLevel === level));
    return `level:${open ?? trains[0] ?? 'mid'}`;
  };
  /** The workout a target already has on a day; a group or a member has at most one a day. */
  const existingOn = (target: string, d: string) => allAssignments.find((a) => a.day === d && assignmentTarget(a) === target);
  /** A target and day to write for: the workout already there opens for editing, so assigning never replaces it unseen. */
  const draftOn = (target: string, d: string) => draftFor(target, d, { editing: existingOn(target, d) });

  // Opening a workout does not move the day looked at.
  const show = (next: Draft) => {
    setDraft(next); setPristine(snapshot(next)); setPending(null);
    setMoreDays(next.dates.length > 1); setLessonName(null); setMessage(null); setConfirmDelete(null);
  };
  const dirty = Boolean(draft) && snapshot(draft!) !== pristine;
  const handEdited = Boolean(draft) && work(draft!.rows, draft!.note) !== draft!.base;
  /** Replaces the workout being written; unsaved changes are only dropped after the leader agrees. */
  const replace = (next: Draft) => { if (dirty) setPending({ kind: 'open', next }); else show(next); };
  /** Opens the editor on the screen in place of the plan, remembering which screen its back control returns to. */
  const openEditor = (next: Draft, from: ReturnTo) => { setReturnTo(from); show(next); document.body.scrollIntoView?.(); };
  const close = () => { setDraft(null); setPending(null); setMoreDays(false); setLessonName(null); };
  /** Leaves the editor for the screen it came from. The kept draft is cleared first: going back to another tab unmounts
   *  this panel in the same batch, so its effect would never see the cleared draft and the dropped one would reappear. */
  const leave = () => {
    keepWork(qc, { userId, unsaved: null, state: { userId, visit, day, draft: null, pristine: '', moreDays: false, lessonName: null, returnTo: { kind: 'assign' } } satisfies Kept });
    const to = returnTo;
    close(); setMessage(null); setConfirmDelete(null); setReturnTo({ kind: 'assign' });
    onBack(to);
    document.body.scrollIntoView?.();
  };
  /** The back control: a workout with unsaved changes asks first; an untouched one leaves at once. */
  const requestBack = () => { if (dirty) setPending({ kind: 'close' }); else leave(); };
  const backLabel = returnTo.kind === 'library' ? 'Giáo án' : returnTo.kind === 'member' ? memberName(returnTo.member) : 'Giao bài';
  const applyCopy = (rows: Row[], note: string, source: string) => {
    setPending(null);
    change({ rows, note, source, base: work(rows, note) });
  };
  /** Copies rows from a lesson or an earlier workout; copying over hand edits asks first. */
  const copy = (rows: Row[], note: string, source: string) => {
    if (handEdited) setPending({ kind: 'copy', rows, note, source });
    else applyCopy(rows, note, source);
  };
  const change = (patch: Partial<Draft>) => setDraft((d) => d && { ...d, ...patch });
  const changeRow = (key: number, patch: Partial<ItemInput>) =>
    setDraft((d) => d && { ...d, rows: d.rows.map((r) => r.key === key ? { ...r, ...patch } : r) });

  // Lessons and members from the other tabs open the editor once the day's data is in, from the day the leader
  // was looking at.
  const [presetDone, setPresetDone] = useState(!(preset.lesson || preset.member));
  const presetReady = !assignments.isPending && rosters.every((r) => !r.isPending);
  useEffect(() => {
    if (presetDone || !presetReady) return;
    setPresetDone(true);
    if (preset.member) {
      // The member's next training day; a personal workout already there opens for editing.
      const target = `member:${preset.member}`;
      const d = next14.find((x) => x >= initialDay && trainsOn(target, x)) ?? initialDay;
      openEditor(draftFor(target, d, { editing: allAssignments.find((a) => a.day === d && a.targetUser === preset.member) }), { kind: 'member', member: preset.member });
    } else if (preset.lesson) {
      // The first group and day in the grid that still needs a workout; else the day the leader came from.
      // The lesson always replaces the rows, even when that workout is already open.
      const slot = next7.filter((x) => x >= initialDay).flatMap((x) => LEVEL_ORDER.map((level) => [x, `level:${level}`] as const))
        .find(([x, target]) => trainsOn(target, x) && !allAssignments.some((a) => a.day === x && assignmentTarget(a) === target));
      openEditor(draftFor(slot?.[1] ?? defaultTarget(initialDay), slot?.[0] ?? initialDay, { lesson: preset.lesson }), { kind: 'library' });
    }
  }, [presetDone, presetReady]); // eslint-disable-line react-hooks/exhaustive-deps

  const [kind, id] = (draft?.target ?? 'level:mid').split(':');
  const who = draft ? targetLabel(draft.target) : '';
  const canTrain = (index: number) => Boolean(draft && trainsOn(draft.target, next14[index]!));
  const availableDays = next14.filter((_, i) => canTrain(i));
  const validDates = availableDays.filter((d) => draft?.dates.includes(d));
  const hasWorkout = (d: string) => allAssignments.some((a) => a.day === d && assignmentTarget(a) === draft?.target);
  // Still editing while the target is the original one; another target makes it a new workout and keeps the original.
  // Marks, for a one-day workout, the targets that already have one that day.
  const hasOne = (target: string) => draft?.dates.length === 1 && existingOn(target, draft.dates[0]!) ? ' · đã có bài' : '';
  const isEdit = Boolean(draft?.editing && draft.target === assignmentTarget(draft.editing));
  const replaced = validDates.filter((d) => hasWorkout(d) && !(isEdit && d === draft?.editing?.day));
  // Rows without an exercise or combo are ignored: not sent, not marked. Each picked row is checked on its own.
  const picked = (draft?.rows ?? []).map((row, index) => ({ row, n: index + 1 })).filter(({ row }) => row.exercise || row.combo);
  const items = picked.map(({ row }) => itemInput(row));
  const problemOf = (row: Row) => (row.exercise || row.combo) ? rowProblem({ sets: row.sets, reps: row.reps, unit: unitOf(row) }) : null;
  const wrong = picked.find(({ row }) => problemOf(row) !== null);
  const validItems = items.length > 0 && !wrong;
  const nameOf = (row: Row) => row.combo ? combos.data?.find((c) => c.id === row.combo)?.code ?? '' : exercises.data?.find((x) => x.id === row.exercise)?.name ?? '';
  const editingSame = isEdit && validDates.length === 1 && validDates[0] === draft?.editing?.day;
  const blocker = !draft ? null
    : draft.dates.length && !validDates.length ? `${who} nghỉ vào ngày đã chọn, chọn ngày khác.`
    : !draft.dates.length ? 'Chọn ít nhất một ngày.'
    : !items.length ? 'Chọn ít nhất một bài.'
    : wrong ? `${nameOf(wrong.row)} ở dòng ${wrong.n}: số ${problemOf(wrong.row) === 'sets' ? unitWords(unitOf(wrong.row)).sets : unitWords(unitOf(wrong.row)).reps ?? ''} phải là số nguyên lớn hơn 0.`
    : null;
  /** Each level says it rests when nobody of it trains on the day the workout starts; the roster may still be loading. */
  const restsOn = (level: Level) => { const r = rosterOf(draft?.dates[0] ?? day); return Boolean(r) && !r!.some((x) => x.level === level && x.status !== 'rest'); };
  const lessonTaken = lessonName !== null && (lessons.data ?? []).some((l) => l.name.trim().toLocaleLowerCase('vi') === lessonName.trim().toLocaleLowerCase('vi'));
  const lessonReady = (name: string | null): name is string => name !== null && validItems && Boolean(name.trim()) && !lessonTaken;

  const assign = useOnceMutation({
    mutationFn: (v: { target: string; dates: string[]; items: ItemInput[]; note: string; same: boolean }) => {
      const [k, value] = v.target.split(':');
      return api.assignWorkout({ level: k === 'level' ? value as Level : null, user: k === 'member' ? value! : null }, v.dates, v.items, v.note);
    },
    onSuccess: (n, v) => {
      const name = targetLabel(v.target);
      setMessage({ at: 'day', text: v.same ? `Đã lưu bài của ${name}.`
        : n === 1 ? `Đã giao bài cho ${name} · ${dayLabel(v.dates[0]!)}.` : `Đã giao bài cho ${name} · ${n} ngày.` });
      if (next7.includes(v.dates[0]!)) setDay(v.dates[0]!);
      close();
      setReturnTo({ kind: 'assign' });
      return qc.invalidateQueries();
    },
    onError: (e) => setMessage({ at: 'form', text: errorText(e) }),
  });
  const remove = useOnceMutation({
    mutationFn: (v: { id: string; day: string }) => api.deleteAssignment(v.id),
    // Only the workout open for editing can be deleted, so the editor closes with it and the day shows again.
    onSuccess: (_, v) => {
      setConfirmDelete(null);
      close();
      setReturnTo({ kind: 'assign' });
      if (next7.includes(v.day)) setDay(v.day);
      setMessage({ at: 'day', text: 'Đã xóa bài.' });
      return qc.invalidateQueries();
    },
  });
  const save = useOnceMutation({
    mutationFn: (name: string) => api.saveLesson(null, name, draft?.note.trim() ?? '', items),
    onSuccess: (_, name) => { setLessonName(null); setMessage({ at: 'form', text: `Đã lưu giáo án ${name}.` }); return qc.invalidateQueries({ queryKey: ['lessons'] }); },
    onError: (e) => setMessage({ at: 'form', text: errorText(e) }),
  });

  const missing = new Set((plan.data ?? []).filter((c) => c.state === 'missing').map((c) => c.day)).size;
  const cells = new Map((plan.data ?? []).map((c) => [`${c.level}:${c.day}`, c.state]));
  const shortDay = (d: string) => d === today ? 'Nay' : WEEKDAY_SHORT[weekday(d)];
  const number = (d: string) => Number(d.slice(8));
  const ddmm = (d: string) => `${number(d)}/${Number(d.slice(5, 7))}`;
  const dayList = (days: string[]) => days.map((d) => `${shortDay(d)} ${ddmm(d)}`).join(', ');
  const training = roster?.filter((r) => r.status !== 'rest') ?? [];
  const anyoneTrains = training.length > 0;
  /** Training days, in the first n, that have no workout for the target yet: what the quick picks add. */
  const freeDays = (n: number) => next14.slice(0, n).filter((d, i) => canTrain(i) && !hasWorkout(d));
  const pickFree = (n: number) => draft && change({ dates: [...new Set([...draft.dates, ...freeDays(n)])] });
  const picksNothing = (n: number) => freeDays(n).every((d) => draft?.dates.includes(d));
  /** One or two days by name; more as a count from the first, so a sentence stays short. */
  const daysText = (days: string[]) => days.length <= 2 ? dayList(days) : `${days.length} ngày, từ ${dayList(days.slice(0, 1))}`;
  /** The question asked before this workout is dropped, here and when the leader signs out (keptWork.ts). */
  const unsaved: UnsavedWorkout | null = dirty ? {
    isEdit,
    text: `${isEdit ? `Thay đổi ở bài của ${who}` : `Bài cho ${who}`}${validDates.length ? ` · ${daysText(validDates)}` : ''} ${isEdit ? 'chưa lưu' : 'chưa giao'}.`,
  } : null;
  useEffect(() => { keepWork(qc, { userId, unsaved, state: { userId, visit, day, draft, pristine, moreDays, lessonName, returnTo } satisfies Kept }); },
    [qc, userId, visit, day, draft, pristine, moreDays, lessonName, returnTo, unsaved?.isEdit, unsaved?.text]);
  // Recent workouts to copy, newest first, each distinct workout once.
  const recent = [...allAssignments].sort((a, b) => b.day.localeCompare(a.day))
    .filter((a, i, list) => list.findIndex((b) => JSON.stringify([b.items.map(itemInput), b.note]) === JSON.stringify([a.items.map(itemInput), a.note])) === i);

  return (
    <>
      {!draft && <>
      <Panel as="section" className="card">
        <div className="sec-h plan-head"><h3>Kế hoạch 7 ngày tới</h3>
          <span className="small muted">{plan.isError ? 'Không tải được' : !plan.data ? 'Đang tải…' : missing ? `Còn ${missing} ngày chưa giao` : 'Đã giao đủ'}</span>
        </div>
        <div className="pgrid" role="group" aria-label="Kế hoạch">
          <span />
          {next7.map((d) => <ActionButton key={d} type="button" className="pg-h" aria-pressed={d === day}
            aria-label={dayLabel(d)} onClick={() => { setDay(d); setMessage(null); setConfirmDelete(null); }}>{shortDay(d)}<br />{number(d)}</ActionButton>)}
          {LEVEL_ORDER.map((level) => (
            <Fragment key={level}>
              <span className="pg-l">{LEVELS[level]}</span>
              {next7.map((d) => {
                const state = cells.get(`${level}:${d}`);
                const label = `Nhóm ${LEVELS[level]}, ${dayLabel(d)} · ${state ? STATE_LABEL[state] : 'chưa có dữ liệu'}`;
                return <ActionButton key={d} type="button" className={`pg ${state ?? 'rest'}`} title={label} aria-label={label}
                  disabled={!state || state === 'rest'} onClick={() => {
                    const existing = allAssignments.find((a) => a.day === d && a.targetLevel === level);
                    openEditor(draftFor(`level:${level}`, d, { editing: existing }), { kind: 'assign' });
                  }}>{state === 'assigned' ? '✓' : state === 'missing' ? '+' : '–'}</ActionButton>;
              })}
            </Fragment>
          ))}
        </div>
        <p className="small muted">Bấm ô để giao hoặc sửa · ✓ đã giao · + chưa giao · – nghỉ</p>
      </Panel>

      <Panel as="section" className="card" aria-label="Bài trong ngày">
        <div><h3>{day === today ? 'Hôm nay' : dayLabel(day)}</h3>
          {roster && <p className="small muted">{anyoneTrains ? `${roster.length - rest.length} người tập` : 'Cả nhóm nghỉ'}{anyoneTrains && rest.length ? ` · nghỉ: ${rest.map((r) => r.name).join(', ')}` : ''}</p>}</div>
        {message?.at === 'day' && <p className="small" role="status">{message.text}</p>}
        {assignments.isError ? <p className="err" role="alert">{errorText(assignments.error)}</p>
          : assignments.isPending ? <p className="small muted">Đang tải…</p>
          : onDate.length === 0 ? <p className="muted">Chưa giao bài nào.</p>
          : onDate.map((a) => {
            const covered = roster?.filter((r) => r.status !== 'rest' && (a.targetUser ? r.userId === a.targetUser
              : r.level === a.targetLevel && !onDate.some((other) => other.targetUser === r.userId)));
            const resting = covered?.length === 0;
            return (
              <div className="row asg-item" key={a.id}>
                <div className="grow">
                  {/* The name line: who, the day's progress, and "Sửa", which opens the workout as its ✓ cell does.
                      Deleting stays in the editor. */}
                  <div className="asg-head">
                    <p><b>{targetName(a)}</b> <span className="small muted">{[a.targetUser && 'bài riêng', resting ? 'nghỉ ngày này'
                      : !a.targetUser && covered?.length && day > today && covered.map((r) => r.name).join(', ')].filter(Boolean).map((t) => `· ${t}`).join(' ')}</span></p>
                    {covered && !resting && day <= today && <span className="pill">{covered.filter((r) => r.done).length}/{covered.length} xong</span>}
                    <ActionButton type="button" className="btn sm" aria-label={`Sửa bài của ${targetName(a)}`}
                      onClick={() => openEditor(draftFor(assignmentTarget(a), a.day, { editing: a }), { kind: 'assign' })}>Sửa</ActionButton>
                  </div>
                  <p className="small muted">{a.items.map((i) => `${i.name} ${dose(i)}`).join(' · ')}</p>
                </div>
                {covered && !resting && day <= today && <details className="assignment-outcomes">
                  {/* A personal workout has one person, already named in its title. */}
                  <summary>{a.targetUser ? 'Kết quả' : 'Kết quả từng người'}</summary>
                  {covered.map((member) => <div key={member.userId}>
                    {!a.targetUser && <><b>{member.name}</b> · </>}{member.done ? 'Đã hoàn thành' : 'Chưa hoàn thành'}
                    {completed.get(member.userId)?.items.length ? ` · ${completed.get(member.userId)?.items.length} bài` : ''}
                    {skips.data?.filter((skip) => skip.userId === member.userId).map((skip, i) => <p key={i} className="small muted">{skip.exerciseName}: {skip.reason}</p>)}
                  </div>)}
                </details>}
              </div>
            );
          })}
        {/* One way to assign from the day, always the same: every group and person training that day. One that
            already has a workout says so and opens it for editing, so nothing is replaced unseen. */}
        {anyoneTrains && <Select className="day-assign" aria-label="Giao bài cho" value=""
          onChange={(e) => { if (e.target.value) openEditor(draftOn(e.target.value, day), { kind: 'assign' }); }}>
          <option value="">+ Giao bài cho…</option>
          <optgroup label="Theo nhóm level">{LEVEL_ORDER.filter((level) => trainsOn(`level:${level}`, day)).map((level) =>
            <option key={level} value={`level:${level}`}>Nhóm {LEVELS[level]}{existingOn(`level:${level}`, day) ? ' · đã có bài' : ''}</option>)}</optgroup>
          <optgroup label="Từng thành viên">{training.map((r) =>
            <option key={r.userId} value={`member:${r.userId}`}>{r.name} · {LEVELS[r.level]}{existingOn(`member:${r.userId}`, day) ? ' · đã có bài' : ''}</option>)}</optgroup>
        </Select>}
      </Panel>
      </>}

      {draft && <form className="screen assign-form" aria-label="Soạn bài" onSubmit={(e) => {
        e.preventDefault();
        if (!blocker && !assign.isPending) assign.mutate({ target: draft.target, dates: validDates, items, note: draft.note.trim(), same: editingSame });
      }}>
        <ActionButton type="button" className="btn ghost back" onClick={requestBack}>← {backLabel}</ActionButton>
        <div className="sec-h"><h2>{isEdit ? 'Sửa bài' : 'Bài mới'}</h2>
          {isEdit && draft.editing && (confirmDelete === draft.editing.id ? <div className="row">
            <ActionButton type="button" className="btn sm danger" disabled={remove.isPending} onClick={() => remove.mutate({ id: draft.editing!.id, day: draft.editing!.day })}>Xác nhận xóa</ActionButton>
            <ActionButton type="button" className="btn sm" disabled={remove.isPending} onClick={() => setConfirmDelete(null)}>Thôi</ActionButton>
          </div> : <ActionButton type="button" className="btn sm ghost danger" aria-label={`Xóa bài của ${who}`} onClick={() => setConfirmDelete(draft.editing!.id)}>Xóa bài</ActionButton>)}
        </div>
        {remove.isError && remove.variables?.id === draft.editing?.id && <p className="err" role="alert">{errorText(remove.error)}</p>}
        <Panel as="section" className="card">
        <label className="field"><span>Giao cho</span>
          <Select value={draft.target} onChange={(e) => {
            // For one day, a target that already has a workout opens it for editing (after asking about unsaved work).
            const target = e.target.value;
            const there = draft.dates.length === 1 ? existingOn(target, draft.dates[0]!) : undefined;
            if (there && there.id !== draft.editing?.id) replace(draftFor(target, there.day, { editing: there }));
            else change({ target });
          }}>
            <optgroup label="Theo nhóm level">{LEVEL_ORDER.map((level) => <option key={level} value={`level:${level}`}>Nhóm {LEVELS[level]}{restsOn(level) ? ' · nghỉ' : ''}{hasOne(`level:${level}`)}</option>)}</optgroup>
            <optgroup label="Từng thành viên">{(rosterOf(draft.dates[0] ?? day) ?? everyone).map((r) => <option key={r.userId} value={`member:${r.userId}`}>{r.name} · {LEVELS[r.level]}{r.status === 'rest' ? ' · nghỉ' : ''}{hasOne(`member:${r.userId}`)}</option>)}</optgroup>
          </Select>
        </label>
        {draft.editing && !isEdit && <p className="small muted">Bài của {targetName(draft.editing)} vẫn giữ nguyên; đây sẽ là bài mới cho {who}.</p>}
        {kind === 'member' && <p className="small muted">Bài riêng thay bài của nhóm level người này trong ngày.</p>}
        <label className="field"><span>Chép từ giáo án hoặc bài đã giao</span>
          <Select aria-label="Giáo án hoặc bài đã giao" value="" onChange={(e) => {
            const value = e.target.value;
            const lesson = value.startsWith('ls:') ? lessons.data?.find((l) => l.id === value.slice(3)) : undefined;
            const done = lesson ? undefined : allAssignments.find((a) => a.id === value);
            if (lesson) copy(rowsOf(lesson), lesson.note ?? '', `giáo án ${lesson.name}`);
            if (done) copy(rowsOf(done), done.note ?? '', `bài của ${targetName(done)} · ${dayLabel(done.day)}`);
          }}>
            <option value="">Chọn giáo án hoặc bài đã giao…</option>
            <optgroup label="Giáo án">{(lessons.data ?? []).map((l) => <option key={l.id} value={`ls:${l.id}`}>{l.name} · {l.items.length} bài</option>)}</optgroup>
            {recent.length > 0 && <optgroup label="Bài đã giao gần đây">{recent.map((a) =>
              <option key={a.id} value={a.id}>{a.items.slice(0, 3).map((i) => i.name).join(', ')}{a.items.length > 3 ? '…' : ''} ({targetName(a)} · {dayLabel(a.day)})</option>)}</optgroup>}
          </Select>
        </label>
        {draft.source && <p className="small muted">Đang dùng {draft.source}, sửa nếu cần.</p>}
        <div className="field"><span>Bài tập</span>
          {draft.rows.map((r, index) => {
            const unit = unitOf(r);
            const words = unitWords(unit);
            const problem = problemOf(r);
            return (
              <div key={r.key} className={`assign-exercise${problem ? ' invalid' : ''}`}>
                <Select aria-label={`Bài tập ${index + 1}`} value={r.combo ? `combo:${r.combo}` : r.exercise ?? ''} onChange={(e) => {
                  const pick = e.target.value;
                  changeRow(r.key, pick.startsWith('combo:') ? { exercise: null, combo: pick.slice(6) } : { exercise: pick || null, combo: null });
                }}>
                  <option value="">Chọn bài…</option>
                  {(combos.data ?? []).length > 0 && <optgroup label="Combo">{combos.data?.map((c) => <option key={c.id} value={`combo:${c.id}`}>{c.code}</option>)}</optgroup>}
                  <optgroup label="Bài lẻ">{(exercises.data ?? []).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</optgroup>
                </Select>
                <ActionButton type="button" className="btn ghost" aria-label={`Xóa dòng ${index + 1}`} onClick={() => change({ rows: draft.rows.filter((x) => x.key !== r.key) })}>×</ActionButton>
                <div className="assign-nums">
                  <Input type="number" inputMode="numeric" min={1} step={1} aria-label={r.combo ? 'Số vòng' : 'Số hiệp'}
                    aria-invalid={problem === 'sets' ? true : undefined} value={r.sets || ''} onChange={(e) => changeRow(r.key, { sets: Number(e.target.value) })} />
                  <span className="unit small muted">{r.combo ? 'vòng' : words.sets}</span>
                  {!r.combo && <>
                    <Input type="number" inputMode="numeric" min={1} step={1}
                      aria-label={unit === 's' ? 'Số giây' : 'Số rep'} aria-invalid={problem === 'reps' ? true : undefined}
                      value={r.reps || ''} onChange={(e) => changeRow(r.key, { reps: Number(e.target.value) })} />
                    <span className="unit small muted">{words.reps}</span>
                  </>}
                </div>
              </div>
            );
          })}
          <ActionButton type="button" className="btn sm back" onClick={() => change({ rows: [...draft.rows, blankRow(draft.rows.at(-1)?.section ?? 'main')] })}>+ Thêm bài</ActionButton>
        </div>
        <label className="field"><span>Ghi chú cho người tập</span>
          <Textarea value={draft.note} placeholder="Tempo, thời gian nghỉ, lưu ý chấn thương…" onChange={(e) => change({ note: e.target.value })} />
        </label>
        <div className="field"><span>Ngày</span>
          <p className="small">{validDates.length ? dayList(validDates) : 'Chưa có ngày nào.'}</p>
          {replaced.length > 0 && <p className="small warn-t">{dayList(replaced)} đã có bài, bài mới sẽ thay bài cũ.</p>}
          {!moreDays ? <ActionButton type="button" className="btn ghost sm back" onClick={() => setMoreDays(true)}>
            {validDates.length ? '+ Giao thêm ngày khác' : 'Chọn ngày'}</ActionButton> : <>
            {/* Quick picks add only days without a workout; a day that has one is replaced only when tapped. */}
            <div className="chips">
              <ActionButton type="button" className="chip" disabled={picksNothing(7)} onClick={() => pickFree(7)}>Ngày chưa giao · 7 ngày tới</ActionButton>
              <ActionButton type="button" className="chip" disabled={picksNothing(14)} onClick={() => pickFree(14)}>Ngày chưa giao · 14 ngày tới</ActionButton>
            </div>
            <DayGrid className="dategrid">
              {next14.map((d, i) => {
                const trains = canTrain(i);
                const status = !trains ? 'nghỉ' : hasWorkout(d) ? 'có bài' : '';
                return <ActionButton key={d} type="button" className={`dc${trains ? '' : ' rest'}`}
                  aria-label={`${WEEKDAY_SHORT[weekday(d)]} ${ddmm(d)}${status ? ` · ${status}` : ''}`}
                  aria-pressed={validDates.includes(d)} disabled={!trains}
                  onClick={() => change({ dates: draft.dates.includes(d) ? draft.dates.filter((x) => x !== d) : [...draft.dates, d] })}>
                  <small>{shortDay(d)}</small><b>{number(d)}</b><i>{status}</i>
                </ActionButton>;
              })}
            </DayGrid>
            {rosters.some((r) => r.isError) && <p className="err" role="alert">Không tải được lịch tập của một số ngày.</p>}
          </>}
        </div>
        {message?.at === 'form' && <p className="small" role="status">{message.text}</p>}
        {blocker && <p className="small muted" id="assign-blocker">{blocker}</p>}
        <div className="row">
          <ActionButton type="submit" className="btn pri grow" aria-describedby={blocker ? 'assign-blocker' : undefined}
            disabled={Boolean(blocker) || assign.isPending}>
            {editingSame ? 'Lưu thay đổi' : validDates.length > 1 ? `Giao bài cho ${validDates.length} ngày` : 'Giao bài'}
          </ActionButton>
        </div>
        {lessonName === null ?
          <ActionButton type="button" className="btn ghost sm back" disabled={!validItems} onClick={() => setLessonName('')}>Lưu bài này thành giáo án</ActionButton>
          : <div className="field">
            <div className="row">
              {/* Enter here saves the lesson; it must not submit the form, which would assign the workout. */}
              <Input className="grow" aria-label="Tên giáo án" placeholder="Tên giáo án, VD: Pull day B" value={lessonName} onChange={(e) => setLessonName(e.target.value)}
                onKeyDown={(e) => { if (e.key !== 'Enter') return; e.preventDefault(); if (lessonReady(lessonName) && !save.isPending) save.mutate(lessonName.trim()); }} />
              <ActionButton type="button" className="btn sm pri" disabled={!lessonReady(lessonName) || save.isPending} onClick={() => save.mutate(lessonName.trim())}>Lưu</ActionButton>
              <ActionButton type="button" className="btn sm" onClick={() => setLessonName(null)}>Thôi</ActionButton>
            </div>
            {lessonTaken && <p className="small warn-t">Thư viện đã có giáo án tên này.</p>}
          </div>}
        </Panel>
      </form>}

      {/* A new workout is "chưa giao", changes to an assigned one are "chưa lưu", as the buttons that would keep them say. */}
      {/* A new workout is "chưa giao", changes to an assigned one are "chưa lưu", as the buttons that would keep them say. */}
      {pending && draft && (pending.kind === 'copy'
        ? <ConfirmDialog title="Chép đè bài đang soạn?" confirmLabel="Chép đè" cancelLabel={isEdit ? 'Tiếp tục sửa' : 'Tiếp tục soạn'}
          onClose={() => setPending(null)} onConfirm={() => applyCopy(pending.rows, pending.note, pending.source)}>
          <p>{`Bài tập và ghi chú đã sửa sẽ được thay bằng ${pending.source}.`}</p>
        </ConfirmDialog>
        : <ConfirmDialog title={isEdit ? 'Bỏ thay đổi?' : 'Bỏ bài đang soạn?'} confirmLabel={isEdit ? 'Bỏ thay đổi' : 'Bỏ bài này'}
          cancelLabel={isEdit ? 'Tiếp tục sửa' : 'Tiếp tục soạn'} onClose={() => setPending(null)}
          onConfirm={() => { if (pending.kind === 'open') show(pending.next); else leave(); }}>
          <p>{unsaved?.text}</p>
        </ConfirmDialog>)}
    </>
  );
}
