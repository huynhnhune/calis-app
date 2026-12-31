import { Alert, IconButton } from '@chakra-ui/react';
import { Icon } from '../../shared/icons';
import { DayGrid } from '../../shared/ui/DayGrid';
import { ActionButton } from '../../shared/ui/ActionButton';
import { Panel } from '../../shared/ui/Panel';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { addDays, dayLabel, weekDays, WEEKDAY_SHORT, weekday } from '@calis/domain';
import { useEffect, useState } from 'react';
import { api } from '../../shared/api';
import type { DayEntry, Mode, RosterRow, Session } from '../../shared/api/types';
import { refreshDay } from '../../shared/refresh';
import { byVariables, useOnceMutation } from '../../shared/useOnceMutation';
import { Avatar } from '../../shared/Avatar';
import { useMe } from '../../shared/useMe';
import { leads, ROLE_LABEL } from '../../shared/roles';
import { errorText, LEVEL_NAME, sessionName, WEEKDAY_FULL } from '../../shared/labels';
import { LessonSections, TrainingLog } from '../../shared/ui/LessonSections';
import { WorkoutCard } from './WorkoutCard';

const MODE_LABEL: Record<Mode, string> = { park: 'Tập ở công viên', self: 'Tự tập', rest: 'Nghỉ' };

