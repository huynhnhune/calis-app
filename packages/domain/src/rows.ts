// Pure helpers for the workout assignment rows (unit words and wrong numbers).
import type { Unit } from './format';

/** Words beside a row's numbers. `reps` is null for a combo (one number, rounds). */
export function unitWords(unit: Unit): { sets: 'hiệp' | 'vòng'; reps: 'rep' | 'giây' | null } {
  if (unit === 'round') return { sets: 'vòng', reps: null };
  return { sets: 'hiệp', reps: unit === 's' ? 'giây' : 'rep' };
}

/** True for a whole number above zero. */
export function isCount(n: number): boolean {
  return Number.isInteger(n) && n > 0;
}

/** The first wrong number of a row, or null. Sets are checked before reps; a combo has no reps. */
export function rowProblem(row: { sets: number; reps: number; unit: Unit }): 'sets' | 'reps' | null {
  if (!isCount(row.sets)) return 'sets';
  if (row.unit !== 'round' && !isCount(row.reps)) return 'reps';
  return null;
}
