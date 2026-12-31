import { Input, Textarea } from '@chakra-ui/react';
import { ActionButton } from '../../shared/ui/ActionButton';
import { Panel } from '../../shared/ui/Panel';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { addDays, dayLabel, weekday, WEEKDAY_SHORT } from '@calis/domain';
import { useState } from 'react';
import { api } from '../../shared/api';
import type { Session } from '../../shared/api/types';
import { errorText, sessionName } from '../../shared/labels';
import { WeekdayPicker } from '../../shared/WeekdayPicker';
import { Avatar } from '../../shared/Avatar';
import { PhotoPicker, PhotoImg } from '../../shared/PhotoParts';
import { useMe } from '../../shared/useMe';
import { answerOptimistically, refreshDay } from '../../shared/refresh';
import { leads } from '../../shared/roles';
import { byVariables, useOnceMutation } from '../../shared/useOnceMutation';

/** Park sessions: the next two weeks, answers, check-in, and cancellation with a reason (leader). */
export function SessionsScreen() {
  const today = api.today();
  const me = useMe();
  const sessions = useQuery({ queryKey: ['sessions', 'list', today], queryFn: () => api.sessions(addDays(today, -56), addDays(today, 13)) });
  const schedule = useQuery({ queryKey: ['schedule'], queryFn: () => api.schedule() });
  const [expanded, setExpanded] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const upcoming = (sessions.data ?? []).filter((s) => s.day >= today);
  const past = (sessions.data ?? []).filter((s) => s.day < today).reverse();
  const leader = leads(me.data?.role);
  const recent = past.filter((s) => !s.cancelledReason).slice(0, 8);
  const attendance = recent.filter((s) => s.checkedIn).length;
  return (
    <div className="screen">
      <header className="sec-h"><h2>Tập chung</h2>
        {leader && <ActionButton type="button" className="btn sm pri" aria-expanded={adding} onClick={() => setAdding(!adding)}>{adding ? 'Đóng' : '+ Thêm buổi'}</ActionButton>}
      </header>
      {recent.length > 0 && <p className="small muted">Bạn đã đi {attendance}/{recent.length} buổi gần nhất{attendance >= 5 && ' · huy hiệu Chiến binh công viên'}</p>}
      {leader ? <ScheduleSettings adding={adding} onClose={() => setAdding(false)} />
        : schedule.data && <p className="small muted">Lịch cố định: <b>{scheduleLabel(schedule.data)}</b></p>}
      {upcoming.length === 0 && sessions.isSuccess && <p className="muted">Chưa có buổi nào sắp tới.</p>}
      {upcoming[0] && <SessionCard s={upcoming[0]} today={today} leader={leader} />}
      {upcoming.length > 1 && <h3 className="muted">Các buổi sau</h3>}
      {upcoming.slice(1).map((s) => expanded === s.id
        ? <SessionCard key={s.id} s={s} today={today} leader={leader} onClose={() => setExpanded(null)} />
        : <SessionRow key={s.id} session={s} onOpen={() => setExpanded(s.id)} />)}
      {past.length > 0 && (
        <details className="fold"><summary>Buổi đã diễn ra ({past.length})</summary>
          <div className="past-sessions">{past.map((s) => <PastSession key={s.id} session={s} />)}</div>
        </details>
      )}
    </div>
  );
}

const scheduleLabel = ({ weekdays, time }: { weekdays: number[]; time: string }) =>
  `${[1, 2, 3, 4, 5, 6, 0].filter((d) => weekdays.includes(d)).map((d) => WEEKDAY_SHORT[d]).join(' · ') || 'Chưa chọn ngày'} · ${time}`;

function SessionDate({ day }: { day: string }) {
  return <span className="session-date"><b>{Number(day.slice(8))}</b><small>{WEEKDAY_SHORT[weekday(day)]}</small></span>;
}

