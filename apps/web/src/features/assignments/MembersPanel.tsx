import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { dayLabel } from '@calis/domain';
import { useState } from 'react';
import { api } from '../../shared/api';
import type { Level, RosterRow } from '../../shared/api/types';
import { BODY_METRIC, errorText, LEVEL_NAME, pct, TEST_NAME, WEEKDAY_FULL } from '../../shared/labels';
import { WeekdayPicker } from '../../shared/WeekdayPicker';

const LEVELS = Object.keys(LEVEL_NAME) as Level[];
const daysText = (days: number[]) => [1, 2, 3, 4, 5, 6, 0].filter((d) => days.includes(d)).map((d) => WEEKDAY_FULL[d]).join(', ');

/** Leader: member list with detail, level defaults and the invite code. */
export function MembersPanel() {
  const today = api.today();
  const roster = useQuery({ queryKey: ['roster', today], queryFn: () => api.roster(today) });
  const [open, setOpen] = useState<string | null>(null);
  return (
    <>
      <section className="card"><h3>Thành viên</h3>
        <ul className="plain mem-list">
          {(roster.data ?? []).map((r) => (
            <li key={r.userId}>
              <button type="button" className="mem-row" aria-expanded={open === r.userId}
                onClick={() => setOpen((o) => (o === r.userId ? null : r.userId))}>
                <b>{r.name}</b><span className="small muted">{LEVEL_NAME[r.level]}</span>
              </button>
              {open === r.userId && <MemberDetailView member={r} />}
            </li>
          ))}
        </ul>
      </section>
      <LevelDefaults />
      <InviteCard />
    </>
  );
}

function MemberDetailView({ member }: { member: RosterRow }) {
  const qc = useQueryClient();
  const detail = useQuery({ queryKey: ['member', member.userId], queryFn: () => api.memberDetail(member.userId) });
  const [editDays, setEditDays] = useState<number[] | null>(null);
  const [error, setError] = useState('');
  const opts = { onSuccess: () => qc.invalidateQueries(), onError: (e: unknown) => setError(errorText(e)) };
  const level = useMutation({ mutationFn: (l: Level) => api.setLevel(member.userId, l), ...opts });
  const days = useMutation({
    mutationFn: (d: number[] | null) => api.leaderSetTrainingDays(member.userId, d), ...opts,
    onSuccess: () => { setEditDays(null); return qc.invalidateQueries(); },
  });
  const d = detail.data;
  if (!d) return <p className="small muted">Đang tải…</p>;
  const rate = d.attendance.planned ? Math.round((d.attendance.done / d.attendance.planned) * 100) : 0;

  return (
    <div className="mem-detail">
      <div><span className="lab">Chuyên cần 28 ngày</span>
        <p>{d.attendance.planned ? `${d.attendance.done}/${d.attendance.planned} ngày · ${rate}%` : 'Chưa có ngày tập'}</p></div>

      <label className="field"><span>Level</span>
        <select value={member.level} onChange={(e) => level.mutate(e.target.value as Level)}>
          {LEVELS.map((l) => <option key={l} value={l}>{LEVEL_NAME[l]}</option>)}
        </select></label>

      <div><span className="lab">Ngày tập</span>
        {editDays ? (
          <>
            <WeekdayPicker value={editDays} onChange={setEditDays} />
            <div className="row">
              <button type="button" className="btn pri" disabled={editDays.length === 0 || days.isPending} onClick={() => days.mutate(editDays)}>Lưu, áp dụng từ hôm nay</button>
              <button type="button" className="btn" onClick={() => setEditDays(null)}>Hủy</button>
            </div>
          </>
        ) : (
          <>
            <p className="small">{daysText(d.planDays)}{d.ownPlan ? ' · lịch riêng' : ' · mặc định theo level'}</p>
            <div className="row">
              <button type="button" className="btn ghost" onClick={() => setEditDays(d.planDays)}>Đặt lịch riêng</button>
              {d.ownPlan && <button type="button" className="btn ghost" onClick={() => days.mutate(null)}>Về mặc định</button>}
            </div>
          </>
        )}</div>

      {d.tests.length > 0 && (
        <div><span className="lab">Kỷ lục</span>
          <ul className="plain kv">{d.tests.map((t) => <li key={t.test}><span>{TEST_NAME[t.test]}</span><b className="num">{t.best}</b></li>)}</ul></div>
      )}
      {d.body.length > 0 && (
        <div><span className="lab">Chỉ số cơ thể</span>
          <ul className="plain kv">{d.body.map((b) => (
            <li key={b.metric}><span>{BODY_METRIC[b.metric].name}</span>
              <b className="num">{b.lastValue !== null ? `${b.lastValue.toLocaleString('vi-VN')} ${BODY_METRIC[b.metric].unit}` : ''}
                {b.lastValue !== null && b.pctChange !== null ? ' · ' : ''}{b.pctChange !== null ? pct(b.pctChange) : ''}</b></li>
          ))}</ul></div>
      )}
      <div><span className="lab">Bài bỏ qua gần đây</span>
        {d.skips.length === 0 ? <p className="small muted">Không bỏ bài nào.</p> : (
          <ul className="plain">{d.skips.map((s, i) => <li key={i} className="small">{dayLabel(s.day)} · {s.exerciseName}: {s.reason}</li>)}</ul>
        )}</div>
      {error && <p className="err" role="alert">{error}</p>}
    </div>
  );
}

function LevelDefaults() {
  const qc = useQueryClient();
  const plans = useQuery({ queryKey: ['level-plans'], queryFn: () => api.levelPlans() });
  const [error, setError] = useState('');
  const save = useMutation({
    mutationFn: (v: { level: Level; days: number[] }) => api.setLevelPlan(v.level, v.days),
    onSuccess: () => qc.invalidateQueries(), onError: (e) => setError(errorText(e)),
  });
  return (
    <section className="card"><h3>Ngày tập mặc định theo level</h3>
      <p className="small muted">Áp dụng cho ai chưa tự chọn lịch.</p>
      {plans.data && LEVELS.map((l) => (
        <div key={l} className="field"><span>{LEVEL_NAME[l]}</span>
          <WeekdayPicker value={plans.data[l]} suffix={` của ${LEVEL_NAME[l]}`} disabled={save.isPending}
            onChange={(days) => days.length > 0 && save.mutate({ level: l, days })} /></div>
      ))}
      {error && <p className="err" role="alert">{error}</p>}
    </section>
  );
}

function InviteCard() {
  const invite = useMutation({ mutationFn: () => api.createInvite() });
  return (
    <section className="card"><h3>Mời thành viên mới</h3>
      {invite.data ? (
        <p><b className="invite-code">{invite.data}</b><br /><span className="small muted">Mã dùng được 7 ngày. Mã cũ đã hết hiệu lực.</span></p>
      ) : <p className="small muted">Bạn mới đăng nhập bằng email rồi nhập mã này để vào nhóm.</p>}
      <button type="button" className="btn" onClick={() => invite.mutate()}>{invite.data ? 'Tạo mã mới' : 'Tạo mã mời'}</button>
    </section>
  );
}
