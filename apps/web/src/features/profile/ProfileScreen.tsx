import { ConfirmDialog } from '../../shared/ui/ConfirmDialog';
import { Icon } from '../../shared/icons';
import { Select } from '../../shared/ui/Select';
import { Input } from '@chakra-ui/react';
import { Progress } from '@chakra-ui/react';
import { ActionButton } from '../../shared/ui/ActionButton';
import { Panel } from '../../shared/ui/Panel';
import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { addDays, dayLabel, planLabel, weekDays } from '@calis/domain';
import { useEffect, useState } from 'react';
import { api, trial } from '../../shared/api';
import type { BodyMetric, Me, ProfileData, TestName } from '../../shared/api/types';
import { PhotoImg } from '../../shared/PhotoParts';
import { Avatar } from '../../shared/Avatar';
import { BODY_METRIC, errorText, LEVEL_NAME, SKILL_NAME, TEST_NAME, WEEKDAY_FULL } from '../../shared/labels';
import { useMe } from '../../shared/useMe';
import { ROLE_LABEL } from '../../shared/roles';
import { NotificationSettings } from './NotificationSettings';
import { type UnsavedWorkout, unsavedWorkout } from '../../shared/keptWork';
import { useSignOut } from '../../shared/useSignOut';
import { byVariables, useOnceMutation } from '../../shared/useOnceMutation';

const ORDER = [1, 2, 3, 4, 5, 6, 0];
const AREA = { pull: 'Kéo', push: 'Đẩy', core: 'Core' } as const;
const SKILLS = {
  front_lever: ['Tuck', 'Advanced tuck', 'One leg', 'Straddle', 'Full'],
  planche: ['Lean', 'Tuck', 'Advanced tuck', 'Straddle', 'Full'],
  handstand: ['Tựa tường', 'Tự do 10s', 'Tự do 30s', 'Handstand push-up', 'Press'],
  muscle_up: ['Negative', 'Có đà', 'Strict 1 rep', 'Strict 3 rep', 'Strict 5 rep'],
};
type Skill = keyof typeof SKILLS;
const SKILL_KEYS = Object.keys(SKILLS) as Skill[];
// Shown as tiles at the top of the tab; "Chỉ số khác" lists the rest so no number appears twice.
const HIGHLIGHT_TESTS: TestName[] = ['pullup', 'pushup'];
const HIGHLIGHT_BODY: BodyMetric[] = ['weight', 'waist'];
const testUnit = (test: TestName) => test === 'plank' || test === 'hang' ? 's' : 'rep';
const number = (n: number) => n.toLocaleString('vi-VN', { maximumFractionDigits: 2 });

export function ProfileScreen() {
  const me = useMe();
  if (!me.data) return null;
  return <ProfileContent key={me.data.id} me={me.data} />;
}

