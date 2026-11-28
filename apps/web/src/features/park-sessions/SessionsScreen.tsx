import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { addDays, dayLabel } from '@calis/domain';
import { useState } from 'react';
import { api } from '../../shared/api';
import type { Session } from '../../shared/api/types';
import { errorText } from '../../shared/labels';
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
          {s.checkedIn && <p className="small good">Đã check-in</p>}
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
