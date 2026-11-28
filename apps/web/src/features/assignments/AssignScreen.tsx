import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { addDays, dayLabel, WEEKDAY_SHORT, weekday } from '@calis/domain';
import { useState } from 'react';
import { api } from '../../shared/api';
import type { Level } from '../../shared/api/types';
import { errorText, LEVEL_NAME } from '../../shared/labels';
import { LibraryPanel } from './LibraryPanel';
import { MembersPanel } from './MembersPanel';
import { useMe } from '../../shared/useMe';

const LEVELS = LEVEL_NAME;

type Tab = 'assign' | 'library' | 'members';
const TABS: Array<[Tab, string]> = [['assign', 'Giao bài'], ['library', 'Thư viện'], ['members', 'Thành viên']];

/** Leader workspace: assigning, the lesson library and members. */
export function AssignScreen() {
  const me = useMe();
  const [tab, setTab] = useState<Tab>('assign');
  if (me.data && me.data.role !== 'leader') return <div className="screen"><p className="muted">Chỉ trưởng nhóm giao bài.</p></div>;
  return (
    <div className="screen">
      <header className="screen-head"><h2>Quản lý</h2></header>
      <div className="seg" role="group" aria-label="Mục quản lý">
        {TABS.map(([t, label]) => <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)}>{label}</button>)}
      </div>
      {tab === 'assign' && <AssignPanel />}
      {tab === 'library' && <LibraryPanel />}
      {tab === 'members' && <MembersPanel />}
    </div>
  );
}

function AssignPanel() {
  const me = useMe();
  const today = api.today();
  const qc = useQueryClient();
  const plan = useQuery({ queryKey: ['plan'], queryFn: () => api.planOverview(), enabled: me.data?.role === 'leader' });
  const lessons = useQuery({ queryKey: ['lessons'], queryFn: () => api.lessons(), enabled: me.data?.role === 'leader' });
  const roster = useQuery({ queryKey: ['roster', today], queryFn: () => api.roster(today), enabled: me.data?.role === 'leader' });
  const [target, setTarget] = useState('level:mid');
  const [lessonId, setLessonId] = useState('');
  const [dates, setDates] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [message, setMessage] = useState('');
  const assign = useMutation({
    mutationFn: () => {
      const [kind, id] = target.split(':') as ['level' | 'member', string];
      const lesson = lessons.data!.find((l) => l.id === lessonId)!;
      return api.assignWorkout({ level: kind === 'level' ? (id as Level) : null, user: kind === 'member' ? id : null },
        [...dates].sort(), lesson.items.map(({ section, exercise, combo, sets, reps }) => ({ section, exercise, combo, sets, reps })), note.trim());
    },
    onSuccess: (n) => { setMessage(`Đã giao bài cho ${n} ngày.`); setDates([]); return qc.invalidateQueries(); },
    onError: (e) => setMessage(errorText(e)),
  });

  const missing = new Set((plan.data ?? []).filter((c) => c.state === 'missing').map((c) => c.day)).size;
  const next14 = Array.from({ length: 14 }, (_, i) => addDays(today, i));

  return (
    <>
      <section className="card"><div className="sec-h"><h3>Kế hoạch 7 ngày tới</h3>
        <span className="small muted">{missing ? `Còn ${missing} ngày chưa giao` : 'Đã giao đủ'}</span></div>
        <div className="pgrid" role="table" aria-label="Kế hoạch">
          {(plan.data ?? []).map((c) => (
            <span key={`${c.day}-${c.level}`} role="cell" className={`pg ${c.state}`} title={`${LEVELS[c.level]} · ${dayLabel(c.day)}`}>
              {c.state === 'assigned' ? '✓' : c.state === 'missing' ? '+' : '–'}
            </span>
          ))}
        </div>
      </section>

      <section className="card"><h3>Giao bài mới</h3>
        <label className="field"><span>Giao cho</span>
          <select value={target} onChange={(e) => setTarget(e.target.value)}>
            <optgroup label="Theo nhóm level">{(Object.keys(LEVELS) as Level[]).map((l) => <option key={l} value={`level:${l}`}>Nhóm {LEVELS[l]}</option>)}</optgroup>
            <optgroup label="Từng thành viên">{(roster.data ?? []).map((r) => <option key={r.userId} value={`member:${r.userId}`}>{r.name}</option>)}</optgroup>
          </select></label>
        <label className="field"><span>Giáo án</span>
          <select value={lessonId} onChange={(e) => setLessonId(e.target.value)}>
            <option value="">Chọn giáo án…</option>
            {(lessons.data ?? []).map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select></label>
        <div className="field"><span>Áp dụng cho các ngày</span>
          <div className="dategrid">
            {next14.map((d) => (
              <button key={d} type="button" className="dc" aria-pressed={dates.includes(d)}
                onClick={() => setDates((l) => (l.includes(d) ? l.filter((x) => x !== d) : [...l, d]))}>
                {`${WEEKDAY_SHORT[weekday(d)]} ${Number(d.slice(8))}`}
              </button>
            ))}
          </div></div>
        <label className="field"><span>Ghi chú cho người tập</span><textarea value={note} onChange={(e) => setNote(e.target.value)} /></label>
        {message && <p className="small" role="status">{message}</p>}
        <button type="button" className="btn pri" disabled={!lessonId || dates.length === 0 || assign.isPending} onClick={() => assign.mutate()}>
          {dates.length ? `Giao bài cho ${dates.length} ngày` : 'Chọn ngày để giao bài'}
        </button>
      </section>
    </>
  );
}