function ProfileContent({ me }: { me: Me }) {
  const { id } = me;
  const today = api.today();
  const daily = me.planDays.length === 7;
  const qc = useQueryClient();
  const streak = useQuery({ queryKey: ['streak', id], queryFn: () => api.streak(id), enabled: daily });
  const week = useQuery({ queryKey: ['week', id], queryFn: () => api.weekCount(id), enabled: !daily });
  const profile = useQuery({ queryKey: ['profile-data', id], queryFn: () => api.profileData() });
  const tests = useQuery({ queryKey: ['tests', id], queryFn: () => api.testSummary(id) });
  const strengths = useQuery({ queryKey: ['strengths', id], queryFn: () => api.strengths(id) });
  const challenges = useQuery({ queryKey: ['challenges'], queryFn: () => api.challenges() });
  const days = weekDays(today);
  const weekEntries = useQueries({ queries: days.map((day) => ({
    queryKey: ['day', day], queryFn: () => api.dayEntry(day), enabled: day <= today,
  })) });
  const advance = useOnceMutation({
    key: (skill) => skill,
    mutationFn: (skill: Skill) => api.advanceSkill(skill),
    onMutate: async (skill) => {
      await qc.cancelQueries({ queryKey: ['profile-data', id] });
      const before = qc.getQueryData<ProfileData>(['profile-data', id]);
      if (before) {
        const current = before.skills.find((s) => s.skill === skill);
        const skills = current ? before.skills.map((s) => s.skill === skill ? { ...s, stage: s.stage + 1 } : s)
          : [...before.skills, { skill, stage: 1, best: null, achieved_on: today }];
        qc.setQueryData<ProfileData>(['profile-data', id], { ...before, skills });
      }
      return { before };
    },
    onError: (_, __, ctx) => { if (ctx?.before) qc.setQueryData(['profile-data', id], ctx.before); },
    onSettled: () => qc.invalidateQueries({ predicate: (q) => ['profile-data', 'strengths', 'feed'].includes(String(q.queryKey[0])) }),
  });
  const avatars = useQuery({ queryKey: ['avatar', id], queryFn: () => api.avatar(id) });
  const avatarUpload = useOnceMutation({
    mutationFn: (file: File) => api.uploadPhoto('avatar', file, '', null),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['avatar', id] }),
  });
  const privacy = useOnceMutation({ value: byVariables, mutationFn: (value: Me['privacy']) => api.setPrivacy(value), onSuccess: () => qc.invalidateQueries() });
  const [open, setOpen] = useState<string | null>(null);
  const [habit, setHabit] = useState(false);
  const [record, setRecord] = useState(false);
  const [resetTrial, setResetTrial] = useState(false);
  const signOut = useSignOut();
  const [ask, setAsk] = useState<UnsavedWorkout | null>(null);
  const requestSignOut = () => { const u = unsavedWorkout(qc, id); if (u) setAsk(u); else signOut.mutate(); };
  const owned = profile.data;
  const skillRows = SKILL_KEYS.map((key) => {
    const progress = owned?.skills.find((s) => s.skill === key);
    return { key, name: SKILL_NAME[key]!, stage: progress?.stage ?? 0, best: progress?.best, stages: SKILLS[key] };
  });
  const joined = (challenges.data ?? []).filter((c) => c.joined && c.endDay >= today);
  const myChallenge = joined[0];
  const scores = strengths.data ?? [];
  const top = [...scores].sort((a, b) => b.score - a.score)[0];
  const bodySeries = (metric: BodyMetric) => (owned?.body ?? []).filter((b) => b.metric === metric).map((b) => b.value);
  const testSeries = (test: TestName) => {
    const values = (owned?.tests ?? []).filter((t) => t.test === test).map((t) => t.value);
    const summary = tests.data?.find((t) => t.test === test);
    return values.length ? values : summary ? [summary.first, summary.latest] : [];
  };
  const bestOf = (test: TestName) => tests.data?.find((t) => t.test === test)?.best;
  const weight = bodySeries('weight');
  const comparable = (['pullup', 'pushup', 'dips'] as const).map(testSeries);
  const score = weight.length && comparable.every((series) => series.length)
    ? comparable.reduce((sum, series) => sum + series.at(-1)!, 0) / weight.at(-1)! : null;
  const scoreSeries = strengthSeries(owned);
  const monthStart = `${today.slice(0, 7)}-01`;
  const history = useQuery({ queryKey: ['training-history', monthStart, today], queryFn: () => api.myTrainingHistory(monthStart, today), enabled: habit });
  const goal = useOnceMutation({ value: byVariables, mutationFn: (days: number) => api.setStreakGoal(days), onSuccess: () => qc.invalidateQueries() });
  const records = recentRecords(owned?.tests ?? []);
  const badges = [
    ['7 ngày', 'Chuỗi 7 ngày', (streak.data ?? 0) >= 7],
    ['30 ngày', 'Chuỗi 30 ngày', (streak.data ?? 0) >= 30],
    ['100 ngày', 'Chuỗi 100 ngày', (streak.data ?? 0) >= 100],
    ['Top 3', 'Top 3 một challenge', challenges.data?.some((c) => c.myRank !== null && c.myRank <= 3)],
    ['Kỷ lục', 'Phá PR trong tháng', records.some((r) => r.day.slice(0, 7) === today.slice(0, 7))],
  ] as const;
  const toggle = (section: string) => setOpen(open === section ? null : section);

  return (
    <div className="screen">
      <header className="row profile-heading">
        <label className="profile-avatar">
          {avatars.data ? <PhotoImg kind="avatar" path={avatars.data} alt={`Ảnh của ${me.name}`} className="av lg" />
            : <Avatar id={id} name={me.name} size="lg" />}
          <span>{avatarUpload.isPending ? 'Đang tải…' : 'Đổi ảnh'}</span>
          <input type="file" accept="image/*" className="visually-hidden" disabled={avatarUpload.isPending}
            onChange={(e) => { const file = e.target.files?.[0]; if (file) avatarUpload.mutate(file); e.target.value = ''; }} />
        </label>
        <div className="grow"><h2>{me.name}</h2>
          <p className="lvl">{ROLE_LABEL[me.role] && `${ROLE_LABEL[me.role]} · `}Nhóm {LEVEL_NAME[me.level]}</p></div>
      </header>

      {avatarUpload.error && <p className="err" role="alert">{errorText(avatarUpload.error)}</p>}
      <div className="profile-bento">
        <ActionButton type="button" className="tile t-habit profile-habit" aria-label="Tiến độ" aria-expanded={habit} onClick={() => setHabit(!habit)}>
          <span className="lab">{daily ? 'Chuỗi tập mỗi ngày' : 'Tuần này'}</span>
          <span className="profile-habit-value"><b className="t-big">{daily ? streak.data ?? 0 : `${week.data?.done ?? 0}/${week.data?.planned ?? 0}`}</b>
            <small>{daily ? 'ngày' : 'buổi'}</small></span>
          <span className="profile-strip" aria-label="7 ngày trong tuần">{days.map((day, index) =>
            <i key={day} className={`${weekEntries[index]?.data?.completedAt ? 'done' : ''} ${day === today ? 'today' : ''}`} />)}</span>
          <span className="t-more">{habit ? 'Thu gọn' : 'Lịch tháng, mục tiêu, lịch sử ›'}</span>
        </ActionButton>
        <Panel as="section" className="tile">
          <span className="lab">Thế mạnh</span>
          <b className="profile-tile-value">{top ? AREA[top.area] : '—'}</b>
          <div className="profile-minibars">{scores.map((s) => <div key={s.area}>
            <span><i style={{ height: `${Math.max(8, Math.round(s.score * 100))}%` }} /></span>
            <small>{AREA[s.area]}</small>
          </div>)}</div>
        </Panel>
        <Panel as="section" className="tile"><span className="lab">Strength Score</span>
          <b className="profile-tile-value">{score === null ? '—' : decimal(score, 2)}</b>
          {scoreSeries.length > 1 && <><Delta change={scoreSeries.at(-1)! - back(scoreSeries, 2)} better={1} digits={2} />
            <Spark values={scoreSeries} height={26} /></>}</Panel>
        <a className="tile link-card profile-wide" href={myChallenge ? `#group/challenge/${myChallenge.id}` : '#group/challenge'}>
          <span className="lab">Challenge{joined.length > 1 && ` · ${joined.length}`}</span>
          <b className="profile-tile-value">{myChallenge ? challengeHeadline(myChallenge) : 'Chưa tham gia'}</b>
          <span className="small muted t-clip">{myChallenge ? myChallenge.name : 'Xem các challenge ›'}</span>
        </a>
      </div>
      {habit && <Panel as="section" className="card"><h3>Lịch sử tập tháng {Number(today.slice(5, 7))}</h3>
        {history.isPending && <p className="small muted">Đang tải lịch sử…</p>}
        {history.error && <p className="err" role="alert">{errorText(history.error)}</p>}
        {history.data?.length === 0 && <p className="small muted">Chưa có buổi tập được ghi nhận.</p>}
        {history.data?.map((day) => <div key={day.day} className="sec-h"><span>{dayLabel(day.day)}</span>
          <span className="small muted">{day.completedAt ? 'Đã hoàn thành' : day.mode === 'rest' ? 'Nghỉ' : 'Chưa hoàn thành'}</span>
        </div>)}
        {daily && <>
          <h3>Mục tiêu chuỗi tập</h3>
          {me.streakGoal && <Progress.Root value={Math.min(streak.data ?? 0, me.streakGoal)} max={me.streakGoal} aria-label="Tiến độ mục tiêu chuỗi">
            <Progress.Track><Progress.Range /></Progress.Track><Progress.ValueText />
          </Progress.Root>}
          <div className="chips">{[14, 30, 50, 100, 200, 365].map((days) => <ActionButton key={days} className="chip"
            aria-pressed={me.streakGoal === days} disabled={goal.isPending} onClick={() => goal.mutate(days)}>{days} ngày</ActionButton>)}</div>
          {goal.error && <p className="err" role="alert">{errorText(goal.error)}</p>}
        </>}
      </Panel>}

      {profile.error && <p className="err" role="alert">{errorText(profile.error)}</p>}
      <div className="profile-highlights">
        <MetricTile label="Body Weight" unit="kg" values={weight} digits={1} since={4} better={0} />
        <MetricTile label="Waist" unit="cm" values={bodySeries('waist')} digits={1} since={2} better={-1} />
        <MetricTile label={TEST_NAME.pullup} unit="rep" values={testSeries('pullup')} digits={0} since={2} better={1} best={bestOf('pullup')} />
        <MetricTile label={TEST_NAME.pushup} unit="rep" values={testSeries('pushup')} digits={0} since={2} better={1} best={bestOf('pushup')} />
      </div>
      {record ? <RecordMetric onClose={() => setRecord(false)} />
        : <ActionButton type="button" className="btn pri" onClick={() => setRecord(true)}>+ Ghi chỉ số mới</ActionButton>}

      <Panel as="section" className="card"><h3>Kỹ năng</h3>
        {skillRows.map((s) => <div className="profile-skill" key={s.key}>
          <div className="sec-h"><b>{s.name}</b><span className="small muted">{s.stages[s.stage]}{s.best && ` · ${s.best}`}</span></div>
          <div className="row"><div className="grow"><SkillSteps stage={s.stage} /></div>
            {s.stage < s.stages.length - 1 ? <ActionButton type="button" className="btn sm" disabled={!owned || (advance.isPending && advance.variables === s.key)}
              aria-label={`Lên bậc ${s.name}`} onClick={() => advance.mutate(s.key)}>Lên bậc</ActionButton> : <span className="pill good">Xong</span>}
          </div>
        </div>)}
        {advance.error && <p className="err" role="alert">{errorText(advance.error)}</p>}
      </Panel>

      <Panel as="section" className="card"><h3>Kỷ lục gần đây</h3>
        {records.length ? records.map((r) => <div className="profile-record" key={r.test}>
          <span className="pr-ic" aria-hidden="true"><Icon name="trophy" /></span>
          <span className="grow"><b>{TEST_NAME[r.test]}</b><small className="muted">{dayLabel(r.day)}</small></span>
          <b className="num pr-v">{number(r.value)} {testUnit(r.test)}</b>
        </div>) : <p className="small muted">Chưa có kỷ lục nào.</p>}
      </Panel>

      <Panel as="section" className="card menu" aria-label="Cài đặt">
        <ActionButton type="button" className="menu-row" aria-label="Ngày tập" aria-expanded={open === 'days'} onClick={() => toggle('days')}>
          <span className="grow">Ngày tập</span><span className="val">{planLabel(me.planDays)}</span><span className="chev" aria-hidden="true">{open === 'days' ? '−' : '›'}</span></ActionButton>
        {open === 'days' && <TrainingDays current={me.pendingPlan?.days ?? me.planDays} saved={me.planDays} pending={me.pendingPlan} today={today} />}
        <ActionButton type="button" className="menu-row" aria-expanded={open === 'stats'} onClick={() => toggle('stats')}>
          <span className="grow">Chỉ số khác</span><span className="chev" aria-hidden="true">{open === 'stats' ? '−' : '›'}</span></ActionButton>
        {open === 'stats' && <div className="menu-body">
          {(tests.data ?? []).filter((t) => !HIGHLIGHT_TESTS.includes(t.test)).map((t) => <div className="sec-h" key={t.test}>
            <span>{TEST_NAME[t.test]}</span><b>{number(t.latest)} {testUnit(t.test)}</b><small className="muted">PR {number(t.best)}</small>
          </div>)}
          {(Object.keys(BODY_METRIC) as BodyMetric[]).filter((key) => !HIGHLIGHT_BODY.includes(key)).map((key) => {
            const value = bodySeries(key).at(-1);
            return value !== undefined && <div className="sec-h" key={key}>
              <span>{BODY_METRIC[key].name}</span><b>{number(value)} {BODY_METRIC[key].unit}</b></div>;
          })}
        </div>}
        <ActionButton type="button" className="menu-row" aria-expanded={open === 'badges'} onClick={() => toggle('badges')}>
          <span className="grow">Huy hiệu</span><span className="val">{badges.filter((b) => b[2]).length}/{badges.length}</span>
          <span className="chev" aria-hidden="true">{open === 'badges' ? '−' : '›'}</span></ActionButton>
        {open === 'badges' && <div className="menu-body"><div className="profile-badges">
          {badges.map(([name, description, earned]) => <div className={`profile-badge ${earned ? 'earned' : ''}`} key={name}>
            <b>{name}</b><p className="small muted">{description}</p></div>)}
        </div></div>}
        <ActionButton type="button" className="menu-row" aria-expanded={open === 'privacy'} onClick={() => toggle('privacy')}>
          <span className="grow">Quyền riêng tư và cài đặt</span><span className="chev" aria-hidden="true">{open === 'privacy' ? '−' : '›'}</span></ActionButton>
        {open === 'privacy' && <div className="menu-body">
          <label className="field"><span>Nhóm thấy chỉ số cơ thể của bạn</span>
            <Select value={privacy.isPending ? privacy.variables : me.privacy} disabled={privacy.isPending}
              onChange={(e) => privacy.mutate(e.target.value as Me['privacy'])}>
              <option value="private">Ẩn hoàn toàn</option><option value="pct">Chỉ % thay đổi</option><option value="public">Số liệu đầy đủ</option>
            </Select>
          </label>
          {privacy.error && <p className="err" role="alert">{errorText(privacy.error)}</p>}
        </div>}
        <NotificationSettings />
        {!trial && <ActionButton type="button" className="menu-row" disabled={signOut.isPending} onClick={requestSignOut}>Đăng xuất</ActionButton>}
        {!trial && signOut.isError && <p className="err" role="alert">Chưa đăng xuất được. Kiểm tra mạng rồi thử lại.</p>}
        {ask && <ConfirmDialog title={ask.isEdit ? 'Bỏ thay đổi?' : 'Bỏ bài đang soạn?'} confirmLabel={ask.isEdit ? 'Bỏ thay đổi' : 'Bỏ bài này'}
          cancelLabel={ask.isEdit ? 'Tiếp tục sửa' : 'Tiếp tục soạn'} loading={signOut.isPending}
          onClose={() => setAsk(null)} onConfirm={() => signOut.mutate()}><p>{ask.text}</p></ConfirmDialog>}
        {trial && <ActionButton className="menu-row" onClick={() => setResetTrial(true)}>Khôi phục dữ liệu mẫu</ActionButton>}
        {trial && resetTrial && <ConfirmDialog title="Khôi phục dữ liệu mẫu" onClose={() => setResetTrial(false)}
          onConfirm={() => location.reload()} confirmLabel="Khôi phục"><p>App sẽ tải lại bộ dữ liệu thử ban đầu.</p></ConfirmDialog>}
      </Panel>
    </div>
  );
}

