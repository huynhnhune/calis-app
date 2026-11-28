import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { comboText, dose } from '@calis/domain';
import { useState } from 'react';
import { api } from '../../shared/api';
import type { ComboPart, ItemInput, Lesson, Section } from '../../shared/api/types';
import { errorText, SECTION_NAME } from '../../shared/labels';

type Row = { section: Section; pick: string; sets: number; reps: number }; // pick = exercise id or "combo:<id>"
const blankRow = (section: Section = 'main'): Row => ({ section, pick: '', sets: 3, reps: 10 });

/** Leader: lessons (five sections) and combos. */
export function LibraryPanel() {
  const lessons = useQuery({ queryKey: ['lessons'], queryFn: () => api.lessons() });
  const combos = useQuery({ queryKey: ['combos'], queryFn: () => api.combos() });
  const exercises = useQuery({ queryKey: ['exercises'], queryFn: () => api.exercises() });
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Lesson | 'new' | null>(null);
  const [comboOpen, setComboOpen] = useState(false);
  const [error, setError] = useState('');
  const opts = { onSuccess: () => qc.invalidateQueries(), onError: (e: unknown) => setError(errorText(e)) };
  const duplicate = useMutation({ mutationFn: (id: string) => api.duplicateLesson(id), ...opts });
  const remove = useMutation({ mutationFn: (id: string) => api.deleteLesson(id), ...opts });
  const removeCombo = useMutation({ mutationFn: (id: string) => api.deleteCombo(id), ...opts });
  const exName = Object.fromEntries((exercises.data ?? []).map((e) => [e.id, e.name]));

  return (
    <>
      <section className="card"><div className="sec-h"><h3>Giáo án</h3>
        {!editing && <button type="button" className="btn ghost" onClick={() => setEditing('new')}>+ Soạn giáo án</button>}</div>
        {editing ? (
          <LessonEditor lesson={editing === 'new' ? null : editing} onDone={() => setEditing(null)} />
        ) : (lessons.data ?? []).length === 0 ? <p className="small muted">Chưa có giáo án.</p> : (
          <ul className="plain lib-list">
            {(lessons.data ?? []).map((l) => (
              <li key={l.id}>
                <div className="grow"><b>{l.name}</b><span className="small muted">{l.items.length} bài</span></div>
                <button type="button" className="btn ghost" onClick={() => setEditing(l)}>Sửa</button>
                <button type="button" className="btn ghost" onClick={() => duplicate.mutate(l.id)}>Nhân bản</button>
                <button type="button" className="btn ghost danger" aria-label={`Xóa ${l.name}`} onClick={() => remove.mutate(l.id)}>Xóa</button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card"><div className="sec-h"><h3>Combo</h3>
        {!comboOpen && <button type="button" className="btn ghost" onClick={() => setComboOpen(true)}>+ Tạo combo</button>}</div>
        {comboOpen ? <ComboEditor onDone={() => setComboOpen(false)} /> : (combos.data ?? []).length === 0
          ? <p className="small muted">Chưa có combo. Ví dụ: 5md = 5 Pull-up + 10 Push-up mỗi vòng.</p> : (
          <ul className="plain lib-list">
            {(combos.data ?? []).map((c) => (
              <li key={c.id}>
                <div className="grow"><b>{c.code}</b><span className="small muted">{comboText(c.parts, exName)}</span></div>
                <button type="button" className="btn ghost danger" aria-label={`Xóa combo ${c.code}`} onClick={() => removeCombo.mutate(c.id)}>Xóa</button>
              </li>
            ))}
          </ul>
        )}
      </section>
      {error && <p className="err" role="alert">{error}</p>}
    </>
  );
}

function LessonEditor({ lesson, onDone }: { lesson: Lesson | null; onDone: () => void }) {
  const exercises = useQuery({ queryKey: ['exercises'], queryFn: () => api.exercises() });
  const combos = useQuery({ queryKey: ['combos'], queryFn: () => api.combos() });
  const qc = useQueryClient();
  const [name, setName] = useState(lesson?.name ?? '');
  const [note, setNote] = useState(lesson?.note ?? '');
  const [rows, setRows] = useState<Row[]>(lesson
    ? lesson.items.map((i) => ({ section: i.section, pick: i.combo ? `combo:${i.combo}` : (i.exercise ?? ''), sets: i.sets, reps: i.reps }))
    : [blankRow()]);
  const [error, setError] = useState('');
  const set = (i: number, patch: Partial<Row>) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const save = useMutation({
    mutationFn: () => {
      const items: ItemInput[] = rows.filter((r) => r.pick).map((r) => ({
        section: r.section, exercise: r.pick.startsWith('combo:') ? null : r.pick,
        combo: r.pick.startsWith('combo:') ? r.pick.slice(6) : null, sets: r.sets, reps: r.reps,
      }));
      return api.saveLesson(lesson?.id ?? null, name.trim(), note.trim(), items);
    },
    onSuccess: () => { onDone(); return qc.invalidateQueries(); },
    onError: (e) => setError(errorText(e)),
  });
  const preview = (r: Row) => {
    const unit = r.pick.startsWith('combo:') ? 'round' : (exercises.data ?? []).find((e) => e.id === r.pick)?.unit ?? 'rep';
    return dose({ sets: r.sets, reps: r.reps, unit });
  };

  return (
    <div className="editor">
      <label className="field"><span>Tên giáo án</span><input value={name} onChange={(e) => setName(e.target.value)} /></label>
      <ol className="plain ed-rows">
        {rows.map((r, i) => (
          <li key={i} className="ed-row">
            <label className="field"><span>{`Phần ${i + 1}`}</span>
              <select value={r.section} onChange={(e) => set(i, { section: e.target.value as Section })}>
                {(Object.keys(SECTION_NAME) as Section[]).map((s) => <option key={s} value={s}>{SECTION_NAME[s]}</option>)}
              </select></label>
            <label className="field"><span>{`Bài ${i + 1}`}</span>
              <select value={r.pick} onChange={(e) => set(i, { pick: e.target.value })}>
                <option value="">Chọn bài…</option>
                <optgroup label="Bài tập">{(exercises.data ?? []).map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</optgroup>
                {(combos.data ?? []).length > 0 &&
                  <optgroup label="Combo">{(combos.data ?? []).map((c) => <option key={c.id} value={`combo:${c.id}`}>{c.code}</option>)}</optgroup>}
              </select></label>
            <div className="row">
              <label className="field"><span>{`Hiệp ${i + 1}`}</span>
                <input type="number" inputMode="numeric" min={1} value={r.sets || ''} onChange={(e) => set(i, { sets: Number(e.target.value) })} /></label>
              <label className="field"><span>{`Rep/giây ${i + 1}`}</span>
                <input type="number" inputMode="numeric" min={1} value={r.reps || ''} onChange={(e) => set(i, { reps: Number(e.target.value) })} /></label>
              {rows.length > 1 && <button type="button" className="btn ghost danger" aria-label={`Bỏ bài ${i + 1}`}
                onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))}>×</button>}
            </div>
            {r.pick && <span className="small muted">{preview(r)}</span>}
          </li>
        ))}
      </ol>
      <button type="button" className="btn ghost" onClick={() => setRows((rs) => [...rs, blankRow(rs[rs.length - 1]?.section)])}>+ Thêm bài</button>
      <label className="field"><span>Ghi chú</span><textarea value={note} onChange={(e) => setNote(e.target.value)} /></label>
      {error && <p className="err" role="alert">{error}</p>}
      <div className="row">
        <button type="button" className="btn pri" disabled={!name.trim() || !rows.some((r) => r.pick) || save.isPending} onClick={() => save.mutate()}>Lưu giáo án</button>
        <button type="button" className="btn" onClick={onDone}>Hủy</button>
      </div>
    </div>
  );
}

function ComboEditor({ onDone }: { onDone: () => void }) {
  const exercises = useQuery({ queryKey: ['exercises'], queryFn: () => api.exercises() });
  const qc = useQueryClient();
  const [code, setCode] = useState('');
  const [parts, setParts] = useState<ComboPart[]>([{ exercise: '', reps: 5 }]);
  const [error, setError] = useState('');
  const set = (i: number, patch: Partial<ComboPart>) => setParts((ps) => ps.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  const save = useMutation({
    mutationFn: () => api.saveCombo(null, code.trim(), parts.filter((p) => p.exercise)),
    onSuccess: () => { onDone(); return qc.invalidateQueries(); },
    onError: (e) => setError(errorText(e)),
  });
  return (
    <div className="editor">
      <label className="field"><span>Mã combo</span><input value={code} maxLength={12} onChange={(e) => setCode(e.target.value)} placeholder="5md" /></label>
      {parts.map((p, i) => (
        <div key={i} className="row">
          <label className="field grow"><span>{`Bài trong vòng ${i + 1}`}</span>
            <select value={p.exercise} onChange={(e) => set(i, { exercise: e.target.value })}>
              <option value="">Chọn bài…</option>
              {(exercises.data ?? []).map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select></label>
          <label className="field"><span>{`Số rep ${i + 1}`}</span>
            <input type="number" inputMode="numeric" min={1} value={p.reps || ''} onChange={(e) => set(i, { reps: Number(e.target.value) })} /></label>
        </div>
      ))}
      <button type="button" className="btn ghost" onClick={() => setParts((ps) => [...ps, { exercise: '', reps: 10 }])}>+ Thêm bài vào vòng</button>
      {error && <p className="err" role="alert">{error}</p>}
      <div className="row">
        <button type="button" className="btn pri" disabled={!code.trim() || !parts.some((p) => p.exercise) || save.isPending} onClick={() => save.mutate()}>Lưu combo</button>
        <button type="button" className="btn" onClick={onDone}>Hủy</button>
      </div>
    </div>
  );
}
