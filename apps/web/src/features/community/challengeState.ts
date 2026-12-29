// spec: challenges (Cancelled challenge in the list and on its page, Cancelled challenge after its end day) — change edit-challenge
import type { Challenge } from '../../shared/api/types';

export type ChallengeStatus = 'soon' | 'live' | 'done';

/** Cancelled counts as done (the `Đã kết thúc` fold), before the dates. */
export function challengeStatus(c: Pick<Challenge, 'startDay' | 'endDay' | 'cancelledOn'>, today: string): ChallengeStatus {
  if (isCancelled(c)) return 'done';
  if (today < c.startDay) return 'soon';
  if (today > c.endDay) return 'done';
  return 'live';
}

export const isCancelled = (c: Pick<Challenge, 'cancelledOn'>): boolean => Boolean(c.cancelledOn);

export type EditMode = 'upcoming' | 'running';

/** What the leader or vice lead may do now; members get none (the caller checks `leads`). */
export function leadActions(c: Pick<Challenge, 'startDay' | 'endDay' | 'cancelledOn'>, today: string):
  { edit: EditMode | null; canDelete: boolean; canCancel: boolean } {
  if (isCancelled(c) || today > c.endDay) return { edit: null, canDelete: false, canCancel: false };
  if (today < c.startDay) return { edit: 'upcoming', canDelete: true, canCancel: false };
  return { edit: 'running', canDelete: false, canCancel: true };
}