function SessionRow({ session: s, onOpen }: { session: Session; onOpen: () => void }) {
  const qc = useQueryClient();
  const answer = useOnceMutation({ value: byVariables, mutationFn: (going: boolean) => api.answerSession(s.id, going),
    onMutate: (going) => answerOptimistically(qc, s.id, going), onError: (_, __, undo) => undo?.(), onSettled: () => refreshDay(qc) });
  return <Panel as="article" className="card">
    <div className="session-row">
      <ActionButton type="button" className="session-summary" aria-label={`Xem chi tiết ${s.title} · ${dayLabel(s.day)}`} onClick={onOpen}>
        <SessionDate day={s.day} /><span className="grow"><b>{sessionName(s.title) ?? s.startTime}</b>
          <span className="small muted">{[sessionName(s.title) && s.startTime, s.cancelledReason ? s.cancelledReason
            : s.going.length ? `${s.going.length} người sẽ đến` : 'Chưa ai đăng ký', s.kind === 'extra' && 'buổi thêm'].filter(Boolean).join(' · ')}</span></span>
      </ActionButton>
      {s.cancelledReason ? <span className="pill warn">Đã hủy</span>
        : <ActionButton type="button" className={`btn sm ${s.myAnswer === true ? 'pri' : ''}`} aria-pressed={s.myAnswer === true}
            onClick={() => answer.mutate(s.myAnswer !== true)}>{s.myAnswer === true ? 'Đã tham gia' : 'Tham gia'}</ActionButton>}
    </div>
    {answer.error && <p className="err" role="alert">{errorText(answer.error)}</p>}
  </Panel>;
}

function PastSession({ session: s }: { session: Session }) {
  const [open, setOpen] = useState(false);
  const attended = s.checkedInMembers ?? [];
  const results = useQuery({ queryKey: ['session-results', s.id], queryFn: () => api.sessionResults(s.id), enabled: open });
  return <Panel as="article" className="card">
    <ActionButton type="button" className="session-summary" aria-expanded={open} onClick={() => setOpen(!open)}>
      <SessionDate day={s.day} /><span className="grow"><b>{sessionName(s.title) ?? s.startTime}</b>
        <span className="small muted">{s.cancelledReason ? 'Đã hủy' : `${attended.length} người tham gia${s.checkedIn ? ' · bạn đã tập' : ''}`}</span></span>
      <span className="chev" aria-hidden="true">{open ? '−' : '›'}</span>
    </ActionButton>
    {open && <>{s.cancelledReason && <p className="small">{s.cancelledReason}</p>}
      {s.plan && <p className="small">{s.plan}</p>}
      {!s.cancelledReason && <span className="lab">Người tham gia</span>}
      {!s.cancelledReason && attended.length === 0 && <p className="small">Không có ai check-in.</p>}
      {results.isPending && attended.length > 0 && <p className="small muted">Đang tải kết quả…</p>}
      {results.error && <p className="err" role="alert">{errorText(results.error)}</p>}
      {results.data?.map((result) => <div key={result.userId}>
        <b>{result.name}</b>
        {result.snapshot ? <ul className="plain">{result.snapshot.items.map((item, index) => <li className="small" key={item.position}>
          {item.name}{result.snapshot?.progress[index]?.skip && ` · Bỏ qua: ${result.snapshot.progress[index]?.skip}`}</li>)}</ul>
          : <p className="small muted">Chưa ghi nhận bài tập.</p>}
      </div>)}
      <SessionPhotos id={s.id} /></>}
  </Panel>;
}

function SessionPhotos({ id }: { id: string }) {
  const album = useQuery({ queryKey: ['album'], queryFn: () => api.album() });
  const photos = (album.data ?? []).filter((p) => p.sessionId === id);
  if (!photos.length) return null;
  return <div className="session-photos">{photos.map((p) =>
    <PhotoImg key={p.id} kind={p.kind} path={p.path} alt={p.caption || `Ảnh của ${p.ownerName}`} />)}</div>;
}

