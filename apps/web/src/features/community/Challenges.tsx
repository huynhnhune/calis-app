import { Select } from '../../shared/ui/Select';
import { Input, Textarea } from '@chakra-ui/react';
import { Progress } from '@chakra-ui/react';
import { StatusBadge } from '../../shared/ui/StatusBadge';
import { ActionButton } from '../../shared/ui/ActionButton';
import { Panel } from '../../shared/ui/Panel';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { addDays, dayLabel, dose } from '@calis/domain';
import { useRef, useState } from 'react';
import { api } from '../../shared/api';
import type { Challenge, ChallengeType, NewChallenge } from '../../shared/api/types';
import { Avatar } from '../../shared/Avatar';
import { errorText, SECTION_NAME } from '../../shared/labels';
import { PhotoImg, PhotoPicker } from '../../shared/PhotoParts';
import { ConfirmDialog } from '../../shared/ui/ConfirmDialog';
import { useMe } from '../../shared/useMe';
import { leads } from '../../shared/roles';
import { CheckinGrid } from './CheckinGrid';
import { ChallengeLeadControls } from './ChallengeLeadControls';
import { CHALLENGE_TYPE_NAME, challengeStatus, entryLimitError, isCancelled, targetAboveDays, type ChallengeStatus } from './challengeState';

/** The kind pill on a challenge page; the commitment's minimum is spelled out once, under "Yêu cầu". */
const TYPE_SHORT: Record<ChallengeType, string> = { commit: 'Cam kết', total: 'Tổng số rep', progress: 'Tiến bộ (%)', consistency: 'Chăm chỉ (số ngày)' };

/** Whole days from a to b (ISO dates). */
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);
const ddmm = (day: string) => `${day.slice(8, 10)}/${day.slice(5, 7)}`;

/** The challenge list (live, upcoming, ended folded away); a row opens that challenge in place of the list. */
export function Challenges({ open, onOpen }: { open: string | null; onOpen: (id: string | null) => void }) {
  const me = useMe();
  const today = api.today();
  const list = useQuery({ queryKey: ['challenges'], queryFn: () => api.challenges() });
  const roster = useQuery({ queryKey: ['roster', today], queryFn: () => api.roster(today) });
  const [creating, setCreating] = useState(false);
  const leader = leads(me.data?.role);
  const all = list.data ?? [];
  const current = open ? all.find((c) => c.id === open) : undefined;
  if (current) {
    return (
      <>
        <ActionButton type="button" className="btn ghost back" onClick={() => onOpen(null)}>← Tất cả challenge</ActionButton>
        <ChallengeCard c={current} onDeleted={() => onOpen(null)} />
      </>
    );
  }
  const groupSize = roster.data?.length ?? 0;
  const by = (s: ChallengeStatus) => all.filter((c) => challengeStatus(c, today) === s);
  const row = (c: Challenge) => <ChallengeRow key={c.id} c={c} today={today} groupSize={groupSize} onOpen={() => onOpen(c.id)} />;
  const soon = by('soon');
  const done = by('done');
  return (
    <>
      {leader && <ActionButton type="button" className={`btn block ${creating ? '' : 'pri'}`} onClick={() => setCreating(!creating)}>{creating ? 'Đóng' : '+ Tạo challenge'}</ActionButton>}
      {creating && <ChallengeForm onDone={() => setCreating(false)} />}
      {list.isSuccess && all.length === 0 && <p className="muted small center">Chưa có challenge nào.</p>}
      {by('live').map(row)}
      {soon.length > 0 && <><h3 className="muted">Sắp tới</h3>{soon.map(row)}</>}
      {done.length > 0 && (
        <details className="fold"><summary>{`Đã kết thúc (${done.length})`}</summary><div className="screen">{done.map(row)}</div></details>
      )}
    </>
  );
}

