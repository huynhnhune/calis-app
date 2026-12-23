import type { QueryClient } from '@tanstack/react-query';
import type { Session } from './api/types';

/** Queries that change when someone confirms, answers or checks in to a day. Everything else stays cached. */
const DAY_KEYS = new Set(['day', 'day-log', 'sessions', 'photo-sessions', 'roster', 'week', 'streak', 'plan',
  'assignment-overview', 'member-schedules', 'incoming-pokes', 'training-history', 'feed']);

export function refreshDay(qc: QueryClient) {
  return qc.invalidateQueries({ predicate: (q) => DAY_KEYS.has(String(q.queryKey[0])) });
}

/** Shows an answer on every cached copy of the session at once, before the server replies. */
export async function answerOptimistically(qc: QueryClient, id: string, going: boolean) {
  await qc.cancelQueries({ queryKey: ['sessions'] });
  const before = qc.getQueriesData<Session[]>({ queryKey: ['sessions'] });
  qc.setQueriesData<Session[]>({ queryKey: ['sessions'] }, (list) => list?.map((s) => s.id === id ? { ...s, myAnswer: going } : s));
  return () => { for (const [key, data] of before) qc.setQueryData(key, data); };
}
