import { ErrorBoundary } from '../shared/ui/ErrorBoundary';
import { AppShell } from '../shared/ui/AppShell';
import { Icon, type IconName } from '../shared/icons';
import { useQuery } from '@tanstack/react-query';
import { type ReactElement, useEffect, useState } from 'react';
import { api, configured, trial } from '../shared/api';
import { TrialWho } from './TrialBar';
import { useMe } from '../shared/useMe';
import { leads } from '../shared/roles';
import { AssignScreen } from '../features/assignments/AssignScreen';
import { CalendarScreen } from '../features/calendar/CalendarScreen';
import { GroupScreen } from '../features/community/GroupScreen';
import { JoinGroup } from '../features/onboarding/JoinGroup';
import { SignIn } from '../features/onboarding/SignIn';
import { SessionsScreen } from '../features/park-sessions/SessionsScreen';
import { ProfileScreen } from '../features/profile/ProfileScreen';
import { iosRefreshPushToken, iosRememberPushToken, isIosApp } from '../shared/ios/iosBridge';

const TABS = [
  { id: 'today', label: 'Lịch' }, { id: 'schedule', label: 'Tập chung' }, { id: 'group', label: 'Nhóm' }, { id: 'me', label: 'Tôi' },
] as const;

type TabId = (typeof TABS)[number]['id'] | 'assign';

const NAV_ICON = { today: 'calendar', schedule: 'park', group: 'group', me: 'me', assign: 'assign' } as const satisfies Record<TabId, IconName>;

function NavIcon({ id }: { id: TabId }) {
  return <Icon name={NAV_ICON[id]} />;
}

function useHash(): string {
  const [hash, setHash] = useState(() => location.hash.slice(1).split('/')[0] || 'today');
  useEffect(() => {
    const on = () => setHash(location.hash.slice(1).split('/')[0] || 'today');
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  return hash;
}

export function App() {
  const tab = useHash();
  const me = useMe();
  const leader = leads(me.data?.role);
  const todo = useQuery({
    queryKey: ['plan'], queryFn: () => api.planOverview(), enabled: leader,
    select: (cells) => new Set(cells.filter((c) => c.state === 'missing').map((c) => c.day)).size,
  });

  useEffect(() => {
    if (!isIosApp || !me.data) return;
    void (async () => {
      const r = await iosRefreshPushToken();
      if (!r) return;
      await api.subscribeApns(r.device.token, r.device.environment);
      await api.unsubscribePush(r.previous);
      await iosRememberPushToken(r.device.token);
    })().catch(() => undefined);
  }, [me.data?.id]);

  if (!configured) return <main className="app"><p>Chưa cấu hình Supabase. Xem <code>apps/web/.env.example</code>.</p></main>;
  if (me.isPending) return <main className="app"><p className="muted">Đang tải…</p></main>;
  if (me.isError) return <main className="app"><SignIn /></main>;
  if (!me.data) return <main className="app"><JoinGroup onJoined={() => me.refetch()} /></main>;

  const screens: Record<string, ReactElement> = {
    today: <CalendarScreen />, schedule: <SessionsScreen />, group: <GroupScreen />, me: <ProfileScreen />, assign: <AssignScreen />,
  };
  const tabs = leader ? [...TABS, { id: 'assign', label: 'Giao bài' } as const] : TABS;
  // The brand bar only carries the trial member switch; for real members it just took space (stakeholder, 2026-12-23).
  return <AppShell active={tab} header={trial ? <>
    <div className="brand"><b>Calis Lê Văn Tám</b><span title="Dữ liệu thử mất khi tải lại trang">Chế độ thử · dữ liệu mẫu</span></div>
    <TrialWho />
  </> : null} tabs={tabs.map((t) => ({
    ...t, icon: <NavIcon id={t.id} />,
    alert: t.id === 'assign' && todo.data ? `${t.label}, còn ${todo.data} ngày chưa giao bài` : undefined,
  }))}><ErrorBoundary key={tab}>{screens[tab] ?? screens.today}</ErrorBoundary></AppShell>;
}