function ChallengeRow({ c, today, groupSize, onOpen }: { c: Challenge; today: string; groupSize: number; onOpen: () => void }) {
  const st = challengeStatus(c, today);
  const when = isCancelled(c) ? 'Đã hủy' : st === 'live' ? `Còn ${daysBetween(today, c.endDay)} ngày` : st === 'soon' ? `Bắt đầu ${ddmm(c.startDay)}` : 'Đã kết thúc';
  const info = [`${c.participants}${groupSize ? `/${groupSize}` : ''} tham gia`];
  if (c.type === 'commit' && c.minRate) info.push(`cần ≥ ${Math.round(c.minRate * 100)}% số ngày`);
  if (st !== 'soon' && c.myRank) info.push(`bạn hạng ${c.myRank}`);
  return (
    <ActionButton type="button" className="card ch" onClick={onOpen}>
      <span className="sec-h"><b className="ch-n">{c.name}</b><StatusBadge className={`pill ${st === 'live' ? 'good' : st === 'soon' ? 'acc' : ''}`}>{when}</StatusBadge></span>
      <span className="small muted">{info.join(' · ')}</span>
      {Boolean(c.teamTarget) && <span className="small muted">Cả nhóm: {c.teamTotal ?? 0}/{c.teamTarget}</span>}
      {c.progress && st === 'live' && <span className="bar"><i style={{ width: `${(c.progress.done / c.progress.total) * 100}%` }} /></span>}
    </ActionButton>
  );
}

