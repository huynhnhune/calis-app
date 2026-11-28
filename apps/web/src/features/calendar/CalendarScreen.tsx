import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { addDays, dayLabel, weekDays, WEEKDAY_SHORT } from '@calis/domain';
import { useState } from 'react';
import { api } from '../../shared/api';
import type { Mode, Session } from '../../shared/api/types';
import { errorText } from '../../shared/labels';
import { WorkoutCard } from './WorkoutCard';

const MODE_LABEL: Record<Mode, string> = { park: 'Tập ở công viên', self: 'Tự tập', rest: 'Nghỉ' };
const DEFAULT_TITLE = 'Buổi tập chung';

/** Primary screen: is there a park session on the selected day, who goes, and how do I train. */
export function CalendarScreen() {
  const today = api.today();
  const qc = useQueryClient();
  const [selected, setSelected] = useState(today);
  const [weekOffset, setWeekOffset] = useState(0);
  const [details, setDetails] = useState(false);
  const [error, setError] = useState('');
  const days = weekDays(addDays(today, weekOffset * 7));

  const sessions = useQuery({ queryKey: ['sessions', days[0]], queryFn: () => api.sessions(days[0]!, days[6]!) });
  const entry = useQuery({ queryKey: ['day', selected], queryFn: () => api.dayEntry(selected) });
  const assignment = useQuery({ queryKey: ['assignment', selected], queryFn: () => api.myAssignment(selected) });
  const roster = useQuery({ queryKey: ['roster', selected], queryFn: () => api.roster(selected) });
  const confirm = useMutation({
    mutationFn: (mode: Mode | null) => api.confirmDay(selected, mode),
    onSuccess: () => { setError(''); return qc.invalidateQueries(); },
    onError: (e) => setError(errorText(e)),
  });

  const session: Session | undefined = (sessions.data ?? [])
    .filter((s) => s.day === selected).sort((a, b) => Number(Boolean(a.cancelledReason)) - Number(Boolean(b.cancelledReason)))[0];
  const park = session && !session.cancelledReason ? session : undefined;
  const mode = entry.data?.mode ?? null;
  const done = Boolean(entry.data?.completedAt);
  const past = selected < today;
  const active = mode === 'park' || mode === 'self' || done;
  const counts = (roster.data ?? []).reduce<Record<string, number>>((acc, r) => ({ ...acc, [r.status]: (acc[r.status] ?? 0) + 1 }), {});

  return (
    <div className="screen">
      <header className="screen-head">
        <p className="muted small">{dayLabel(today)}</p>
        <h2>Lịch tập</h2>
      </header>

      <section className="card cal-card" aria-label="Lịch tuần">
        <div className="cal-top">
          <button type="button" className="btn ghost" aria-label="Tuần trước" onClick={() => setWeekOffset((w) => w - 1)}>‹</button>
          <b>{weekOffset === 0 ? 'Tuần này' : weekOffset === 1 ? 'Tuần sau' : weekOffset === -1 ? 'Tuần trước' : `${dayLabel(days[0]!)} – ${dayLabel(days[6]!)}`}</b>
          <button type="button" className="btn ghost" aria-label="Tuần sau" onClick={() => setWeekOffset((w) => w + 1)}>›</button>
        </div>
        <div className="cal-row">
          {days.map((d) => {
            const s = (sessions.data ?? []).find((x) => x.day === d);
            return (
              <button key={d} type="button" className={`cal-d ${d === selected ? 'sel' : ''} ${d === today ? 'today' : ''} ${d < today ? 'past' : ''}`}
                aria-pressed={d === selected} aria-label={dayLabel(d) + (s ? (s.cancelledReason ? ', buổi đã hủy' : ', có buổi tập chung') : '')}
                onClick={() => { setSelected(d); setDetails(false); }}>
                <small>{d === today ? 'Nay' : WEEKDAY_SHORT[new Date(`${d}T00:00:00Z`).getUTCDay()]}</small>
                <b>{Number(d.slice(8))}</b>
                <span className="mks">{s && <i className={`mk park ${s.cancelledReason ? 'cx' : ''}`} />}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className={`card hero ${park ? 'is-park' : ''}`} aria-label="Buổi tập trong ngày">
        {park ? (
          <div className="hero-line">
            <div className="grow">
              <b className="hp-t">{`${park.startTime} · Tập chung`}</b>
              {park.title !== DEFAULT_TITLE && <span className="small muted">{park.title}</span>}
              {park.place && <span className="small muted">{park.place}</span>}
            </div>
            {park.going.length > 0 && <span className="small">{park.going.length} người sẽ tập</span>}
          </div>
        ) : session ? (
          <div className="hero-line cx"><div className="grow"><b className="hp-t">{`${session.startTime} · Buổi tập chung đã hủy`}</b>
            <span className="small">{session.cancelledReason}</span></div></div>
        ) : (
          <div className="hero-line none"><b className="hp-t">Không có buổi ở công viên</b></div>
        )}

        {past ? (
          <p className="small muted">{done ? 'Bạn đã tập xong ngày này.' : mode ? `Bạn đã chọn: ${MODE_LABEL[mode]}.` : 'Bạn không xác nhận ngày này.'}</p>
        ) : done ? (
          <p className="my-state done">Đã hoàn thành buổi tập</p>
        ) : mode ? (
          <div className="my-state"><span>Bạn: <b>{MODE_LABEL[mode]}</b></span>
            <button type="button" className="btn ghost" onClick={() => confirm.mutate(null)}>Đổi</button></div>
        ) : (
          <>
            <p className="ask"><b>{selected === today ? 'Hôm nay' : dayLabel(selected)} bạn tập thế nào?</b></p>
            <div className="confirm-btns">
              {park && <button type="button" className="btn pri wide" onClick={() => confirm.mutate('park')}>Tập ở công viên</button>}
              <button type="button" className={`btn ${park ? '' : 'pri'}`} onClick={() => confirm.mutate('self')}>Tự tập</button>
              <button type="button" className="btn" onClick={() => confirm.mutate('rest')}>Nghỉ</button>
            </div>
          </>
        )}
        {error && <p className="err" role="alert">{error}</p>}

        {(park || !(selected === today && active)) && (
          <button type="button" className="disclose" aria-expanded={details} onClick={() => setDetails((v) => !v)}>
            <span>{details ? 'Thu gọn' : 'Chi tiết'}</span><span aria-hidden="true">{details ? '−' : '›'}</span>
          </button>
        )}
        {details && (
          <div className="hero-more">
            {park && <div><span className="lab">Ai sẽ tập · {park.going.length}</span>
              <p className="small">{park.going.map((g) => g.name).join(', ') || 'Chưa có ai'}</p></div>}
            {park?.plan && <div><span className="lab">Kế hoạch buổi chung</span><p className="small">{park.plan}</p></div>}
            {!(selected === today && active) && (
              <div><span className="lab">Bài tập</span>
                {assignment.data ? <ul className="plain">{assignment.data.items.map((i) => <li key={i.position}>{i.name}</li>)}</ul>
                  : <p className="small muted">Chưa có bài cho ngày này.</p>}</div>
            )}
          </div>
        )}
      </section>

      {selected === today && active && assignment.data && <WorkoutCard assignment={assignment.data} entry={entry.data ?? null} />}
      {selected === today && active && assignment.isSuccess && !assignment.data &&
        <section className="card"><p className="muted">Anh Phi Le chưa giao bài cho hôm nay.</p></section>}

      <section className="card" aria-label="Cả nhóm">
        <b>{selected === today ? 'Cả nhóm hôm nay' : `Cả nhóm · ${dayLabel(selected)}`}</b>
        <p className="small muted">
          {[counts.park && `${counts.park} công viên`, counts.self && `${counts.self} tự tập`, counts.none && `${counts.none} chưa xác nhận`, counts.rest && `${counts.rest} nghỉ`]
            .filter(Boolean).join(' · ') || 'Chưa ai xác nhận'}
        </p>
      </section>
    </div>
  );
}
