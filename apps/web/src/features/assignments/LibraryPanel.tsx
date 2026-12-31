import { Select } from '../../shared/ui/Select';
import { Input, Textarea } from '@chakra-ui/react';
import { ActionButton } from '../../shared/ui/ActionButton';
import { Panel } from '../../shared/ui/Panel';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { comboText, dose, isCount, rowProblem, unitWords } from '@calis/domain';
import { useEffect, useState } from 'react';
import { api } from '../../shared/api';
import type { Combo, ComboPart, ItemInput, Lesson, Section } from '../../shared/api/types';
import { keepDraft, keptDraft } from '../../shared/keptWork';
import { useOnceMutation } from '../../shared/useOnceMutation';
import { errorText, SECTION_NAME } from '../../shared/labels';

type Row = { section: Section; pick: string; sets: number; reps: number }; // pick = exercise id or "combo:<id>"
const blankRow = (section: Section = 'main'): Row => ({ section, pick: '', sets: 3, reps: 10 });

/** What stays when the leader goes to another tab or screen: which entry is open and its form. */
type LessonForm = { name: string; note: string; rows: Row[] };
type ComboForm = { code: string; parts: ComboPart[] };
type Kept<Entry, Form> = { editing: Entry | 'new'; form: Form };

const pickExercise = (n: number, rows: number) => rows === 1 ? 'Chọn ít nhất một bài.' : `Chọn bài ở dòng ${n} hoặc xóa dòng đó.`;
const wrongNumber = (name: string, n: number, word: string) => `${name} ở dòng ${n}: số ${word} phải là số nguyên lớn hơn 0.`;

/** Leader: lesson shortcut and group combos, or the dedicated lesson library. */
export function LibraryPanel({ userId, showLessons, onLessons, onAssign }: {
  userId: string;
  showLessons: boolean; onLessons: (open: boolean) => void; onAssign: (lesson: Lesson) => void;
}) {
  const lessons = useQuery({ queryKey: ['lessons'], queryFn: () => api.lessons() });
  if (showLessons) return <LessonLibrary userId={userId} lessons={lessons.data ?? []} onBack={() => onLessons(false)} onAssign={onAssign} />;
  return <>
    <ActionButton type="button" className="card link-card library-link" aria-label="Mở thư viện giáo án" onClick={() => onLessons(true)}>
      <div className="grow"><b>Giáo án</b>
        <p className="small muted">{lessons.data?.length ?? 0} giáo án · soạn một lần, giao nhiều lần</p></div>
      <span className="chev" aria-hidden="true">›</span>
    </ActionButton>
    <ComboLibrary userId={userId} />
  </>;
}

