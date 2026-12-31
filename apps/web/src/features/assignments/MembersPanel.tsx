import { Select } from '../../shared/ui/Select';
import { ActionButton } from '../../shared/ui/ActionButton';
import { Panel } from '../../shared/ui/Panel';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { dayLabel, planLabel } from '@calis/domain';
import { useRef, useState } from 'react';
import { api } from '../../shared/api';
import type { Level, MemberSchedule } from '../../shared/api/types';
import { Avatar } from '../../shared/Avatar';
import { byVariables, useOnceMutation } from '../../shared/useOnceMutation';
import { BODY_METRIC, errorText, LEVEL_NAME, pct, TEST_NAME } from '../../shared/labels';
import { WeekdayPicker } from '../../shared/WeekdayPicker';
import { useMe } from '../../shared/useMe';

const LEVELS = Object.keys(LEVEL_NAME) as Level[];
const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];

/** Leader: group defaults, member schedules, profiles and the invite code. */
export function MembersPanel({ onAssign, onProfileChange, initialProfile }: {
  onAssign?: (member: string) => void; onProfileChange?: (member: string | null) => void; initialProfile?: string | null;
} = {}) {
  const qc = useQueryClient();
  const members = useQuery({ queryKey: ['member-schedules'], queryFn: () => api.memberSchedules() });
  const plans = useQuery({ queryKey: ['level-plans'], queryFn: () => api.levelPlans() });
  const [open, setOpen] = useState<string | null>(initialProfile ?? null);
  const defaults = useOnceMutation({
    key: ({ level }) => level,
    value: ({ days }) => JSON.stringify(days),
    mutationFn: (v: { level: Level; days: number[] }) => api.setLevelPlan(v.level, v.days),
    onSuccess: () => qc.invalidateQueries(),
  });
  const profile = members.data?.find((member) => member.user_id === open);
  const showProfile = (id: string | null) => {
    setOpen(id);
    onProfileChange?.(id);
    document.body.scrollIntoView?.();
  };
  if (profile) {
    return <MemberDetailView member={profile} onBack={() => showProfile(null)} onAssign={onAssign} />;
  }

  return (
    <>
      <Panel as="section" className="card"><h3>Ngày tập mặc định của nhóm</h3>
        <p className="small muted">Lịch mặc định cho ai chưa tự chọn. Mọi người tự đổi lịch của mình trong tab Tôi.</p>
        {plans.data && LEVELS.map((level) => {
          const days = plans.data[level];
          const count = members.data?.filter((m) => m.level === level).length;
          return <div key={level} className="plan-edit">
            <div className="sec-h"><b>Nhóm {LEVEL_NAME[level]} {count !== undefined && <span className="small muted">· {count} người</span>}</b>
              <span className="small muted">{days.length} buổi/tuần</span>
            </div>
            <SchedulePicker days={days} suffix={` của ${LEVEL_NAME[level]}`} disabled={defaults.isPending}
              onChange={(next) => defaults.mutate({ level, days: next })} />
          </div>;
        })}
        {(plans.error || defaults.error) && <p className="err" role="alert">{errorText(plans.error ?? defaults.error)}</p>}
      </Panel>
      <Panel as="section" className="card"><h3>Từng thành viên</h3>
        <p className="small muted">Bấm vào tên để xem hồ sơ: chỉ số tập, kỹ năng, chuyên cần, bài hay bỏ qua. Chỉ số cơ thể hiện theo lựa chọn chia sẻ của từng người.</p>
        {members.isPending && <p className="small muted">Đang tải…</p>}
        {members.error && <p className="err" role="alert">{errorText(members.error)}</p>}
        <ul className="plain mem-list">
          {(members.data ?? []).map((member) => (
            <MemberScheduleRow key={member.user_id} member={member} onOpen={() => showProfile(member.user_id)} />
          ))}
        </ul>
      </Panel>
      <InviteCard />
    </>
  );
}

