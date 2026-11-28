import { vi } from 'vitest';
import type { Api, Me } from '../shared/api/types';

export const TODAY = '2026-11-26'; // Thursday

export const leo: Me = {
  id: 'leo', name: 'Leo', role: 'member', level: 'adv', groupId: 'g1',
  planDays: [0, 1, 2, 3, 4, 5, 6], pendingPlan: null, privacy: 'pct',
};
export const phi: Me = { ...leo, id: 'phi', name: 'Phi Le', role: 'leader' };

/** An Api whose every method is a vi.fn() with an empty default; tests override what they need. */
export function fakeApi(me: Me = leo): Api {
  return {
    today: vi.fn(() => TODAY),
    signIn: vi.fn(async () => undefined),
    verifyCode: vi.fn(async () => undefined),
    signOut: vi.fn(async () => undefined),
    me: vi.fn(async () => me),
    joinGroup: vi.fn(async () => undefined),
    createInvite: vi.fn(async () => 'LVT-AAAA'),
    roster: vi.fn(async () => []),
    dayEntry: vi.fn(async () => null),
    myAssignment: vi.fn(async () => null),
    confirmDay: vi.fn(async () => undefined),
    tick: vi.fn(async () => undefined),
    skip: vi.fn(async () => undefined),
    completeDay: vi.fn(async () => undefined),
    streak: vi.fn(async () => null),
    weekCount: vi.fn(async () => ({ done: 0, planned: 0 })),
    sessions: vi.fn(async () => []),
    answerSession: vi.fn(async () => undefined),
    checkIn: vi.fn(async () => undefined),
    cancelSession: vi.fn(async () => undefined),
    restoreSession: vi.fn(async () => undefined),
    feed: vi.fn(async () => []),
    toggleReaction: vi.fn(async () => undefined),
    poke: vi.fn(async () => undefined),
    challenges: vi.fn(async () => []),
    testSummary: vi.fn(async () => []),
    strengths: vi.fn(async () => []),
    setMyTrainingDays: vi.fn(async () => undefined),
    planOverview: vi.fn(async () => []),
    lessons: vi.fn(async () => []),
    assignWorkout: vi.fn(async () => 1),
  };
}
