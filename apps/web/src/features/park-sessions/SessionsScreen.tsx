import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { addDays, dayLabel } from '@calis/domain';
import { useState } from 'react';
import { api } from '../../shared/api';
import type { Session } from '../../shared/api/types';
import { errorText, WEEKDAY_FULL } from '../../shared/labels';
import { WeekdayPicker } from '../../shared/WeekdayPicker';
import { PhotoPicker } from '../../shared/PhotoParts';
import { useMe } from '../../shared/useMe';

/** Park sessions: the next two weeks, answers, check-in, and cancellation with a reason (leader). */
export function SessionsScreen() {
  const today = api.today();
  const me = useMe();
  const sessions = useQuery({ queryKey: ['sessions', 'list', today], queryFn: () => api.sessions(addDays(today, -14), addDays(today, 13)) });
  const upcoming = (sessions.data ?? []).filter((s) => s.day >= today);
  const past = (sessions.data ?? []).filter((s) => s.day < today).reverse();
  const leader = me.data?.role === 'leader';
  return (
    <div className="screen">
      <header className="screen-head"><h2>Tập chung</h2></header>
      {leader && <ScheduleSettings />}
      {upcoming.length === 0 && sessions.isSuccess && <p className="muted">Chưa có buổi nào sắp tới.</p>}
      {upcoming.map((s) => <SessionCard key={s.id} s={s} today={today} leader={leader} />)}
      {past.length > 0 && (
        <details className="fold"><summary>Buổi đã diễn ra ({past.length})</summary>
          {past.map((s) => <p key={s.id} className="small">{dayLabel(s.day)} · {s.title} · {s.going.length} người</p>)}
        </details>
      )}
    </div>
  );
}

function SessionCard({ s, today, leader }: { s: Session; today: string; leader: boolean }) {
  const qc = useQueryClient();
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const opts = { onSuccess: () => qc.invalidateQueries(), onError: (e: unknown) => setError(errorText(e)) };
  const answer = useMutation({ mutationFn: (going: boolean) => api.answerSession(s.id, going), ...opts });
  const checkIn = useMutation({ mutationFn: () => api.checkIn(s.id), ...opts });
  const cancel = useMutation({ mutationFn: () => api.cancelSession(s.id, reason.trim()), ...opts, onSuccess: () => { setCancelling(false); return qc.invalidateQueries(); } });
  const restore = useMutation({ mutationFn: () => api.restoreSession(s.id), ...opts });
  const [added, setAdded] = useState(0);
  const addPhoto = useMutation({ mutationFn: (f: File) => api.uploadPhoto('session', f, '', s.id), ...opts,
    onSuccess: () => { setAdded((n) => n + 1); setError(''); return qc.invalidateQueries({ queryKey: ['album'] }); } });

  return (
    <article className={`card ${s.cancelledReason ? 'cancelled' : ''}`}>
      <div className="when"><b className="num">{s.startTime}</b><span className="muted">{s.day === today ? 'Hôm nay' : dayLabel(s.day)}</span>
        {s.kind === 'extra' && <span className="pill">Buổi thêm</span>}
        {s.cancelledReason && <span className="pill warn">Đã hủy</span>}</div>
      <h3>{s.title}</h3>
      {s.place && <p className="small">{s.place}</p>}
      {s.cancelledReason ? (
        <>
          <p className="small"><b>Lý do: </b>{s.cancelledReason}</p>
          {leader && <button type="button" className="btn" onClick={() => restore.mutate()}>Khôi phục</button>}
        </>
      ) : (
        <>
          <p className="small muted">{s.going.length ? `${s.going.length} người sẽ tập: ${s.going.map((g) => g.name).join(', ')}` : 'Chưa ai đăng ký'}</p>
          <div className="seg" role="group" aria-label="Bạn có đi không">
            <button type="button" aria-pressed={s.myAnswer === true} onClick={() => answer.mutate(true)}>Tham gia</button>
            <button type="button" aria-pressed={s.myAnswer === false} onClick={() => answer.mutate(false)}>Không</button>
          </div>
          {s.day === today && !s.checkedIn && <button type="button" className="btn flame block" onClick={() => checkIn.mutate()}>Check-in</button>}
          {s.checkedIn && (
            <div className="row">
              <p className="small good grow">Đã check-in{added ? ` · đã thêm ${added} ảnh` : ''}</p>
              <PhotoPicker label={addPhoto.isPending ? 'Đang tải lên…' : 'Thêm ảnh buổi tập'} onPick={(f) => addPhoto.mutate(f)} disabled={addPhoto.isPending} className="btn ghost" />
            </div>
          )}
          {leader && !cancelling && <button type="button" className="btn ghost danger" onClick={() => setCancelling(true)}>Hủy buổi</button>}
          {leader && cancelling && (
            <div className="cancel-ed">
              <label className="field"><span>Lý do hủy</span>
                <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Trời mưa, công viên đóng cửa…" /></label>
              <div className="row">
                <button type="button" className="btn danger" disabled={!reason.trim()} onClick={() => cancel.mutate()}>Xác nhận hủy</button>
                <button type="button" className="btn" onClick={() => setCancelling(false)}>Thôi</button>
              </div>
            </div>
          )}
        </>
      )}
      {error && <p className="err" role="alert">{error}</p>}
    </article>
  );
}

