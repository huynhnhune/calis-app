import { useMutation, useQueryClient } from '@tanstack/react-query';
import { comboText, dose } from '@calis/domain';
import { useState } from 'react';
import { api } from '../../shared/api';
import type { Assignment, DayEntry } from '../../shared/api/types';
import { errorText } from '../../shared/labels';

const QUICK_REASONS = ['Đau hoặc chấn thương', 'Thiếu dụng cụ', 'Hết thời gian', 'Quá sức, chưa làm được'];

/** Today's workout: tick or skip (with a reason) every exercise, then complete. */
export function WorkoutCard({ assignment, entry }: { assignment: Assignment; entry: DayEntry | null }) {
  const qc = useQueryClient();
  const [skipping, setSkipping] = useState<number | null>(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const refresh = () => qc.invalidateQueries();
  const onError = (e: unknown) => setError(errorText(e));

  // Optimistic: a tick shows at once; the pending value is dropped once the server state is back (or the call fails).
  const [pending, setPending] = useState<Record<number, boolean>>({});
  const tick = useMutation({
    mutationFn: (v: { i: number; done: boolean }) => api.tick(v.i, v.done),
    onError,
    onSettled: async (_d, _e, v) => {
      await qc.invalidateQueries({ queryKey: ['day'] });
      setPending(({ [v.i]: _, ...rest }) => rest);
    },
  });
  const skip = useMutation({
    mutationFn: (v: { i: number; reason: string }) => api.skip(v.i, v.reason),
    onSuccess: () => { setSkipping(null); setReason(''); return refresh(); }, onError,
  });
  const complete = useMutation({ mutationFn: () => api.completeDay(), onSuccess: refresh, onError });

  const progress = (entry?.progress ?? []).map((p, i) => (i in pending ? { done: pending[i]!, skip: null } : p));
  for (const i of Object.keys(pending).map(Number)) progress[i] ??= { done: pending[i]!, skip: null };
  const done = Boolean(entry?.completedAt);
  const handled = assignment.items.filter((_, i) => progress[i]?.done || progress[i]?.skip).length;
  const skipped = progress.filter((p) => p?.skip).length;
  const all = handled === assignment.items.length;

  return (
    <section className="card" aria-labelledby="workout-title">
      <h3 id="workout-title">Bài hôm nay</h3>
      <ul className="ex-list">
        {assignment.items.map((it, i) => {
          const p = progress[i];
          return (
            <li key={it.position} className={`ex ${p?.done ? 'done' : ''} ${p?.skip ? 'skipped' : ''}`}>
              <label className="ex-main">
                <input type="checkbox" checked={Boolean(p?.done)} disabled={done || Boolean(p?.skip)}
                  aria-label={`Đã tập ${it.name}`} onChange={(e) => { const done = e.target.checked; setPending((p) => ({ ...p, [i]: done })); tick.mutate({ i, done }); }} />
                <span className="ex-name">{it.name}{it.parts && <small>{comboText(it.parts, {})}</small>}</span>
                <span className="dose">{dose(it)}</span>
              </label>
              {!done && !p?.done && !p?.skip && skipping !== i &&
                <button type="button" className="skip-btn" aria-label={`Bỏ qua ${it.name}`} onClick={() => setSkipping(i)}>Bỏ qua</button>}
              {p?.skip && <p className="skip-note">Bỏ qua · {p.skip}</p>}
              {skipping === i && (
                <div className="skip-ed">
                  <div className="chips">
                    {QUICK_REASONS.map((r) => <button key={r} type="button" className="chip" onClick={() => setReason(r)}>{r}</button>)}
                  </div>
                  <label className="field"><span>Lý do bỏ qua</span>
                    <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Lý do khác…" />
                  </label>
                  <div className="row">
                    <button type="button" className="btn pri" disabled={!reason.trim()} onClick={() => skip.mutate({ i, reason: reason.trim() })}>Lưu lý do</button>
                    <button type="button" className="btn" onClick={() => { setSkipping(null); setReason(''); }}>Hủy</button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {assignment.note && (
        <details className="mini-note"><summary>Ghi chú của anh Phi Le</summary><p>{assignment.note}</p></details>
      )}
      {error && <p className="err" role="alert">{error}</p>}
      {!done && (
        <button type="button" className="btn pri block" disabled={!all || complete.isPending} onClick={() => complete.mutate()}>
          {all ? (skipped ? `Hoàn thành (bỏ qua ${skipped} bài)` : 'Hoàn thành buổi tập') : `Hoàn thành · ${handled}/${assignment.items.length}`}
        </button>
      )}
    </section>
  );
}