function LessonLibrary({ userId, lessons, onBack, onAssign }: { userId: string; lessons: Lesson[]; onBack: () => void; onAssign: (lesson: Lesson) => void }) {
  const qc = useQueryClient();
  const [kept, setKept] = useState(() => keptDraft<Kept<Lesson, LessonForm>>(qc, userId, 'lesson'));
  const [editing, setEditingState] = useState<Lesson | 'new' | null>(kept?.editing ?? null);
  /** Opening another lesson or closing the form drops the kept one. */
  const setEditing = (next: Lesson | 'new' | null) => { keepDraft(qc, userId, 'lesson', undefined); setKept(undefined); setEditingState(next); };
  const [confirm, setConfirm] = useState<string | null>(null);
  const duplicate = useOnceMutation({ key: (id: string) => id, mutationFn: (id: string) => api.duplicateLesson(id), onSuccess: () => qc.invalidateQueries() });
  const remove = useOnceMutation({
    mutationFn: (id: string) => api.deleteLesson(id),
    onSuccess: () => { setConfirm(null); return qc.invalidateQueries(); },
  });
  const error = remove.error ?? duplicate.error;
  return <>
    <ActionButton type="button" className="btn ghost back" onClick={onBack}>← Giao bài</ActionButton>
    <div className="sec-h"><h2>Giáo án</h2>
      {!editing && <ActionButton type="button" className="btn sm pri" onClick={() => setEditing('new')}>+ Soạn giáo án</ActionButton>}
    </div>
    <p className="small muted">Chia buổi tập theo 5 phần: khởi động, kỹ năng, sức mạnh chính, phụ trợ, giãn cơ.</p>
    {editing && <Panel as="section" className="card"><h3>{editing === 'new' ? 'Giáo án mới' : 'Sửa giáo án'}</h3>
      <LessonEditor key={editing === 'new' ? editing : editing.id} lesson={editing === 'new' ? null : editing} start={kept?.form}
        onChange={(form) => keepDraft(qc, userId, 'lesson', { editing, form } satisfies Kept<Lesson, LessonForm>)} onDone={() => setEditing(null)} />
    </Panel>}
    {!editing && lessons.length === 0 && <p className="small muted">Chưa có giáo án.</p>}
    {lessons.map((lesson) => <Panel as="section" className="card" key={lesson.id}>
      <div className="sec-h"><h3>{lesson.name}</h3><span className="small muted">{lesson.items.length} bài</span></div>
      {Object.entries(SECTION_NAME).map(([section, label]) => {
        const items = lesson.items.filter((item) => item.section === section);
        return items.length > 0 && <div key={section} className="lesson-section">
          <span className="lab">{label}</span>
          {items.map((item) => <div key={item.position} className="sec-h"><span>{item.name}</span><b>{dose(item)}</b></div>)}
        </div>;
      })}
      {lesson.note && <p className="small lesson-note">{lesson.note}</p>}
      {confirm === lesson.id ? <div className="row"><span className="grow small">Xóa giáo án này?</span>
        <ActionButton type="button" className="btn sm danger" disabled={remove.isPending} onClick={() => remove.mutate(lesson.id)}>Xác nhận xóa</ActionButton>
        <ActionButton type="button" className="btn sm" onClick={() => setConfirm(null)}>Thôi</ActionButton>
      </div> : <div className="row">
        <ActionButton type="button" className="btn sm pri" onClick={() => onAssign(lesson)}>Giao bài này</ActionButton>
        <ActionButton type="button" className="btn sm" onClick={() => setEditing(lesson)}>Sửa</ActionButton>
        <ActionButton type="button" className="btn sm" disabled={duplicate.isPending} onClick={() => duplicate.mutate(lesson.id)}>Nhân bản</ActionButton>
        <ActionButton type="button" className="btn sm ghost danger" aria-label={`Xóa ${lesson.name}`} onClick={() => setConfirm(lesson.id)}>Xóa</ActionButton>
      </div>}
    </Panel>)}
    {error && <p className="err" role="alert">{errorText(error)}</p>}
  </>;
}

function ComboLibrary({ userId }: { userId: string }) {
  const combos = useQuery({ queryKey: ['combos'], queryFn: () => api.combos() });
  const exercises = useQuery({ queryKey: ['exercises'], queryFn: () => api.exercises() });
  const qc = useQueryClient();
  const [kept, setKept] = useState(() => keptDraft<Kept<Combo, ComboForm>>(qc, userId, 'combo'));
  const [editing, setEditingState] = useState<Combo | 'new' | null>(kept?.editing ?? null);
  const setEditing = (next: Combo | 'new' | null) => { keepDraft(qc, userId, 'combo', undefined); setKept(undefined); setEditingState(next); };
  const remove = useOnceMutation({
    mutationFn: (id: string) => api.deleteCombo(id),
    onSuccess: () => { setEditing(null); return qc.invalidateQueries(); },
  });
  const exName = Object.fromEntries((exercises.data ?? []).map((e) => [e.id, e.name]));
  return <Panel as="section" className="card">
    <div className="sec-h"><h3>Combo của nhóm</h3>
      {!editing && <ActionButton type="button" className="btn sm" onClick={() => setEditing('new')}>+ Tạo combo</ActionButton>}</div>
    <p className="small muted">Một vòng gồm nhiều bài làm liền nhau. Khi giao bài, chọn combo và nhập số vòng.</p>
    {(combos.data ?? []).map((c) => <div key={c.id} className="row combo-entry">
      <b>{c.code}</b><span className="grow small">{comboText(c.parts, exName)}</span>
      {!editing && <ActionButton type="button" className="btn sm" aria-label={`Sửa combo ${c.code}`} onClick={() => setEditing(c)}>Sửa</ActionButton>}
    </div>)}
    {editing && <ComboEditor key={editing === 'new' ? editing : editing.id} combo={editing === 'new' ? null : editing} start={kept?.form}
      onChange={(form) => keepDraft(qc, userId, 'combo', { editing, form } satisfies Kept<Combo, ComboForm>)}
      onDone={() => setEditing(null)} onDelete={editing === 'new' ? undefined : () => remove.mutate(editing.id)} deleting={remove.isPending} />}
    {remove.error && <p className="err" role="alert">{errorText(remove.error)}</p>}
  </Panel>;
}