function SkillSteps({ stage }: { stage: number }) {
  return <div className="profile-steps" aria-label={`Bậc ${stage + 1} trên 5`}>
    {[0, 1, 2, 3, 4].map((i) => <i key={i} className={i <= stage ? 'on' : ''} />)}
  </div>;
}

const decimal = (n: number, digits: number) => n.toLocaleString('vi-VN', { minimumFractionDigits: digits, maximumFractionDigits: digits });
/** The value `steps` measurements before the latest one (or the first). */
const back = (values: number[], steps: number) => values[Math.max(0, values.length - 1 - steps)]!;

/** A change marked ▲/▼; green when it goes the better way, red when not, grey when neither way is better. */
function Delta({ change, better, digits, unit = '' }: { change: number; better: -1 | 0 | 1; digits: number; unit?: string }) {
  if (!Number(change.toFixed(digits))) return <span className="delta flat">không đổi</span>;
  const tone = better === 0 ? 'flat' : (change > 0) === (better > 0) ? 'good' : 'bad';
  return <span className={`delta ${tone}`}>{change > 0 ? '▲ +' : '▼ −'}{decimal(Math.abs(change), digits)}{unit && ` ${unit}`}</span>;
}

function Spark({ values, height }: { values: number[]; height: number }) {
  const width = 120, pad = 3, min = Math.min(...values), range = Math.max(...values) - min || 1;
  const points = values.map((v, i) => [pad + (width - 2 * pad) * i / (values.length - 1 || 1), height - pad - (height - 2 * pad) * (v - min) / range] as const);
  const line = points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const [endX, endY] = points.at(-1)!;
  return <svg className="spark" style={{ height }} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true">
    <path d={`${line} L${endX} ${height} L${points[0]![0]} ${height}Z`} fill="currentColor" opacity=".12" />
    <path d={line} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    <circle cx={endX} cy={endY} r="2.8" fill="currentColor" />
  </svg>;
}