function SchedulePicker({ days, suffix, disabled, onChange }: {
  days: number[]; suffix: string; disabled: boolean; onChange: (days: number[]) => void;
}) {
  const every = days.length === 7;
  const custom = useRef<number[] | null>(null);
  return (
    <>
      <div className="seg" role="group" aria-label={`Kiểu lịch${suffix}`}>
        <ActionButton type="button" aria-pressed={every} disabled={disabled} onClick={() => {
          if (!every) { custom.current = days; onChange(EVERY_DAY); }
        }}>Tập mỗi ngày</ActionButton>
        <ActionButton type="button" aria-pressed={!every} disabled={disabled} onClick={() => {
          if (every) onChange(custom.current ?? [1, 3, 5]);
        }}>Chọn ngày trong tuần</ActionButton>
      </div>
      {!every && <WeekdayPicker value={days} suffix={suffix} disabled={disabled}
        onChange={(next) => { if (next.length) onChange(next); }} />}
    </>
  );
}

function MemberScheduleRow({ member, onOpen }: { member: MemberSchedule; onOpen: () => void }) {
  const qc = useQueryClient();
  const level = useOnceMutation({
    value: byVariables,
    mutationFn: (value: Level) => api.setLevel(member.user_id, value),
    onSuccess: () => qc.invalidateQueries(),
  });
  const schedule = useOnceMutation({
    value: byVariables,
    mutationFn: (days: number[] | null) => api.leaderSetTrainingDays(member.user_id, days),
    onSuccess: () => qc.invalidateQueries(),
  });
  const label = member.own_plan ? member.self_managed ? 'Tự chọn' : 'Lịch riêng' : 'Theo nhóm';
  const vice = member.role === 'vice_lead';
  const open = (
    <ActionButton type="button" className="mem-open" aria-label={`Xem hồ sơ ${member.name}`} onClick={onOpen}>
      <Avatar id={member.user_id} name={member.name} size="sm" />
      <span><b>{member.name}</b>{vice && <span className="small muted"> · Vice lead</span>} <span className="chev" aria-hidden="true">›</span></span>
    </ActionButton>
  );
  return (
    <li className={vice ? 'mem-plan mem-row-vice' : 'mem-plan'}>
      {vice && <div className="mem-name-line">{open}</div>}
      <div className="mem-plan-main">
        {!vice && open}
        <p className="small muted mem-plan-summary">{label} · {planLabel(member.days)}
          {member.pending_from && ` · đổi từ ${dayLabel(member.pending_from)}`}</p>
        <LevelSelect member={member} disabled={level.isPending || schedule.isPending} onChange={(value) => level.mutate(value)} />
      </div>
      {member.own_plan && <SchedulePicker days={member.days} suffix={` của ${member.name}`} disabled={schedule.isPending || level.isPending}
        onChange={(next) => schedule.mutate(next)} />}
      <ActionButton type="button" className="btn ghost sm mem-plan-action" disabled={schedule.isPending || level.isPending}
        onClick={() => schedule.mutate(member.own_plan ? null : member.days)}>
        {member.own_plan ? 'Bỏ lịch riêng, theo nhóm' : 'Đặt lịch riêng'}
      </ActionButton>
      {(level.error || schedule.error) && <p className="err" role="alert">{errorText(level.error ?? schedule.error)}</p>}
    </li>
  );
}

function LevelSelect({ member, disabled, onChange }: {
  member: MemberSchedule; disabled: boolean; onChange: (level: Level) => void;
}) {
  return <Select aria-label={`Level của ${member.name}`} value={member.level} disabled={disabled}
    onChange={(e) => onChange(e.target.value as Level)}>
    {LEVELS.map((level) => <option key={level} value={level}>{LEVEL_NAME[level]}</option>)}
  </Select>;
}