function LessonEditor({ lesson, start, onChange, onDone }: {
  lesson: Lesson | null; start?: LessonForm; onChange: (form: LessonForm) => void; onDone: () => void;
}) {
  const exercises = useQuery({ queryKey: ['exercises'], queryFn: () => api.exercises() });
  const combos = useQuery({ queryKey: ['combos'], queryFn: () => api.combos() });
  const qc = useQueryClient();
  const [name, setName] = useState(start?.name ?? lesson?.name ?? '');
  const [note, setNote] = useState(start?.note ?? lesson?.note ?? '');
  const [rows, setRows] = useState<Row[]>(start ? start.rows : lesson
    ? lesson.items.map((i) => ({ section: i.section, pick: i.combo ? `combo:${i.combo}` : (i.exercise ?? ''), sets: i.sets, reps: i.reps }))
    : [blankRow()]);
  const [error, setError] = useState('');
  const set = (i: number, patch: Partial<Row>) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const save = useOnceMutation({
    mutationFn: () => {
      const items: ItemInput[] = rows.map((r) => ({
        section: r.section, exercise: r.pick.startsWith('combo:') ? null : r.pick,
        combo: r.pick.startsWith('combo:') ? r.pick.slice(6) : null, sets: r.sets, reps: r.reps,
      }));
      return api.saveLesson(lesson?.id ?? null, name.trim(), note.trim(), items);
    },
    onSuccess: () => { onDone(); return qc.invalidateQueries(); },
    onError: (e) => setError(errorText(e)),
  });
  useEffect(() => { onChange({ name, note, rows }); }, [name, note, rows]); // eslint-disable-line react-hooks/exhaustive-deps
  const unitOf = (r: Row) => r.pick.startsWith('combo:') ? 'round' : (exercises.data ?? []).find((e) => e.id === r.pick)?.unit ?? 'rep';
  const nameOf = (r: Row) => (r.pick.startsWith('combo:') ? (combos.data ?? []).find((c) => c.id === r.pick.slice(6))?.code
    : (exercises.data ?? []).find((e) => e.id === r.pick)?.name) ?? 'Bài';
  const problemOf = (r: Row) => r.pick ? rowProblem({ sets: r.sets, reps: r.reps, unit: unitOf(r) }) : null;
  const reasonFor = (r: Row, i: number) => {
    if (!r.pick) return pickExercise(i + 1, rows.length);
    const problem = problemOf(r);
    return problem && wrongNumber(nameOf(r), i + 1, unitWords(unitOf(r))[problem] ?? '');
  };
  const blocker = !name.trim() ? 'Nhập tên giáo án.' : rows.map(reasonFor).find(Boolean) ?? null;

  return (
    <div className="editor">
      <label className="field"><span>Tên giáo án</span><Input value={name} onChange={(e) => setName(e.target.value)} /></label>
      <ol className="plain ed-rows">
        {rows.map((r, i) => (
          <li key={i} className="ed-row">
            <label className="field"><span>{`Phần ${i + 1}`}</span>
              <Select value={r.section} onChange={(e) => set(i, { section: e.target.value as Section })}>
                {(Object.keys(SECTION_NAME) as Section[]).map((s) => <option key={s} value={s}>{SECTION_NAME[s]}</option>)}
              </Select></label>
            <label className="field"><span>{`Bài ${i + 1}`}</span>
              <Select value={r.pick} onChange={(e) => set(i, { pick: e.target.value })}>
                <option value="">Chọn bài…</option>
                <optgroup label="Bài tập">{(exercises.data ?? []).map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</optgroup>
                {(combos.data ?? []).length > 0 &&
                  <optgroup label="Combo">{(combos.data ?? []).map((c) => <option key={c.id} value={`combo:${c.id}`}>{c.code}</option>)}</optgroup>}
              </Select></label>
            <div className="row">
              <label className="field"><span>{`Hiệp ${i + 1}`}</span>
                <Input type="number" inputMode="numeric" min={1} aria-invalid={problemOf(r) === 'sets' ? true : undefined} value={r.sets || ''} onChange={(e) => set(i, { sets: Number(e.target.value) })} /></label>
              <label className="field"><span>{`Rep/giây ${i + 1}`}</span>
                <Input type="number" inputMode="numeric" min={1} aria-invalid={problemOf(r) === 'reps' ? true : undefined} value={r.reps || ''} onChange={(e) => set(i, { reps: Number(e.target.value) })} /></label>
              {rows.length > 1 && <ActionButton type="button" className="btn ghost danger" aria-label={`Bỏ bài ${i + 1}`}
                onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))}>×</ActionButton>}
            </div>
            {r.pick && <span className="small muted">{dose({ sets: r.sets, reps: r.reps, unit: unitOf(r) })}</span>}
          </li>
        ))}
      </ol>
      <ActionButton type="button" className="btn ghost" onClick={() => setRows((rs) => [...rs, blankRow(rs[rs.length - 1]?.section)])}>+ Thêm bài</ActionButton>
      <label className="field"><span>Ghi chú</span><Textarea value={note} onChange={(e) => setNote(e.target.value)} /></label>
      {error && <p className="err" role="alert">{error}</p>}
      {blocker && <p className="small muted" id="lesson-blocker">{blocker}</p>}
      <div className="row">
        <ActionButton type="button" className="btn pri" aria-describedby={blocker ? 'lesson-blocker' : undefined} disabled={Boolean(blocker) || save.isPending} onClick={() => save.mutate()}>Lưu giáo án</ActionButton>
        <ActionButton type="button" className="btn" onClick={onDone}>Hủy</ActionButton>
      </div>
    </div>
  );
}