function challengeHeadline(c: { type: string; progress: { done: number; need: number } | null; myRank: number | null; participants: number }) {
  if (c.type === 'commit' && c.progress) return `${c.progress.done}/${c.progress.need} ngày`;
  return c.myRank ? `Hạng ${c.myRank}/${c.participants}` : `${c.participants} người tham gia`;
}

/** Strength Score after each test day: (pull-ups + push-ups + dips) / body weight, using the latest values known that day. */
function strengthSeries(data: ProfileData | undefined) {
  if (!data) return [];
  const latest = <T extends { day: string; value: number }>(rows: T[], day: string) => rows.filter((r) => r.day <= day).at(-1)?.value;
  const weights = [...data.body.filter((b) => b.metric === 'weight')].sort((a, b) => a.day.localeCompare(b.day));
  const tests = (['pullup', 'pushup', 'dips'] as const).map((t) => data.tests.filter((r) => r.test === t).sort((a, b) => a.day.localeCompare(b.day)));
  const days = [...new Set(tests.flat().map((r) => r.day))].sort();
  return days.flatMap((day) => {
    const values = tests.map((rows) => latest(rows, day));
    const weight = latest(weights, day) ?? weights[0]?.value;
    return values.every((v) => v !== undefined) && weight ? [values.reduce((a, b) => a! + b!, 0)! / weight] : [];
  });
}

