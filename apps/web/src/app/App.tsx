import { useQuery } from '@tanstack/react-query';
import { type ReactElement, useEffect, useState } from 'react';
import { api, configured, trial } from '../shared/api';
import { TrialBar } from './TrialBar';
import { useMe } from '../shared/useMe';
import { AssignScreen } from '../features/assignments/AssignScreen';
import { CalendarScreen } from '../features/calendar/CalendarScreen';
import { GroupScreen } from '../features/community/GroupScreen';
import { JoinGroup } from '../features/onboarding/JoinGroup';
import { SignIn } from '../features/onboarding/SignIn';
import { SessionsScreen } from '../features/park-sessions/SessionsScreen';
import { ProfileScreen } from '../features/profile/ProfileScreen';

const TABS = [
  { id: 'today', label: 'Lịch' }, { id: 'schedule', label: 'Tập chung' }, { id: 'group', label: 'Nhóm' }, { id: 'me', label: 'Tôi' },
] as const;

function useHash(): string {
  const [hash, setHash] = useState(() => location.hash.slice(1) || 'today');
  useEffect(() => {
    const on = () => setHash(location.hash.slice(1) || 'today');
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  return hash;
}

export function App() {
  const tab = useHash();
  const me = useMe();
  const leader = me.data?.role === 'leader';
  const todo = useQuery({
    queryKey: ['plan'], queryFn: () => api.planOverview(), enabled: leader,
    select: (cells) => new Set(cells.filter((c) => c.state === 'missing').map((c) => c.day)).size,
  });

  if (!configured) return <main className="app"><p>Chưa cấu hình Supabase. Xem <code>apps/web/.env.example</code>.</p></main>;
  if (me.isPending) return <main className="app"><p className="muted">Đang tải…</p></main>;
  if (me.isError) return <main className="app"><SignIn onSignedIn={() => me.refetch()} /></main>;
  if (!me.data) return <main className="app"><JoinGroup onJoined={() => me.refetch()} /></main>;

  const screens: Record<string, ReactElement> = {
    today: <CalendarScreen />, schedule: <SessionsScreen />, group: <GroupScreen />, me: <ProfileScreen />, assign: <AssignScreen />,
  };
  const tabs = leader ? [...TABS, { id: 'assign', label: 'Quản lý' } as const] : TABS;
  return (
    <>
      {trial && <TrialBar />}
      <main className="app">{screens[tab] ?? screens.today}</main>
      <nav className="nav" aria-label="Điều hướng"><div className="nav-in">
        {tabs.map((t) => (
          <a key={t.id} href={`#${t.id}`} aria-current={tab === t.id ? 'page' : undefined}
            aria-label={t.id === 'assign' && todo.data ? `${t.label}, còn ${todo.data} ngày chưa giao bài` : undefined}>
            {t.id === 'assign' && Boolean(todo.data) && <i className="nav-dot" aria-hidden="true" />}
            <span>{t.label}</span>
          </a>
        ))}
      </div></nav>
    </>
  );
}
