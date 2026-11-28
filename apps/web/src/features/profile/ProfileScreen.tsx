import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { addDays, dayLabel, planLabel } from '@calis/domain';
import { useEffect, useState } from 'react';
import { api } from '../../shared/api';
import { TEST_NAME, WEEKDAY_FULL } from '../../shared/labels';
import { useMe } from '../../shared/useMe';
import { NotificationSettings } from './NotificationSettings';

const ORDER = [1, 2, 3, 4, 5, 6, 0];
const AREA = { pull: 'Kéo', push: 'Đẩy', core: 'Core' } as const;

/** Secondary 2: streak or weekly count, strengths, tests, and settings rows (training days, notifications). */
export function ProfileScreen() {
  const me = useMe();
  const id = me.data?.id;
  const daily = (me.data?.planDays.length ?? 0) === 7;
  const streak = useQuery({ queryKey: ['streak', id], queryFn: () => api.streak(id!), enabled: Boolean(id) && daily });
  const week = useQuery({ queryKey: ['week', id], queryFn: () => api.weekCount(id!), enabled: Boolean(id) && !daily });
  const tests = useQuery({ queryKey: ['tests', id], queryFn: () => api.testSummary(id!), enabled: Boolean(id) });
  const strengths = useQuery({ queryKey: ['strengths', id], queryFn: () => api.strengths(id!), enabled: Boolean(id) });
  const [open, setOpen] = useState<string | null>(null);
  if (!me.data) return null;

  return (
    <div className="screen">
      <header className="screen-head"><h2>{me.data.name}</h2>
        <p className="lvl">{me.data.role === 'leader' ? 'Trưởng nhóm · ' : ''}{planLabel(me.data.planDays)}</p></header>

      <section className="tile t-habit" aria-label="Tiến độ">
        {daily ? (<><span className="lab">Chuỗi tập mỗi ngày</span><span className="t-big">{streak.data ?? 0}</span><span>ngày liên tục</span></>)
          : (<><span className="lab">Tuần này</span><span className="t-big">{`${week.data?.done ?? 0}/${week.data?.planned ?? 0}`}</span><span>buổi</span></>)}
      </section>

      {(strengths.data ?? []).length > 0 && (
        <section className="card"><h3>Thế mạnh</h3>
          {strengths.data!.map((s) => (
            <div key={s.area} className="str-row"><span>{AREA[s.area]}</span>
              <div className="bar grow"><i style={{ width: `${Math.round(s.score * 100)}%` }} /></div><span>{Math.round(s.score * 100)}%</span></div>
          ))}
        </section>
      )}

      <section className="card"><h3>Chỉ số tập</h3>
        {(tests.data ?? []).length === 0 ? <p className="small muted">Chưa có kết quả test.</p> : (
          <ul className="plain">{tests.data!.map((t) => (
            <li key={t.test} className="metric-row"><span>{TEST_NAME[t.test]}</span><b>{t.latest}</b><small className="muted">PR {t.best}</small></li>
          ))}</ul>
        )}
      </section>

      <section className="card menu" aria-label="Cài đặt">
        <button type="button" className="menu-row" aria-label="Ngày tập" aria-expanded={open === 'days'} onClick={() => setOpen(open === 'days' ? null : 'days')}>
          <span className="grow">Ngày tập</span><span className="val">{planLabel(me.data.planDays)}</span><span aria-hidden="true">›</span></button>
        {open === 'days' && <TrainingDays current={me.data.pendingPlan?.days ?? me.data.planDays} today={api.today()} />}
        <NotificationSettings />
      </section>
    </div>
  );
}

function TrainingDays({ current, today }: { current: number[]; today: string }) {
  const qc = useQueryClient();
  const [days, setDays] = useState<number[]>(current);
  useEffect(() => setDays(current), [current]);
  const save = useMutation({ mutationFn: () => api.setMyTrainingDays([...days].sort((a, b) => a - b)), onSuccess: () => qc.invalidateQueries() });
  const toggle = (d: number) => setDays((l) => (l.includes(d) ? l.filter((x) => x !== d) : [...l, d]));
  return (
    <div className="menu-body">
      <div className="daypick">
        {ORDER.map((d) => (
          <button key={d} type="button" className="dp" aria-pressed={days.includes(d)} aria-label={WEEKDAY_FULL[d]} onClick={() => toggle(d)}>
            {['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][d]}
          </button>
        ))}
      </div>
      <p className="small muted">{days.length === 0 ? 'Chọn ít nhất một ngày tập.' : days.length === 7 ? 'Tập mỗi ngày · có streak.' : `${days.length} buổi/tuần · ngày không chọn là ngày nghỉ.`}</p>
      <button type="button" className="btn pri" disabled={days.length === 0 || save.isPending} onClick={() => save.mutate()}>
        {`Lưu, áp dụng từ ${dayLabel(addDays(today, 1))}`}
      </button>
    </div>
  );
}