function MetricTile({ label, unit, values, digits, since, better, best }: {
  label: string; unit: string; values: number[]; digits: number; since: number; better: -1 | 0 | 1; best?: number;
}) {
  const latest = values.at(-1);
  return <Panel as="section" className="tile profile-metric">
    <h3 className="lab">{label}</h3>
    <div className="profile-metric-value"><b className="num">{latest === undefined ? '—' : decimal(latest, digits)}</b><span>{unit}</span>
      {best !== undefined && latest !== undefined && best > latest && <small className="muted">PR {number(best)}</small>}</div>
    {latest !== undefined && values.length > 1 && <div className="profile-metric-trend">
      <Delta change={latest - back(values, since)} better={better} digits={digits} unit={unit} />
      <Spark values={values.slice(-5)} height={24} />
    </div>}
  </Panel>;
}

function recentRecords(tests: ProfileData['tests']) {
  const records = new Map<TestName, ProfileData['tests'][number]>();
  const best = new Map<TestName, number>();
  for (const test of tests) {
    const previous = best.get(test.test);
    if (previous === undefined || test.value > previous) {
      best.set(test.test, test.value);
      if (previous !== undefined) records.set(test.test, test);
    }
  }
  return [...records.values()].sort((a, b) => b.day.localeCompare(a.day)).slice(0, 3);
}