/** Leader: the fixed weekly schedule and extra sessions. */
function ScheduleSettings() {
  const today = api.today();
  const qc = useQueryClient();
  const schedule = useQuery({ queryKey: ['schedule'], queryFn: () => api.schedule() });
  const [edit, setEdit] = useState<{ weekdays: number[]; time: string } | null>(null);
  const [extra, setExtra] = useState<{ title: string; day: string; time: string; plan: string } | null>(null);
  const [error, setError] = useState('');
  const onError = (e: unknown) => setError(errorText(e));
  const saveSchedule = useMutation({
    mutationFn: (v: { weekdays: number[]; time: string }) => api.setSchedule(v.weekdays, v.time),
    onSuccess: () => { setEdit(null); setError(''); return qc.invalidateQueries(); }, onError,
  });
  const add = useMutation({
    mutationFn: (v: { title: string; day: string; time: string; plan: string }) => api.addSession({ ...v, title: v.title.trim(), plan: v.plan.trim(), place: '' }),
    onSuccess: () => { setExtra(null); setError(''); return qc.invalidateQueries(); }, onError,
  });
  const s = schedule.data;
  const summary = s ? `${[1, 2, 3, 4, 5, 6, 0].filter((d) => s.weekdays.includes(d)).map((d) => WEEKDAY_FULL[d]).join(', ')} · ${s.time}` : '';

  return (
    <section className="card" aria-label="Cài đặt lịch">
      {!edit && (
        <button type="button" className="disclose" onClick={() => s && setEdit({ ...s })}>
          <span>Lịch cố định: {summary}</span><span aria-hidden="true">›</span></button>
      )}
      {edit && (
        <div className="editor">
          <WeekdayPicker value={edit.weekdays} onChange={(weekdays) => setEdit({ ...edit, weekdays })} />
          <label className="field"><span>Giờ bắt đầu</span>
            <input type="time" value={edit.time} onChange={(e) => setEdit({ ...edit, time: e.target.value })} /></label>
          <div className="row">
            <button type="button" className="btn pri" disabled={edit.weekdays.length === 0 || !edit.time || saveSchedule.isPending}
              onClick={() => saveSchedule.mutate(edit)}>Lưu lịch cố định</button>
            <button type="button" className="btn" onClick={() => setEdit(null)}>Hủy</button>
          </div>
        </div>
      )}
      {!extra && <button type="button" className="btn ghost" onClick={() => setExtra({ title: '', day: addDays(today, 1), time: s?.time ?? '18:00', plan: '' })}>+ Thêm buổi</button>}
      {extra && (
        <div className="editor">
          <label className="field"><span>Tên buổi</span>
            <input value={extra.title} onChange={(e) => setExtra({ ...extra, title: e.target.value })} placeholder="Test chỉ số, buổi bù…" /></label>
          <div className="row">
            <label className="field"><span>Ngày</span>
              <input type="date" min={today} value={extra.day} onChange={(e) => setExtra({ ...extra, day: e.target.value })} /></label>
            <label className="field"><span>Giờ</span>
              <input type="time" value={extra.time} onChange={(e) => setExtra({ ...extra, time: e.target.value })} /></label>
          </div>
          <label className="field"><span>Kế hoạch (không bắt buộc)</span>
            <textarea value={extra.plan} onChange={(e) => setExtra({ ...extra, plan: e.target.value })} /></label>
          <div className="row">
            <button type="button" className="btn pri" disabled={!extra.title.trim() || !extra.day || !extra.time || extra.day < today || add.isPending}
              onClick={() => add.mutate(extra)}>Thêm buổi và báo cả nhóm</button>
            <button type="button" className="btn" onClick={() => setExtra(null)}>Hủy</button>
          </div>
        </div>
      )}
      {error && <p className="err" role="alert">{error}</p>}
    </section>
  );
}