function SessionCard({ s, today, leader, onClose }: { s: Session; today: string; leader: boolean; onClose?: () => void }) {
  const qc = useQueryClient();
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const opts = { onSuccess: () => { setError(''); return qc.invalidateQueries(); }, onError: (e: unknown) => setError(errorText(e)) };
  const answer = useOnceMutation({ value: byVariables, mutationFn: (going: boolean) => api.answerSession(s.id, going),
    onMutate: (going) => { setError(''); return answerOptimistically(qc, s.id, going); },
    onError: (e, _, undo) => { undo?.(); setError(errorText(e)); }, onSettled: () => refreshDay(qc) });
  const checkIn = useOnceMutation({ mutationFn: () => api.checkIn(s.id), onSuccess: () => { setError(''); return refreshDay(qc); }, onError: opts.onError });
  const cancel = useOnceMutation({ mutationFn: () => api.cancelSession(s.id, reason.trim()), ...opts, onSuccess: () => { setCancelling(false); return qc.invalidateQueries(); } });
  const restore = useOnceMutation({ mutationFn: () => api.restoreSession(s.id), ...opts });
  const [added, setAdded] = useState(0);
  const addPhoto = useOnceMutation({ mutationFn: (f: File) => api.uploadPhoto('session', f, '', s.id), ...opts,
    onSuccess: () => { setAdded((n) => n + 1); setError(''); return qc.invalidateQueries({ queryKey: ['album'] }); } });

  return (
    <Panel as="article" className={`card ${s.cancelledReason ? 'cancelled' : ''}`}>
      <div className="when"><b className="num">{s.startTime}</b><span className="muted">{s.day === today ? 'Hôm nay' : dayLabel(s.day)}</span>
        {!s.cancelledReason && <span className="pill">{s.kind === 'extra' ? 'Buổi thêm' : 'Cố định'}</span>}
        {s.cancelledReason && <span className="pill warn">Đã hủy</span>}</div>
      {sessionName(s.title) && <h3>{s.title}</h3>}
      {s.place && <p className="small">{s.place}</p>}
      {s.cancelledReason ? (
        <>
          <p className="small"><b>Lý do: </b>{s.cancelledReason}</p>
          {leader && <ActionButton type="button" className="btn" onClick={() => restore.mutate()}>Khôi phục</ActionButton>}
        </>
      ) : (
        <>
          {s.plan && <p className="small">{s.plan}</p>}
          <div className="row"><span className="stack">{s.going.slice(0, 6).map((g) =>
            <Avatar key={g.userId} id={g.userId} name={g.name} size="sm" />)}</span>
            <span className="small muted">{attendanceLine(s)}</span></div>
          {!s.checkedIn && <div className="seg" role="group" aria-label="Bạn có đi không">
            <ActionButton type="button" aria-pressed={s.myAnswer === true} onClick={() => answer.mutate(true)}>Tham gia</ActionButton>
            <ActionButton type="button" aria-pressed={s.myAnswer === false} onClick={() => answer.mutate(false)}>Không</ActionButton>
          </div>}
          <SessionPhotos id={s.id} />
          {s.day === today && !s.checkedIn && <ActionButton type="button" className="btn flame block" onClick={() => checkIn.mutate()}>Check-in</ActionButton>}
          {s.checkedIn && (
            <div className="row">
              <p className="small good grow">Đã check-in{added ? ` · đã thêm ${added} ảnh` : ''}</p>
              <PhotoPicker label={addPhoto.isPending ? 'Đang tải lên…' : 'Thêm ảnh buổi tập'} onPick={(f) => addPhoto.mutate(f)} disabled={addPhoto.isPending} className="btn ghost" />
            </div>
          )}
          {leader && !cancelling && <ActionButton type="button" className="btn ghost danger back" onClick={() => setCancelling(true)}>Hủy buổi</ActionButton>}
          {leader && cancelling && (
            <div className="cancel-ed">
              <div className="chips">{['Trời mưa', 'Công viên đóng cửa do có sự kiện', 'Trưởng nhóm bận đột xuất', 'Ngày lễ'].map((r) =>
                <ActionButton key={r} type="button" className="chip" aria-pressed={reason === r} onClick={() => setReason(r)}>{r}</ActionButton>)}</div>
              <label className="field"><span>Lý do hủy</span>
                <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Trời mưa, công viên đóng cửa…" /></label>
              <div className="row">
                <ActionButton type="button" className="btn danger" disabled={!reason.trim()} onClick={() => cancel.mutate()}>Xác nhận hủy</ActionButton>
                <ActionButton type="button" className="btn" onClick={() => setCancelling(false)}>Thôi</ActionButton>
              </div>
            </div>
          )}
        </>
      )}
      {error && <p className="err" role="alert">{error}</p>}
      {onClose && <ActionButton type="button" className="btn ghost sm" onClick={onClose}>Thu gọn</ActionButton>}
    </Panel>
  );
}

/** Each member is counted once: checked in, else going, else not going. */
function attendanceLine(s: Session) {
  const checkedIn = s.checkedInMembers ?? [];
  const going = s.going.filter((g) => !checkedIn.some((c) => c.userId === g.userId)).length;
  return [`${going} sẽ đến`, s.declinedCount ? `${s.declinedCount} không đến` : null,
    checkedIn.length ? `${checkedIn.length} đã check-in` : null].filter(Boolean).join(' · ');
}