function RecordMetric({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const [metric, setMetric] = useState('test:pullup');
  const [value, setValue] = useState('');
  const save = useOnceMutation({
    mutationFn: () => {
      const [kind, key] = metric.split(':');
      return kind === 'test' ? api.recordTest(key as TestName, Number(value)) : api.recordBodyMetric(key as BodyMetric, Number(value));
    },
    onSuccess: () => { onClose(); return qc.invalidateQueries({ predicate: (q) => ['profile-data', 'tests', 'strengths', 'feed', 'member'].includes(String(q.queryKey[0])) }); },
  });
  return <form className="card" onSubmit={(e) => { e.preventDefault(); if (Number(value) > 0 && !save.isPending) save.mutate(); }}>
    <h3>Ghi chỉ số mới</h3>
    <div className="profile-metric-form">
      <label className="field"><span>Chỉ số</span><Select aria-label="Chỉ số" value={metric} onChange={(e) => setMetric(e.target.value)}>
        {Object.entries(TEST_NAME).map(([key, name]) => <option key={key} value={`test:${key}`}>{name}</option>)}
        {Object.entries(BODY_METRIC).map(([key, data]) => <option key={key} value={`body:${key}`}>{data.name} ({data.unit})</option>)}
      </Select></label>
      <label className="field"><span>Giá trị hôm nay</span>
        <Input type="number" min="0.1" step="any" required value={value} onChange={(e) => setValue(e.target.value)} placeholder="VD: 16" />
      </label>
    </div>
    {save.error && <p className="err" role="alert">{errorText(save.error)}</p>}
    <div className="row"><ActionButton type="submit" className="btn pri" disabled={Number(value) <= 0 || save.isPending}>Lưu</ActionButton>
      <ActionButton type="button" className="btn" onClick={onClose}>Hủy</ActionButton></div>
  </form>;
}

function TrainingDays({ current, saved, pending, today }: { current: number[]; saved: number[]; pending: Me['pendingPlan']; today: string }) {
  const qc = useQueryClient();
  const [days, setDays] = useState<number[]>(current);
  useEffect(() => setDays(current), [current]);
  const save = useOnceMutation({ mutationFn: () => api.setMyTrainingDays([...days].sort((a, b) => a - b)), onSuccess: () => qc.invalidateQueries() });
  const reset = useOnceMutation({ mutationFn: () => api.resetMyTrainingDays(), onSuccess: () => qc.invalidateQueries() });
  const toggle = (d: number) => setDays((l) => (l.includes(d) ? l.filter((x) => x !== d) : [...l, d]));
  return (
    <div className="menu-body">
      <h3>Ngày tập của bạn</h3>
      <p className="small muted">Đang áp dụng: <b>{planLabel(saved)}</b></p>
      {pending && <p className="small muted">Từ {dayLabel(pending.from)}: {pending.days ? planLabel(pending.days) : 'Theo lịch nhóm'}</p>}
      <div className="daypick">
        {ORDER.map((d) => (
          <ActionButton key={d} type="button" className="dp" aria-pressed={days.includes(d)} aria-label={WEEKDAY_FULL[d]} onClick={() => toggle(d)}>
            {['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][d]}
          </ActionButton>
        ))}
      </div>
      <p className="small muted">{days.length === 0 ? 'Chọn ít nhất một ngày tập.' : days.length === 7 ? 'Tập mỗi ngày · có streak.' : `${days.length} buổi/tuần · ngày không chọn là ngày nghỉ.`}</p>
      <ActionButton type="button" className="btn pri" disabled={days.length === 0 || save.isPending || planLabel(days) === planLabel(current)} onClick={() => save.mutate()}>
        {`Lưu, áp dụng từ ${dayLabel(addDays(today, 1))}`}
      </ActionButton>
      <ActionButton className="btn" loading={reset.isPending} disabled={save.isPending || pending?.days === null} onClick={() => reset.mutate()}>Theo lịch nhóm</ActionButton>
      {(save.error || reset.error) && <p className="err" role="alert">{errorText(save.error ?? reset.error)}</p>}
    </div>
  );
}