/** Primary screen: is there a park session on the selected day, who goes, and how do I train. */
export function CalendarScreen() {
  const today = api.today();
  const me = useMe();
  const userId = me.data?.id;
  const week = useQuery({ queryKey: ['week', userId], queryFn: () => api.weekCount(userId!), enabled: Boolean(userId) });
  const streak = useQuery({ queryKey: ['streak', userId], queryFn: () => api.streak(userId!), enabled: me.data?.planDays.length === 7 });
  const qc = useQueryClient();
  const [selected, setSelected] = useState(today);
  const [weekOffset, setWeekOffset] = useState(0);
  const checkIn = useOnceMutation({ mutationFn: (id: string) => api.checkIn(id), onSuccess: () => refreshDay(qc), onError: (e) => setError(errorText(e)) });
  const [details, setDetails] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(''), 2600);
    return () => window.clearTimeout(timer);
  }, [feedback]);
  const days = weekDays(addDays(today, weekOffset * 7));

  const sessions = useQuery({ queryKey: ['sessions', days[0]], queryFn: () => api.sessions(days[0]!, days[6]!) });
  const entry = useQuery({ queryKey: ['day', selected], queryFn: () => api.dayEntry(selected) });
  const assignment = useQuery({ queryKey: ['assignment', selected], queryFn: () => api.myAssignment(selected) });
  const pastLog = useQuery({ queryKey: ['day-log', userId, selected], queryFn: () => api.dayLog(userId!, selected), enabled: Boolean(userId) && (selected < today || Boolean(entry.data?.completedAt)) });
  const pokes = useQuery({ queryKey: ['incoming-pokes', today], queryFn: () => api.incomingPokes(today), enabled: selected === today });
  const extra = useOnceMutation({ mutationFn: () => api.completeExtraDay(), onSuccess: () => qc.invalidateQueries(), onError: (e) => setError(errorText(e)) });
  const roster = useQuery({ queryKey: ['roster', selected], queryFn: () => api.roster(selected) });
  // The leader's shortcut reaches the days the assign screen plans (two weeks); the 7-day plan says what is still open.
  const leaderLink = leads(me.data?.role) && selected >= today && selected <= addDays(today, 13);
  const plan = useQuery({ queryKey: ['plan'], queryFn: () => api.planOverview(), enabled: leaderLink });
  const planCells = (plan.data ?? []).filter((c) => c.day === selected);
  const openLevels = planCells.filter((c) => c.state === 'missing').map((c) => LEVEL_NAME[c.level]);
  const planStatus = !planCells.length ? null : openLevels.length ? `Chưa giao: ${openLevels.join(', ')}`
    : planCells.some((c) => c.state === 'assigned') ? 'Đã giao đủ' : 'Cả nhóm nghỉ';
  const confirm = useOnceMutation({
    value: byVariables,
    mutationFn: (mode: Mode | null) => api.confirmDay(selected, mode),
    onMutate: async (mode) => {
      await qc.cancelQueries({ queryKey: ['day', selected] });
      const before = qc.getQueryData<DayEntry | null>(['day', selected]);
      const next: DayEntry = { day: selected, progress: [], completedAt: null, ...before, mode };
      qc.setQueryData<DayEntry | null>(['day', selected], next);
      return { before };
    },
    onSuccess: (_, mode) => {
      setError('');
      setFeedback(mode ? `Đã xác nhận ${MODE_LABEL[mode].toLocaleLowerCase('vi')}` : '');
    },
    onError: (e, _, ctx) => { qc.setQueryData(['day', selected], ctx?.before ?? null); setError(errorText(e)); },
    onSettled: () => refreshDay(qc),
  });

  const session: Session | undefined = (sessions.data ?? [])
    .filter((s) => s.day === selected).sort((a, b) => Number(Boolean(a.cancelledReason)) - Number(Boolean(b.cancelledReason)))[0];
  const park = session && !session.cancelledReason ? session : undefined;
  const attending = selected < today ? park?.checkedInMembers ?? [] : park?.going ?? [];
  const mode = entry.data?.mode ?? null;
  const done = Boolean(entry.data?.completedAt);
  const past = selected < today;
  const planned = me.data?.planDays.includes(weekday(today));
  const missingToday = selected === today && assignment.isSuccess && !assignment.data && entry.isSuccess;
  const remind = missingToday && me.data?.role === 'member' && !done && (planned ? mode !== 'rest' : mode === 'park');
  const active = mode === 'park' || mode === 'self' || done;
  // Who goes is shown once, in the "Cả nhóm" card; the details hold only what is not on screen yet.
  const hasDetails = past || Boolean(park?.plan) || !(selected === today && active);
  const progress = week.data?.planned ? Math.min(1, week.data.done / week.data.planned) : 0;

  return (
    <div className="screen">
      <header className="row calendar-heading">
        <div className="grow"><p className="muted small">{WEEKDAY_FULL[weekday(today)]}, {today.slice(8)}/{today.slice(5, 7)}</p>
          <h2>{me.data ? `Chào ${me.data.name}` : 'Lịch tập'}</h2></div>
        {week.data && <a className="calendar-progress" href="#me" aria-label="Xem tiến độ trong tab Tôi">
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <circle cx="24" cy="24" r="19" className="calendar-track" />
            {progress === 0 && <circle cx="24" cy="5" r="3" className="calendar-origin" />}
            <circle cx="24" cy="24" r="19" className="calendar-value" pathLength="100" strokeDasharray={`${progress * 100} 100`} visibility={progress > 0 ? undefined : 'hidden'} transform="rotate(-90 24 24)" />
          </svg>
          <span><b>{week.data.done}/{week.data.planned}</b><small>buổi tuần này</small>
            {streak.data != null && <small className="streak-label"><Icon name="flame" />{streak.data} ngày</small>}</span>
        </a>}
      </header>

      {!mode && !done && selected === today && Boolean(pokes.data?.length) && <Alert.Root status="info" background="var(--flame-soft)" color="fg" borderRadius="var(--r-card)">
        <Alert.Indicator /><Alert.Description>{pokes.data?.map((p) => p.name).join(', ')} nhắc bạn xác nhận buổi tập hôm nay.</Alert.Description>
      </Alert.Root>}
      <Panel as="section" className="card cal-card" aria-label="Lịch tuần">
        <div className="cal-top">
          <IconButton type="button" variant="ghost" className="btn ghost" aria-label="Tuần trước" onClick={() => setWeekOffset((w) => w - 1)}>‹</IconButton>
          <b>{weekOffset === 0 ? 'Tuần này' : weekOffset === 1 ? 'Tuần sau' : weekOffset === -1 ? 'Tuần trước' : `${dayLabel(days[0]!)} – ${dayLabel(days[6]!)}`}</b>
          <IconButton type="button" variant="ghost" className="btn ghost" aria-label="Tuần sau" onClick={() => setWeekOffset((w) => w + 1)}>›</IconButton>
        </div>
        <DayGrid className="cal-row">
          {days.map((d) => {
            const s = (sessions.data ?? []).find((x) => x.day === d);
            return (
              <ActionButton key={d} type="button" className={`cal-d ${d === selected ? 'sel' : ''} ${d === today ? 'today' : ''} ${d < today ? 'past' : ''}`}
                aria-pressed={d === selected} aria-label={dayLabel(d) + (s ? (s.cancelledReason ? ', buổi đã hủy' : ', có buổi tập chung') : '')}
                onClick={() => { setSelected(d); setDetails(false); }}>
                <small>{d === today ? 'Nay' : WEEKDAY_SHORT[weekday(d)]}</small>
                <b>{Number(d.slice(8))}</b>
                <span className="mks">{s && <i className={`mk park ${s.cancelledReason ? 'cx' : ''}`} />}</span>
              </ActionButton>
            );
          })}
        </DayGrid>
      </Panel>

      <Panel as="section" className={`card hero ${park ? 'is-park' : ''}`} aria-label="Buổi tập trong ngày">
        {park ? (
          <div className="hero-line">
            <SessionIcon park />
            <div className="grow">
              <b className="hp-t">{`${park.startTime} · Tập chung`}</b>
              {sessionName(park.title) && <span className="small muted">{park.title}</span>}
              {park.place && <span className="small muted">{park.place}</span>}
            </div>
            {attending.length > 0 && <span className="stack" aria-label={`${attending.length} người sẽ tập`}>
              {attending.slice(0, 4).map((guest) => <Avatar key={guest.userId} id={guest.userId} name={guest.name} size="sm" />)}
              {attending.length > 4 && <span className="av sm more" aria-hidden="true">+{attending.length - 4}</span>}
            </span>}
          </div>
        ) : session ? (
          <div className="hero-line cx"><SessionIcon park /><div className="grow"><b className="hp-t">{`${session.startTime} · Buổi tập chung đã hủy`}</b>
            <span className="small">{session.cancelledReason}</span></div></div>
        ) : (
          <div className="hero-line none"><SessionIcon park={false} /><b className="hp-t">Không có buổi ở công viên</b></div>
        )}

        {past ? (
          <p className="small muted">{done ? 'Bạn đã tập xong ngày này.' : mode ? `Bạn đã chọn: ${MODE_LABEL[mode]}.` : 'Bạn không xác nhận ngày này.'}</p>
        ) : done ? (
          <p className="my-state done">Đã hoàn thành buổi tập</p>
        ) : mode ? (
          <div className="my-state"><span>Bạn: <b>{MODE_LABEL[mode]}</b>{park?.checkedIn && mode === 'park' && ' · đã check-in'}</span>
            {!(mode === 'park' && park?.checkedIn) && <ActionButton type="button" className="btn ghost" onClick={() => confirm.mutate(null)}>Đổi</ActionButton>}</div>
        ) : (
          <>
            <p className="ask"><b>{selected === today ? 'Hôm nay' : dayLabel(selected)} bạn tập thế nào?</b></p>
            <div className="confirm-btns">
              {park && <ActionButton type="button" className="btn pri wide" onClick={() => confirm.mutate('park')}>Tập ở công viên</ActionButton>}
              <ActionButton type="button" className={`btn ${park ? '' : 'pri'}`} onClick={() => confirm.mutate('self')}>Tự tập</ActionButton>
              <ActionButton type="button" className="btn" onClick={() => confirm.mutate('rest')}>Nghỉ</ActionButton>
            </div>
          </>
        )}
        {mode === 'park' && selected === today && park && !park.checkedIn && !done &&
          <ActionButton type="button" className="btn flame block" disabled={checkIn.isPending} onClick={() => checkIn.mutate(park.id)}>Check-in khi đến công viên</ActionButton>}
        {error && <p className="err" role="alert">{error}</p>}

        {hasDetails && (
          <ActionButton type="button" className="disclose" aria-expanded={details} onClick={() => setDetails((v) => !v)}>
            <span>{details ? 'Thu gọn' : 'Chi tiết'}</span><span className="chev" aria-hidden="true">{details ? '−' : '›'}</span>
          </ActionButton>
        )}
        {details && (
          <div className="hero-more">
            {park && past && <div><span className="lab">Đã check-in · {attending.length}</span>
              <p className="small">{attending.map((g) => g.userId === userId ? 'Bạn' : g.name).join(', ') || 'Không có ai'}</p></div>}
            {park?.plan && <div><span className="lab">Kế hoạch buổi chung</span><p className="small">{park.plan}</p></div>}
            {past && <div><span className="lab">Bạn đã tập</span>
              {pastLog.data ? <TrainingLog items={pastLog.data.items} progress={pastLog.data.progress} />
                : <p className="small muted">Không có ghi nhận buổi tập.</p>}</div>}
            {!past && !(selected === today && active) && (
              <div><span className="lab">Bài tập{assignment.data && ` · ${assignment.data.items.length} bài`}</span>
                {assignment.data ? <LessonSections items={assignment.data.items} />
                  : <p className="small muted">Chưa có bài cho ngày này.</p>}</div>
            )}
          </div>
        )}
      </Panel>

      {selected === today && done && pastLog.data && pastLog.data.items.length > 0 && entry.data &&
        <WorkoutCard assignment={{ items: pastLog.data.items, note: null }} entry={{ ...entry.data, progress: pastLog.data.progress }} />}
      {selected === today && active && !done && assignment.data && <WorkoutCard assignment={assignment.data} entry={entry.data ?? null} />}
      {remind && <Alert.Root status="warning" background="var(--warn-soft)" color="fg" borderRadius="var(--r-card)" aria-label="Bài hôm nay"><Alert.Indicator />
        <Alert.Description>Anh Phi Le chưa giao bài cho hôm nay. Bạn có thể nhắn anh Phi Le để được giao bài.</Alert.Description>
      </Alert.Root>}
      {missingToday && planned === false && mode === 'self' && !done && <Panel as="section" className="card" aria-label="Tự tập ngày nghỉ">
        <h3>Tự tập ngày nghỉ</h3>
        <p className="small muted">Hôm nay không có bài được giao. Tập xong thì bấm hoàn thành để tính thêm một buổi trong tuần.</p>
        <ActionButton className="btn pri" loading={extra.isPending} onClick={() => extra.mutate()}>Hoàn thành buổi tự tập</ActionButton>
      </Panel>}

      {feedback && <p className="calendar-toast" role="status">{feedback}</p>}
      <Crew day={selected} today={today} members={roster.data ?? []} userId={userId} />
      {leaderLink && <a className={`card link-card lead-card${openLevels.length ? ' missing' : ''}`} href={`#assign/${selected}`}>
        <div className="grow"><span className="lab">{me.data && ROLE_LABEL[me.data.role]}</span><b>Giao bài · {selected === today ? 'hôm nay' : dayLabel(selected)}</b>
          {planStatus && <span className="small muted">{planStatus}</span>}</div>
        <span className="chev" aria-hidden="true">›</span>
      </a>}
    </div>
  );
}