function ChallengeCard({ c, onDeleted }: { c: Challenge; onDeleted: () => void }) {
  const me = useMe();
  const today = api.today();
  const qc = useQueryClient();
  const [before, setBefore] = useState<File | null>(null);
  const [value, setValue] = useState('');
  const limitError = entryLimitError(value);
  const [error, setError] = useState('');
  const opts = { onSuccess: () => { setError(''); return qc.invalidateQueries({ queryKey: ['challenges'] }); }, onError: (e: unknown) => setError(errorText(e)) };
  const join = useMutation({
    mutationFn: async () => api.joinChallenge(c.id, c.type === 'commit' && before ? await api.uploadPhoto('challenge_before', before, '', null) : null),
    ...opts,
  });
  const [leaving, setLeaving] = useState(false);
  const leaveOnce = useRef(false);
  const leave = useMutation({ mutationFn: () => api.leaveChallenge(c.id),
    onSuccess: () => { setLeaving(false); return qc.invalidateQueries({ queryKey: ['challenges'] }); } });
  const confirmLeave = () => {
    if (leaveOnce.current) return;
    leaveOnce.current = true;
    leave.mutate(undefined, { onSettled: () => { leaveOnce.current = false; } });
  };
  const closeLeave = () => { setLeaving(false); leave.reset(); };
  const log = useMutation({ mutationFn: (v: number) => api.logChallenge(c.id, v), ...opts, onSuccess: () => { setValue(''); return opts.onSuccess(); } });
  const after = useMutation({ mutationFn: async (f: File) => api.setAfterPhoto(c.id, await api.uploadPhoto('challenge_after', f, '', null)), ...opts });

  const cancelled = isCancelled(c);
  const running = !cancelled && today >= c.startDay && today <= c.endDay;
  const ended = !cancelled && today > c.endDay;
  const commit = c.type === 'commit';
  const afterOpen = commit && c.joined && !cancelled && today >= addDays(c.endDay, -2) && !c.myAfterPhoto;
  const p = c.progress;
  const totalDays = daysBetween(c.startDay, c.endDay) + 1;
  const minimum = Math.round((c.minRate ?? 0) * 100);
  const lessons = useQuery({ queryKey: ['lessons'], queryFn: () => api.lessons(), enabled: Boolean(commit && c.lessonId) });
  const participantPhotos = useQuery({ queryKey: ['challenges', c.id, 'photos'], queryFn: () => api.challengeParticipantPhotos(c.id),
    enabled: commit && leads(me.data?.role) });
  const gridOn = c.joined && (commit || c.type === 'consistency');
  const grid = useQuery({ queryKey: ['challenges', c.id, 'days'], queryFn: () => api.challengeDays(c.id), enabled: gridOn });
  const lesson = lessons.data?.find((l) => l.id === c.lessonId);

  return (
    <>
      <header className="screen-head">
      <div className="row">
        <span className={`pill challenge-kind ${running ? 'good' : ''}`}>{TYPE_SHORT[c.type]}</span>
        {cancelled && !(c.joined && commit && p) && <span className="pill">Đã hủy</span>}
      </div>
      <h2>{c.name}</h2>
      <p className="small muted">{dayLabel(c.startDay)} – {dayLabel(c.endDay)}</p>
      </header>
      <ChallengeLeadControls key={c.id} c={c} onDeleted={onDeleted} />
      {commit && lesson && <Panel as="section" className="card">
        <div className="sec-h"><h3>Bài tập của challenge</h3>{lesson.name !== c.name && <span className="small muted">{lesson.name}</span>}</div>
        {lesson.items.map((item) => <div key={item.position} className="challenge-ex">
          <span className="challenge-ex-name"><span>{item.name}</span><small className="challenge-ex-section muted">{SECTION_NAME[item.section]}</small></span><b className="challenge-ex-dose">{dose(item)}</b>
        </div>)}
        {lesson.note && <p className="small lesson-note">{lesson.note}</p>}
      </Panel>}
      <Panel as="article" className="card" aria-label={c.name}>
      {cancelled && <p className="small muted">Dữ liệu được giữ lại, không ai bị phạt.</p>}
      {c.description && <p>{c.description}</p>}
      {commit && <div className="challenge-rules">
        <div><span className="lab">Yêu cầu</span><p>Tập ít nhất <b>{minimum}% số ngày</b> ({Math.ceil(totalDays * minimum / 100)}/{totalDays} ngày)</p></div>
        {c.penalty && !cancelled && <div><span className="lab">Dưới {minimum}%</span><p>{c.penalty}</p></div>}
      </div>}
      {c.reward && <p className="small lesson-note"><b>Phần thưởng:</b> {c.reward}</p>}

      {c.joined && (commit ? p : c.type === 'consistency') && (
        <>
          <div className="sec-h"><h3>Tiến độ của bạn</h3>{commit && p && <span className={`pill ${cancelled ? '' : p.passed ? 'good' : p.possible ? 'acc' : 'warn'}`}>{cancelled ? 'Đã hủy' : p.passed ? 'Đã đạt yêu cầu' : p.possible ? 'Đang thực hiện' : `Không thể đạt ${minimum}%`}</span>}</div>
          {gridOn && grid.isPending && <p className="small muted">Đang tải ngày check-in…</p>}
          {gridOn && grid.error && <p className="err" role="alert">{errorText(grid.error)}</p>}
          {gridOn && grid.data && <CheckinGrid days={grid.data} />}
          {commit && p && <p className="small"><b>{`${p.done}/${p.need} ngày`}</b> cần đạt · còn {p.daysLeft} ngày</p>}
          {!commit && (c.target
            ? <p className="small"><b>{`${c.myCheckins ?? 0}/${c.target} ngày`}</b></p>
            : <p className="small"><b>{`${c.myCheckins ?? 0} ngày`}</b> đã check-in</p>)}
          {commit && p && !cancelled && (ended ? <p className={`small ${p.passed ? 'good' : 'warn'}`}>{p.passed ? 'Bạn đã đạt mức tối thiểu.' : `Chưa đạt. Hình phạt: ${c.penalty}`}</p>
            : !p.possible && <p className="small warn">Không còn đủ ngày để đạt mức tối thiểu. Hình phạt: {c.penalty}</p>)}
          {c.joined && running && (c.type === 'commit' || c.type === 'consistency') && (
            c.checkedToday ? <p className="small good">Hôm nay đã check-in</p>
              : <ActionButton type="button" className="btn flame block" disabled={log.isPending} onClick={() => log.mutate(1)}>Check-in hôm nay</ActionButton>
          )}
        </>
      )}

      {c.teamTarget != null && c.teamTarget > 0 && <Progress.Root max={c.teamTarget}
        value={Math.min(c.teamTotal ?? 0, c.teamTarget)} aria-label="Mục tiêu cả nhóm" colorPalette="green">
        <Progress.Label>Cả nhóm: {c.teamTotal ?? 0}/{c.teamTarget}</Progress.Label>
        <Progress.Track><Progress.Range /></Progress.Track>
      </Progress.Root>}
      {c.joined && !ended && !cancelled && !commit && <ActionButton className="btn" onClick={() => setLeaving(true)}>Rời challenge</ActionButton>}
      {leaving && <ConfirmDialog title="Rời challenge này?" onClose={closeLeave} onConfirm={confirmLeave}
        loading={leave.isPending} confirmLabel="Xác nhận rời" cancelLabel="Thôi">
        <p>Bạn sẽ không còn trong bảng xếp hạng. Kết quả đã ghi vẫn được giữ và được tính lại nếu bạn tham gia lại.</p>
        {leave.error && <p className="err" role="alert">{errorText(leave.error)}</p>}
      </ConfirmDialog>}

      {!c.joined && !ended && !cancelled && (
        <div className="editor">
          {commit && <><h3>Tham gia challenge</h3><p className="small">Nộp ảnh trước khi bắt đầu. Ảnh chỉ bạn, trưởng nhóm và vice lead xem được.</p></>}
          {commit && <PhotoPicker label={before ? `Ảnh trước: ${before.name}` : 'Ảnh trước · chỉ bạn, trưởng nhóm và vice lead xem'} onPick={setBefore} className="btn ghost" />}
          <ActionButton type="button" className="btn pri" disabled={(commit && !before) || join.isPending} onClick={() => join.mutate()}>
            {join.isPending ? 'Đang gửi…' : 'Tham gia challenge'}</ActionButton>
        </div>
      )}
      {c.joined && running && (c.type === 'total' || c.type === 'progress') && (
        <div className="row">
          <label className="field grow"><span>{c.type === 'total' ? 'Số hôm nay' : 'Kết quả mới'}</span>
            <Input type="number" inputMode="numeric" min={0} value={value} onChange={(e) => setValue(e.target.value)} /></label>
          <ActionButton type="button" className="btn pri" disabled={!(Number(value) > 0) || Boolean(limitError) || log.isPending} onClick={() => log.mutate(Number(value))}>Ghi</ActionButton>
        </div>
      )}
      {c.joined && running && (c.type === 'total' || c.type === 'progress') && limitError && <p className="err">{limitError}</p>}

      {commit && c.joined && (c.myBeforePhoto || c.myAfterPhoto) && (
        <div className="challenge-photos">
          {c.myBeforePhoto && <PhotoImg kind="challenge_before" path={c.myBeforePhoto} alt="Ảnh trước của bạn" className="thumb" />}
          {c.myAfterPhoto && <PhotoImg kind="challenge_after" path={c.myAfterPhoto} alt="Ảnh sau của bạn" className="thumb" />}
        </div>
      )}
      {afterOpen && <PhotoPicker label={after.isPending ? 'Đang gửi…' : 'Ảnh sau · gửi trong 3 ngày cuối'} onPick={(f) => after.mutate(f)} disabled={after.isPending} />}
      {error && <p className="err" role="alert">{error}</p>}
      </Panel>
      {participantPhotos.data && <Panel className="card" as="section"><h3>Ảnh cam kết của thành viên</h3>
        {participantPhotos.data.map((photo) => <div key={photo.userId}>
          <b>{photo.name}</b><div className="challenge-photos">
            {photo.before && <PhotoImg kind="challenge_before" path={photo.before} alt={`Ảnh trước của ${photo.name}`} className="thumb" />}
            {photo.after && <PhotoImg kind="challenge_after" path={photo.after} alt={`Ảnh sau của ${photo.name}`} className="thumb" />}
          </div>
        </div>)}
      </Panel>}
      <ChallengeRanking challenge={c} />
    </>
  );
}