/** Leader: the fixed weekly schedule and extra sessions. */
function ScheduleSettings({ adding, onClose }: { adding: boolean; onClose: () => void }) {
  const today = api.today();
  const qc = useQueryClient();
  const schedule = useQuery({ queryKey: ['schedule'], queryFn: () => api.schedule() });
  const [edit, setEdit] = useState<{ weekdays: number[]; time: string } | null>(null);
  const [draft, setExtra] = useState<{ title: string; day: string; time: string; plan: string; place: string } | null>(null);
  const extra = draft ?? { title: '', day: addDays(today, 2), time: '05:30', plan: '', place: '' };
  const [error, setError] = useState('');
  const onError = (e: unknown) => setError(errorText(e));
  const saveSchedule = useOnceMutation({
    mutationFn: (v: { weekdays: number[]; time: string }) => api.setSchedule(v.weekdays, v.time),
    onSuccess: () => { setEdit(null); setError(''); return qc.invalidateQueries(); }, onError,
  });
  const add = useOnceMutation({
    mutationFn: (v: { title: string; day: string; time: string; plan: string; place: string }) => api.addSession({ ...v, title: v.title.trim(), plan: v.plan.trim(), place: v.place.trim() }),
    onSuccess: () => { setExtra(null); setError(''); onClose(); return qc.invalidateQueries(); }, onError,
  });
  const s = schedule.data;
  return (
    <><Panel as="section" className="card" aria-label="Cài đặt lịch">
      <ActionButton type="button" className="fold-toggle" aria-expanded={!!edit} onClick={() => setEdit(edit ? null : s ? { ...s } : null)}>
        <span>Lịch cố định hằng tuần: {s ? scheduleLabel(s) : '…'}</span></ActionButton>
      {edit && (
        <div className="editor sched-edit">
          <WeekdayPicker value={edit.weekdays} onChange={(weekdays) => setEdit({ ...edit, weekdays })} />
          <label className="field"><span>Giờ tập</span>
            <Input type="time" value={edit.time} onChange={(e) => setEdit({ ...edit, time: e.target.value })} /></label>
          <p className="small muted">App tự tạo buổi tập cho 2 tuần tới. Cần thêm buổi khác thì bấm "+ Thêm buổi".</p>
          <div className="row">
            <ActionButton type="button" className="btn pri" disabled={edit.weekdays.length === 0 || !edit.time || saveSchedule.isPending}
              onClick={() => saveSchedule.mutate(edit)}>Lưu lịch cố định</ActionButton>
            <ActionButton type="button" className="btn" onClick={() => setEdit(null)}>Hủy</ActionButton>
          </div>
        </div>
      )}
      {error && !adding && <p className="err" role="alert">{error}</p>}
      </Panel>
      {adding && (
        <form className="card" onSubmit={(e) => { e.preventDefault(); if (extra.title.trim() && extra.day >= today && !add.isPending) add.mutate(extra); }}>
          <h3>Thêm buổi tập</h3>
          <p className="small muted">Buổi thêm ngoài lịch cố định, ví dụ buổi test chỉ số hay buổi cuối tuần.</p>
          <label className="field"><span>Tên buổi</span>
            <Input required value={extra.title} onChange={(e) => setExtra({ ...extra, title: e.target.value })} placeholder="VD: Leg day + pistol squat" /></label>
          <div className="profile-metric-form">
            <label className="field"><span>Ngày</span>
              <Input type="date" min={today} required value={extra.day} onChange={(e) => setExtra({ ...extra, day: e.target.value })} /></label>
            <label className="field"><span>Giờ</span>
              <Input type="time" required value={extra.time} onChange={(e) => setExtra({ ...extra, time: e.target.value })} /></label>
          </div>
          <label className="field"><span>Địa điểm</span>
            <Input value={extra.place} onChange={(e) => setExtra({ ...extra, place: e.target.value })} placeholder="Công viên Lê Văn Tám" /></label>
          <label className="field"><span>Giáo án</span>
            <Textarea placeholder="Bài tập, đồ cần mang…" value={extra.plan} onChange={(e) => setExtra({ ...extra, plan: e.target.value })} /></label>
          {error && <p className="err" role="alert">{error}</p>}
          <ActionButton type="submit" className="btn pri" disabled={add.isPending}>Thêm buổi và báo cả nhóm</ActionButton>
        </form>
      )}
    </>
  );
}
