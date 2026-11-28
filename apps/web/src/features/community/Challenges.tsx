import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { addDays, dayLabel } from '@calis/domain';
import { useState } from 'react';
import { api } from '../../shared/api';
import type { Challenge, ChallengeType, NewChallenge } from '../../shared/api/types';
import { errorText } from '../../shared/labels';
import { PhotoImg, PhotoPicker } from '../../shared/PhotoParts';
import { useMe } from '../../shared/useMe';

const TYPE_NAME: Record<ChallengeType, string> = {
  commit: 'Cam kết (tỉ lệ tối thiểu, ảnh trước/sau)', total: 'Tổng số rep', progress: 'Tiến bộ (%)', consistency: 'Chăm chỉ (số ngày)',
};

export function Challenges() {
  const me = useMe();
  const list = useQuery({ queryKey: ['challenges'], queryFn: () => api.challenges() });
  const [creating, setCreating] = useState(false);
  const leader = me.data?.role === 'leader';
  return (
    <>
      {leader && !creating && <button type="button" className="btn ghost" onClick={() => setCreating(true)}>+ Tạo challenge</button>}
      {creating && <ChallengeForm onDone={() => setCreating(false)} />}
      {list.isSuccess && list.data.length === 0 && <p className="muted">Chưa có challenge nào.</p>}
      {(list.data ?? []).map((c) => <ChallengeCard key={c.id} c={c} />)}
    </>
  );
}

function ChallengeCard({ c }: { c: Challenge }) {
  const today = api.today();
  const qc = useQueryClient();
  const [before, setBefore] = useState<File | null>(null);
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const opts = { onSuccess: () => { setError(''); return qc.invalidateQueries({ queryKey: ['challenges'] }); }, onError: (e: unknown) => setError(errorText(e)) };
  const join = useMutation({
    mutationFn: async () => api.joinChallenge(c.id, c.type === 'commit' && before ? await api.uploadPhoto('challenge_before', before, '', null) : null),
    ...opts,
  });
  const log = useMutation({ mutationFn: (v: number) => api.logChallenge(c.id, v), ...opts, onSuccess: () => { setValue(''); return opts.onSuccess(); } });
  const after = useMutation({ mutationFn: async (f: File) => api.setAfterPhoto(c.id, await api.uploadPhoto('challenge_after', f, '', null)), ...opts });

  const running = today >= c.startDay && today <= c.endDay;
  const ended = today > c.endDay;
  const commit = c.type === 'commit';
  const afterOpen = commit && c.joined && today >= addDays(c.endDay, -2) && !c.myAfterPhoto;
  const p = c.progress;

  return (
    <article className="card">
      <h3>{c.name}</h3>
      <p className="small muted">{dayLabel(c.startDay)} – {dayLabel(c.endDay)} · {c.participants} người tham gia{c.myRank ? ` · bạn hạng ${c.myRank}` : ''}</p>
      {c.penalty && <p className="small">Hình phạt nếu không đạt: {c.penalty}</p>}

      {p && (
        <>
          <div className="bar"><i style={{ width: `${(p.done / p.total) * 100}%` }} /></div>
          <p className="small"><b>{`${p.done}/${p.need} ngày`}</b> cần đạt · còn {p.daysLeft} ngày</p>
          {ended ? <p className={`small ${p.passed ? 'good' : 'warn'}`}>{p.passed ? 'Bạn đã đạt mức tối thiểu.' : `Chưa đạt. Hình phạt: ${c.penalty}`}</p>
            : !p.possible && <p className="small warn">Không còn đủ ngày để đạt mức tối thiểu. Hình phạt: {c.penalty}</p>}
        </>
      )}

      {!c.joined && !ended && (
        <div className="editor">
          {commit && <PhotoPicker label={before ? `Ảnh trước: ${before.name}` : 'Ảnh trước · chỉ bạn và anh Phi Le xem'} onPick={setBefore} className="btn ghost" />}
          <button type="button" className="btn pri" disabled={(commit && !before) || join.isPending} onClick={() => join.mutate()}>
            {join.isPending ? 'Đang gửi…' : 'Tham gia challenge'}</button>
        </div>
      )}

      {c.joined && running && (c.type === 'commit' || c.type === 'consistency') && (
        c.checkedToday ? <p className="small good">Hôm nay đã check-in</p>
          : <button type="button" className="btn flame block" disabled={log.isPending} onClick={() => log.mutate(1)}>Check-in hôm nay</button>
      )}
      {c.joined && running && (c.type === 'total' || c.type === 'progress') && (
        <div className="row">
          <label className="field grow"><span>{c.type === 'total' ? 'Số hôm nay' : 'Kết quả mới'}</span>
            <input type="number" inputMode="numeric" min={0} value={value} onChange={(e) => setValue(e.target.value)} /></label>
          <button type="button" className="btn pri" disabled={!(Number(value) > 0) || log.isPending} onClick={() => log.mutate(Number(value))}>Ghi</button>
        </div>
      )}

      {commit && c.joined && (c.myBeforePhoto || c.myAfterPhoto) && (
        <div className="row">
          {c.myBeforePhoto && <PhotoImg kind="challenge_before" path={c.myBeforePhoto} alt="Ảnh trước của bạn" className="thumb" />}
          {c.myAfterPhoto && <PhotoImg kind="challenge_after" path={c.myAfterPhoto} alt="Ảnh sau của bạn" className="thumb" />}
        </div>
      )}
      {afterOpen && <PhotoPicker label={after.isPending ? 'Đang gửi…' : 'Ảnh sau · gửi trong 3 ngày cuối'} onPick={(f) => after.mutate(f)} disabled={after.isPending} />}
      {error && <p className="err" role="alert">{error}</p>}
    </article>
  );
}

