// spec: challenges (Cancelled challenge in the list and on its page, Cancelled challenge after its end day) — change edit-challenge
import type { Challenge, ChallengeType } from '../../shared/api/types';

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

export const CHALLENGE_TYPE_NAME: Record<ChallengeType, string> = {
  commit: 'Cam kết (ảnh trước/sau)', total: 'Tổng số rep', progress: 'Tiến bộ (%)', consistency: 'Chăm chỉ (số ngày)',
};

/** Days from start to end, both included; null when a day is missing or the end is before the start. */
export function daysInclusive(startDay: string, endDay: string): number | null {
  const n = (Date.parse(endDay) - Date.parse(startDay)) / 86_400_000 + 1;
  return Number.isFinite(n) && n >= 1 ? n : null;
}

/** The line under `Mục tiêu (số ngày)` when a consistency target is above the days; null otherwise. */
export function targetAboveDays(type: ChallengeType, target: string, startDay: string, endDay: string): string | null {
  const n = daysInclusive(startDay, endDay);
  if (type !== 'consistency' || n === null || !(Number(target) > n)) return null;
  return `Mục tiêu không được lớn hơn số ngày của challenge (${n} ngày).`;
}

export const MAX_ENTRY = 10000;

/** The line under `Ghi` when one entry is above 10.000; null for an empty or non-numeric text. */
export function entryLimitError(value: string): string | null {
  return Number(value) > MAX_ENTRY ? 'Mỗi lần ghi tối đa 10.000 rep.' : null;
}