function ChallengeRanking({ challenge }: { challenge: Challenge }) {
  const today = api.today();
  const me = useMe();
  const ranking = useQuery({ queryKey: ['challenges', 'ranking', challenge.id], queryFn: () => api.challengeRanking(challenge.id) });
  const roster = useQuery({ queryKey: ['roster', today], queryFn: () => api.roster(today) });
  const [percent, setPercent] = useState(challenge.type === 'progress');
  const commit = challenge.type === 'commit';
  const relative = commit || percent;
  const score = (row: NonNullable<typeof ranking.data>[number]) => relative ? row.percent : row.value;
  const ordered = [...(ranking.data ?? [])].sort((a, b) => (score(b) ?? -Infinity) - (score(a) ?? -Infinity));
  const max = Math.max(1, ...ordered.map((r) => score(r) ?? 0));
  return <Panel as="section" className="card">
    <h3>{commit ? 'Thành viên' : 'Bảng xếp hạng'} · {challenge.participants}</h3>
    {!commit && <div className="seg" role="group" aria-label="Cách xếp hạng">
      <ActionButton type="button" aria-pressed={!percent} onClick={() => setPercent(false)}>{challenge.type === 'consistency' ? 'Số ngày' : 'Số tuyệt đối'}</ActionButton>
      <ActionButton type="button" aria-pressed={percent} onClick={() => setPercent(true)}>{challenge.type === 'progress' ? '% tiến bộ' : challenge.type === 'total' ? '% mục tiêu cá nhân' : '% số ngày'}</ActionButton>
    </div>}
    {ranking.isPending && <p className="small muted">Đang tải…</p>}
    {ranking.error && <p className="err" role="alert">{errorText(ranking.error)}</p>}
    {ranking.isSuccess && ordered.length === 0 && <p className="small muted">Chưa có ai tham gia.</p>}
    {ordered.map((row, i) => {
      const name = roster.data?.find((r) => r.userId === row.userId)?.name ?? 'Thành viên';
      const value = score(row);
      return <div key={row.userId} className={`challenge-rank ${row.userId === me.data?.id ? 'mine' : ''}`}>
        {!commit && <span className="pill">{i + 1}</span>}
        <Avatar id={row.userId} name={name} size="sm" />
        <div className="grow"><b>{name}</b>
          {commit ? <p className="small muted">{row.value ?? 0} ngày</p>
            : <div className="bar"><i style={{ width: `${Math.max(0, value ?? 0) / max * 100}%` }} /></div>}</div>
        <b>{value === null ? '—' : relative ? `${Math.round(value * 100)}%` : value.toLocaleString('vi-VN')}</b>
      </div>;
    })}
  </Panel>;
}