function ChallengeForm({ onDone }: { onDone: () => void }) {
  const today = api.today();
  const qc = useQueryClient();
  const [f, setF] = useState({ name: '', type: 'commit' as ChallengeType, startDay: addDays(today, 1), endDay: addDays(today, 30), minPct: 75, penalty: '', target: '' });
  const [error, setError] = useState('');
  const set = (patch: Partial<typeof f>) => setF((v) => ({ ...v, ...patch }));
  const create = useMutation({
    mutationFn: () => {
      const c: NewChallenge = {
        name: f.name.trim(), type: f.type, startDay: f.startDay, endDay: f.endDay,
        minRate: f.type === 'commit' ? f.minPct / 100 : null, penalty: f.penalty.trim(),
        target: f.type === 'total' && f.target ? Number(f.target) : null, exerciseId: null,
      };
      return api.createChallenge(c);
    },
    onSuccess: () => { onDone(); return qc.invalidateQueries({ queryKey: ['challenges'] }); },
    onError: (e) => setError(errorText(e)),
  });
  const valid = f.name.trim() && f.startDay && f.endDay >= f.startDay && (f.type !== 'commit' || (f.minPct > 0 && f.minPct <= 100));
  return (
    <section className="card editor" aria-label="Tạo challenge">
      <label className="field"><span>Tên challenge</span><input value={f.name} onChange={(e) => set({ name: e.target.value })} /></label>
      <label className="field"><span>Loại</span>
        <select value={f.type} onChange={(e) => set({ type: e.target.value as ChallengeType })}>
          {(Object.keys(TYPE_NAME) as ChallengeType[]).map((t) => <option key={t} value={t}>{TYPE_NAME[t]}</option>)}
        </select></label>
      <div className="row">
        <label className="field grow"><span>Bắt đầu</span><input type="date" value={f.startDay} onChange={(e) => set({ startDay: e.target.value })} /></label>
        <label className="field grow"><span>Kết thúc</span><input type="date" value={f.endDay} min={f.startDay} onChange={(e) => set({ endDay: e.target.value })} /></label>
      </div>
      {f.type === 'commit' && (
        <>
          <label className="field"><span>Tỉ lệ tối thiểu (%)</span>
            <input type="number" inputMode="numeric" min={1} max={100} value={f.minPct || ''} onChange={(e) => set({ minPct: Number(e.target.value) })} /></label>
          <label className="field"><span>Hình phạt</span><input value={f.penalty} onChange={(e) => set({ penalty: e.target.value })} placeholder="Ví dụ: chạy 5 km" /></label>
        </>
      )}
      {f.type === 'total' && (
        <label className="field"><span>Mục tiêu (tổng rep)</span>
          <input type="number" inputMode="numeric" min={1} value={f.target} onChange={(e) => set({ target: e.target.value })} /></label>
      )}
      {error && <p className="err" role="alert">{error}</p>}
      <div className="row">
        <button type="button" className="btn pri" disabled={!valid || create.isPending} onClick={() => create.mutate()}>Tạo challenge</button>
        <button type="button" className="btn" onClick={onDone}>Hủy</button>
      </div>
    </section>
  );
}
