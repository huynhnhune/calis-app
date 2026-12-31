// spec: challenges (Who edits and deletes challenges, Editing an upcoming challenge, Editing a running challenge, Edited by someone else since the form opened, Cancelling while others act, Unsaved challenge edits) — change edit-challenge
import { Input, Textarea } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '../../shared/api';
import { useOnceMutation } from '../../shared/useOnceMutation';
import type { Challenge, ChallengePatch, ChallengeType } from '../../shared/api/types';
import { errorText } from '../../shared/labels';
import { ActionButton } from '../../shared/ui/ActionButton';
import { Panel } from '../../shared/ui/Panel';
import { Select } from '../../shared/ui/Select';
import { CHALLENGE_TYPE_NAME, type EditMode } from './challengeState';
import { challengePatch, type ChallengeDraft, draftOf, draftTargetError, draftValid } from './challengePatch';

export function ChallengeEditForm({ c, mode, onClose }: { c: Challenge; mode: EditMode; onClose: () => void }) {
  const today = api.today();
  const qc = useQueryClient();
  const [opened] = useState(() => ({ c, mode }));
  const lessons = useQuery({ queryKey: ['lessons'], queryFn: () => api.lessons(), enabled: opened.mode === 'upcoming' });
  const exercises = useQuery({ queryKey: ['exercises'], queryFn: () => api.exercises(), enabled: opened.mode === 'upcoming' });
  const [d, setD] = useState<ChallengeDraft>(() => draftOf(opened.c));
  const [error, setError] = useState('');
  const set = (patch: Partial<ChallengeDraft>) => setD((v) => ({ ...v, ...patch }));
  const save = useOnceMutation({
    mutationFn: (patch: ChallengePatch) => api.updateChallenge(opened.c.id, opened.c.version ?? 0, patch).then((version) => ({ version, patch })),
    onSuccess: ({ version, patch }) => {
      qc.setQueryData<Challenge[]>(['challenges'], (old) => old?.map((x) => (x.id === opened.c.id ? { ...x, ...patch, version } : x)));
      void qc.invalidateQueries({ queryKey: ['challenges'] });
      onClose();
    },
    onError: (e) => setError(errorText(e)),
  });
  const openedDraft = draftOf(opened.c);
  const valid = draftValid(d, opened.mode, today, openedDraft);
  const targetError = draftTargetError(openedDraft, d);
  const submit = () => {
    const patch = challengePatch(opened.c, d, opened.mode);
    if (Object.keys(patch).length === 0) { onClose(); return; }
    setError('');
    save.mutate(patch);
  };
  const cancel = () => { onClose(); void qc.invalidateQueries({ queryKey: ['challenges'] }); };
  return (
    <Panel as="section" className="card editor" aria-label="Sửa challenge">
      <h3>Sửa challenge</h3>
      {opened.mode === 'running' ? (
        <>
          <p className="small muted">Challenge đang chạy: chỉ sửa được tên, mô tả và phần thưởng.</p>
          <label className="field"><span>Tên challenge</span><Input value={d.name} onChange={(e) => set({ name: e.target.value })} /></label>
          <label className="field"><span>Mô tả</span><Textarea value={d.description} onChange={(e) => set({ description: e.target.value })} /></label>
          <label className="field"><span>Phần thưởng</span><Input value={d.reward} onChange={(e) => set({ reward: e.target.value })} /></label>
        </>
      ) : (
        <>
          <label className="field"><span>Tên challenge</span><Input value={d.name} onChange={(e) => set({ name: e.target.value })} /></label>
          <label className="field"><span>Loại</span>
            <Select disabled={c.participants > 0} value={d.type} onChange={(e) => set({ type: e.target.value as ChallengeType })}>
              {(Object.keys(CHALLENGE_TYPE_NAME) as ChallengeType[]).map((t) => <option key={t} value={t}>{CHALLENGE_TYPE_NAME[t]}</option>)}
            </Select></label>
          {c.participants > 0 && <p className="small muted">Đã có người tham gia nên không đổi được loại challenge.</p>}
          <div className="row date-row">
            <label className="field grow"><span>Bắt đầu</span><Input type="date" min={today} value={d.startDay} onChange={(e) => set({ startDay: e.target.value })} /></label>
            <label className="field grow"><span>Kết thúc</span><Input type="date" value={d.endDay} min={d.startDay} onChange={(e) => set({ endDay: e.target.value })} /></label>
          </div>
          {d.type === 'commit' && (
            <>
              <label className="field"><span>Tỉ lệ tối thiểu (%)</span>
                <Input type="number" inputMode="numeric" min={1} max={100} value={d.minPct || ''} onChange={(e) => set({ minPct: Number(e.target.value) })} /></label>
              <label className="field"><span>Giáo án của challenge</span>
                <Select value={d.lessonId} onChange={(e) => set({ lessonId: e.target.value })}>
                  <option value="">Chưa chọn giáo án</option>
                  {(lessons.data ?? []).map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                </Select></label>
              <label className="field"><span>Hình phạt</span><Input value={d.penalty} onChange={(e) => set({ penalty: e.target.value })} placeholder="Ví dụ: chạy 5 km" /></label>
            </>
          )}
          {(d.type === 'total' || d.type === 'progress') && <label className="field"><span>Bài tập</span>
            <Select value={d.exerciseId} onChange={(e) => set({ exerciseId: e.target.value })}>
              <option value="">Chưa chọn bài</option>
              {(exercises.data ?? []).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </Select></label>}
          {d.type === 'total' && (
            <><label className="field"><span>Mục tiêu (tổng rep)</span>
              <Input type="number" inputMode="numeric" min={1} value={d.target} onChange={(e) => set({ target: e.target.value })} /></label>
            <label className="field"><span>Mục tiêu cả nhóm</span>
              <Input type="number" inputMode="numeric" min={1} value={d.teamTarget} onChange={(e) => set({ teamTarget: e.target.value })} /></label></>
          )}
          {d.type === 'consistency' && <label className="field"><span>Mục tiêu (số ngày)</span>
            <Input type="number" inputMode="numeric" min={1} step={1} value={d.target} onChange={(e) => set({ target: e.target.value })} /></label>}
          {d.type === 'consistency' && targetError && <p className="err">{targetError}</p>}
          <label className="field"><span>Mô tả</span><Textarea value={d.description} onChange={(e) => set({ description: e.target.value })} /></label>
          <label className="field"><span>Phần thưởng</span><Input value={d.reward} onChange={(e) => set({ reward: e.target.value })} /></label>
        </>
      )}
      {error && <p className="err" role="alert">{error}</p>}
      <div className="row">
        <ActionButton type="button" className="btn pri" disabled={!valid || save.isPending} onClick={submit}>Lưu thay đổi</ActionButton>
        <ActionButton type="button" className="btn" onClick={cancel}>Hủy</ActionButton>
      </div>
    </Panel>
  );
}