function ChallengeForm({ onDone }: { onDone: () => void }) {
  const today = api.today();
  const qc = useQueryClient();
  const lessons = useQuery({ queryKey: ['lessons'], queryFn: () => api.lessons() });
  const exercises = useQuery({ queryKey: ['exercises'], queryFn: () => api.exercises() });
  const [f, setF] = useState({ description: '', reward: '', lessonId: '', exerciseId: '', name: '', type: 'commit' as ChallengeType, startDay: addDays(today, 1), endDay: addDays(today, 30), minPct: 75, penalty: '', target: '', teamTarget: '' });
  const [error, setError] = useState('');
  const set = (patch: Partial<typeof f>) => setF((v) => ({ ...v, ...patch }));
  const create = useMutation({
    mutationFn: () => {
      const c: NewChallenge = {
        name: f.name.trim(), type: f.type, startDay: f.startDay, endDay: f.endDay,
        minRate: f.type === 'commit' ? f.minPct / 100 : null, penalty: f.penalty.trim(),
        target: f.type === 'total' && f.target ? Number(f.target) : f.type === 'consistency' ? Number(f.target) : null, exerciseId: f.type === 'total' || f.type === 'progress' ? f.exerciseId || null : null,
        ...(f.type === 'total' && f.teamTarget ? { teamTarget: Number(f.teamTarget) } : {}),
        lessonId: f.type === 'commit' ? f.lessonId || null : null, description: f.description.trim(), reward: f.reward.trim(),
      };
      return api.createChallenge(c);
    },
    onSuccess: () => { onDone(); return qc.invalidateQueries({ queryKey: ['challenges'] }); },
    onError: (e) => setError(errorText(e)),
  });
  const validTarget = !f.teamTarget || f.type !== 'total' || (Number.isInteger(Number(f.teamTarget)) && Number(f.teamTarget) > 0);
  const validConsistency = f.type !== 'consistency' || (Number.isInteger(Number(f.target)) && Number(f.target) > 0);
  const targetError = targetAboveDays(f.type, f.target, f.startDay, f.endDay);
  const valid = validTarget && validConsistency && f.name.trim() && f.startDay && f.endDay >= f.startDay && (f.type !== 'commit' || (f.minPct > 0 && f.minPct <= 100)) && !targetError;
  return (
    <Panel as="section" className="card editor" aria-label="Tạo challenge">
      <label className="field"><span>Tên challenge</span><Input value={f.name} onChange={(e) => set({ name: e.target.value })} /></label>
      <label className="field"><span>Loại</span>
        <Select value={f.type} onChange={(e) => set({ type: e.target.value as ChallengeType })}>
          {(Object.keys(CHALLENGE_TYPE_NAME) as ChallengeType[]).map((t) => <option key={t} value={t}>{CHALLENGE_TYPE_NAME[t]}</option>)}
        </Select></label>
      <div className="row date-row">
        <label className="field grow"><span>Bắt đầu</span><Input type="date" value={f.startDay} onChange={(e) => set({ startDay: e.target.value })} /></label>
        <label className="field grow"><span>Kết thúc</span><Input type="date" value={f.endDay} min={f.startDay} onChange={(e) => set({ endDay: e.target.value })} /></label>
      </div>
      {f.type === 'commit' && (
        <>
          <label className="field"><span>Tỉ lệ tối thiểu (%)</span>
            <Input type="number" inputMode="numeric" min={1} max={100} value={f.minPct || ''} onChange={(e) => set({ minPct: Number(e.target.value) })} /></label>
          <label className="field"><span>Giáo án của challenge</span>
            <Select value={f.lessonId} onChange={(e) => set({ lessonId: e.target.value })}>
              <option value="">Chưa chọn giáo án</option>
              {(lessons.data ?? []).map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </Select></label>
          <label className="field"><span>Hình phạt</span><Input value={f.penalty} onChange={(e) => set({ penalty: e.target.value })} placeholder="Ví dụ: chạy 5 km" /></label>
        </>
      )}
      {(f.type === 'total' || f.type === 'progress') && <label className="field"><span>Bài tập</span>
        <Select value={f.exerciseId} onChange={(e) => set({ exerciseId: e.target.value })}>
          <option value="">Chưa chọn bài</option>
          {(exercises.data ?? []).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
        </Select></label>}
      {f.type === 'total' && (
        <><label className="field"><span>Mục tiêu (tổng rep)</span>
          <Input type="number" inputMode="numeric" min={1} value={f.target} onChange={(e) => set({ target: e.target.value })} /></label>
        <label className="field"><span>Mục tiêu cả nhóm</span>
          <Input type="number" inputMode="numeric" min={1} value={f.teamTarget} onChange={(e) => set({ teamTarget: e.target.value })} /></label></>
      )}
      {f.type === 'consistency' && <label className="field"><span>Mục tiêu (số ngày)</span>
        <Input type="number" inputMode="numeric" min={1} step={1} value={f.target} onChange={(e) => set({ target: e.target.value })} /></label>}
      {f.type === 'consistency' && targetError && <p className="err">{targetError}</p>}
      <label className="field"><span>Mô tả</span><Textarea value={f.description} onChange={(e) => set({ description: e.target.value })} /></label>
      <label className="field"><span>Phần thưởng</span><Input value={f.reward} onChange={(e) => set({ reward: e.target.value })} /></label>
      {error && <p className="err" role="alert">{error}</p>}
      <div className="row">
        <ActionButton type="button" className="btn pri" disabled={!valid || create.isPending} onClick={() => create.mutate()}>Tạo challenge</ActionButton>
        <ActionButton type="button" className="btn" onClick={onDone}>Hủy</ActionButton>
      </div>
    </Panel>
  );
}