function ComboEditor({ combo, start, onChange, onDone, onDelete, deleting }: {
  combo: Combo | null; start?: ComboForm; onChange: (form: ComboForm) => void; onDone: () => void; onDelete?: () => void; deleting: boolean;
}) {
  const exercises = useQuery({ queryKey: ['exercises'], queryFn: () => api.exercises() });
  const qc = useQueryClient();
  const [code, setCode] = useState(start?.code ?? combo?.code ?? '');
  const [parts, setParts] = useState<ComboPart[]>(start?.parts ?? combo?.parts ?? [{ exercise: '', reps: 5 }]);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(false);
  const set = (i: number, patch: Partial<ComboPart>) => setParts((ps) => ps.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  const save = useOnceMutation({
    mutationFn: () => api.saveCombo(combo?.id ?? null, code.trim(), parts),
    onSuccess: () => { onDone(); return qc.invalidateQueries(); },
    onError: (e) => setError(errorText(e)),
  });
  useEffect(() => { onChange({ code, parts }); }, [code, parts]); // eslint-disable-line react-hooks/exhaustive-deps
  const nameOf = (p: ComboPart) => (exercises.data ?? []).find((e) => e.id === p.exercise)?.name ?? 'Bài';
  const blocker = !code.trim() ? 'Nhập mã combo.' : parts.map((p, i) => !p.exercise ? pickExercise(i + 1, parts.length)
    : isCount(p.reps) ? null : wrongNumber(nameOf(p), i + 1, 'rep')).find(Boolean) ?? null;
  return (
    <div className="editor">
      <label className="field"><span>Mã combo</span><Input value={code} maxLength={12} onChange={(e) => setCode(e.target.value)} placeholder="5md" /></label>
      {parts.map((p, i) => (
        <div key={i} className="combo-row">
          <label className="field"><span>{`Bài trong vòng ${i + 1}`}</span>
            <Select value={p.exercise} onChange={(e) => set(i, { exercise: e.target.value })}>
              <option value="">Chọn bài…</option>
              {(exercises.data ?? []).map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
            </Select></label>
          <label className="field"><span>{`Số rep ${i + 1}`}</span>
            <Input type="number" inputMode="numeric" min={1} aria-invalid={p.exercise && !isCount(p.reps) ? true : undefined} value={p.reps || ''} onChange={(e) => set(i, { reps: Number(e.target.value) })} /></label>
          {parts.length > 1 && <ActionButton type="button" className="btn ghost" aria-label={`Xóa bài ${i + 1} khỏi combo`}
            onClick={() => setParts((current) => current.filter((_, j) => j !== i))}>×</ActionButton>}
        </div>
      ))}
      <ActionButton type="button" className="btn ghost" onClick={() => setParts((ps) => [...ps, { exercise: '', reps: 10 }])}>+ Thêm bài vào vòng</ActionButton>
      {error && <p className="err" role="alert">{error}</p>}
      {blocker && <p className="small muted" id="combo-blocker">{blocker}</p>}
      <div className="row">
        <ActionButton type="button" className="btn pri" aria-describedby={blocker ? 'combo-blocker' : undefined} disabled={Boolean(blocker) || save.isPending} onClick={() => save.mutate()}>Lưu combo</ActionButton>
        <ActionButton type="button" className="btn" onClick={onDone}>Hủy</ActionButton>
        {onDelete && <ActionButton type="button" className="btn danger" disabled={deleting}
          onClick={() => confirm ? onDelete() : setConfirm(true)}>{confirm ? 'Xác nhận xóa combo' : 'Xóa combo'}</ActionButton>}
      </div>
    </div>
  );
}
