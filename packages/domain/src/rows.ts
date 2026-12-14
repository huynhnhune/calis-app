// Pure helpers for the workout assignment rows (knowledge/decisions, design.md Decision 4 and 7).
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

/** Whether the row at `index` of `length` rows can move by `step`. */
export function canMoveRow(index: number, length: number, step: -1 | 1): boolean {
  return step === -1 ? index > 0 : index < length - 1;
}

/**
 * Moves a row one place. The two rows swap everything except `section`, which stays with its place,
 * so sections stay in order top to bottom. Out of range: returns a copy, unchanged.
 */
export function moveRow<T extends { section: string }>(rows: readonly T[], index: number, step: -1 | 1): T[] {
  const copy = rows.slice();
  if (index < 0 || index >= rows.length || !canMoveRow(index, rows.length, step)) return copy;
  const target = index + step;
  const from = rows[index] as T;
  const to = rows[target] as T;
  copy[index] = { ...to, section: from.section } as T;
  copy[target] = { ...from, section: to.section } as T;
  return copy;
}