function MemberDetailView({ member, onBack, onAssign }: {
  member: MemberSchedule; onBack: () => void; onAssign?: (member: string) => void;
}) {
  const qc = useQueryClient();
  const detail = useQuery({ queryKey: ['member', member.user_id], queryFn: () => api.memberDetail(member.user_id) });
  const level = useOnceMutation({
    value: byVariables,
    mutationFn: (value: Level) => api.setLevel(member.user_id, value),
    onSuccess: () => qc.invalidateQueries(),
  });
  const me = useMe();
  const vice = useOnceMutation({
    value: byVariables,
    mutationFn: (on: boolean) => api.setViceLead(member.user_id, on),
    onSettled: () => qc.invalidateQueries(),
  });
  const d = detail.data;
  const rate = d?.attendance.planned ? Math.round((d.attendance.done / d.attendance.planned) * 100) : 0;
  return (
    <>
      <ActionButton type="button" className="btn ghost back" onClick={onBack}>← Thành viên</ActionButton>
      <div className="row">
        <Avatar id={member.user_id} name={member.name} size="lg" />
        <div className="grow"><h2>{member.name}</h2><p className="lvl">{planLabel(member.days)}{member.own_plan && ' (lịch riêng)'}</p></div>
      </div>
      <Panel as="section" className="card">
        <div className="row level-row">
          <label className="field grow"><span>Level</span>
            <LevelSelect member={member} disabled={level.isPending} onChange={(value) => level.mutate(value)} />
          </label>
          {onAssign && <ActionButton type="button" className="btn pri" onClick={() => onAssign(member.user_id)}>Giao bài riêng</ActionButton>}
        </div>
        {me.data?.role === 'leader' && member.role !== 'leader' && (
          <ActionButton type="button" className="btn" disabled={vice.isPending} onClick={() => vice.mutate(member.role !== 'vice_lead')}>
            {member.role === 'vice_lead' ? 'Thôi vice lead' : 'Đặt làm vice lead'}
          </ActionButton>
        )}
        {level.error && <p className="err" role="alert">{errorText(level.error)}</p>}
        {vice.error && <p className="err" role="alert">{errorText(vice.error)}</p>}
      </Panel>
      {detail.error && <p className="err" role="alert">{errorText(detail.error)}</p>}
      {detail.isPending && <p className="small muted">Đang tải…</p>}
      {d && <Panel as="section" className="card mem-detail">
        <div><span className="lab">Chuyên cần 28 ngày</span>
          <p>{d.attendance.planned ? `${d.attendance.done}/${d.attendance.planned} ngày · ${rate}%` : 'Chưa có ngày tập'}</p></div>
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
      </Panel>}
    </>
  );
}

function InviteCard() {
  const qc = useQueryClient();
  const current = useQuery({ queryKey: ['active-invite'], queryFn: () => api.activeInvite() });
  const [copied, setCopied] = useState('');
  const invite = useOnceMutation({ mutationFn: () => api.createInvite(), onSuccess: () => {
    setCopied('');
    return qc.invalidateQueries({ queryKey: ['active-invite'] });
  } });
  const code = current.data?.code ?? invite.data;
  const expires = current.data?.expiresAt;
  return (
    <Panel as="section" className="card"><h3>Mời thành viên mới</h3>
      {code ? <><div className="row"><b className="invite-code">{code}</b>
        <ActionButton className="btn sm" onClick={async () => {
          try { await navigator.clipboard.writeText(code); setCopied('Đã sao chép mã.'); }
          catch { setCopied('Hãy chọn và sao chép mã bên trên.'); }
        }}>Sao chép</ActionButton></div>
        <p className="small muted">Mã dùng được 7 ngày.{expires && ` Hết hạn ${new Date(expires).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}.`}</p>
      </> : <p className="small muted">Bạn mới đăng nhập bằng email rồi nhập mã này để vào nhóm.</p>}
      {copied && <p className="small" role="status">{copied}</p>}
      {(current.error || invite.error) && <p className="err" role="alert">{errorText(current.error ?? invite.error)}</p>}
      <ActionButton className="btn" loading={invite.isPending} onClick={() => invite.mutate()}>{code ? 'Tạo mã mới' : 'Tạo mã mời'}</ActionButton>
    </Panel>
  );
}