function SessionIcon({ park }: { park: boolean }) {
  return <span className="session-icon"><Icon name={park ? 'park' : 'home'} /></span>;
}

const CREW_GROUPS = [['park', 'Ở công viên'], ['self', 'Tự tập'], ['none', 'Chưa xác nhận'], ['rest', 'Nghỉ']] as const;

function Crew({ day, today, members, userId }: { day: string; today: string; members: RosterRow[]; userId?: string }) {
  const [open, setOpen] = useState(false);
  const [reminded, setReminded] = useState<string[]>([]);
  const poke = useOnceMutation({ key: (id: string) => id, mutationFn: (id: string) => api.poke(id), onSuccess: (_, id) => setReminded((ids) => [...ids, id]) });
  const groups = CREW_GROUPS.map(([status, label]) => ({ status, label, members: members.filter((m) => m.status === status) })).filter((g) => g.members.length);
  return <Panel as="section" className="card" aria-label="Cả nhóm">
    <ActionButton type="button" className="crew-head" aria-expanded={open} onClick={() => setOpen(!open)}>
      <span className="grow"><b>{day === today ? 'Cả nhóm hôm nay' : `Cả nhóm · ${dayLabel(day)}`}</b>
        <span className="small muted">{groups.map((g) => `${g.members.length} ${g.label.toLocaleLowerCase('vi')}`).join(' · ') || 'Chưa có thành viên'}</span>
      </span><span className="chev" aria-hidden="true">{open ? '−' : '›'}</span>
    </ActionButton>
    {open && groups.map((group) => <div key={group.status}>
      <span className="lab">{group.label} · {group.members.length}</span>
      <div className="calendar-crew">{group.members.map((m) => {
        const person = <><span className={`crew-ring ${m.done ? 'done' : ''}`}><Avatar id={m.userId} name={m.name} /></span>
          <span className="small">{m.userId === userId ? 'Bạn' : m.name}</span></>;
        return group.status === 'none' && day === today && m.userId !== userId
          ? <ActionButton key={m.userId} type="button" className="crew-person" disabled={poke.isPending || reminded.includes(m.userId)}
              onClick={() => poke.mutate(m.userId)}>{person}<span className="small good">{reminded.includes(m.userId) ? 'Đã nhắc' : 'Nhắc'}</span></ActionButton>
          : <span key={m.userId} className="crew-person">{person}</span>;
      })}</div>
    </div>)}
    {poke.error && <p className="err" role="alert">{errorText(poke.error)}</p>}
  </Panel>;
}
