import type { QueryClient } from '@tanstack/react-query';

/** The question the Giao bài editor asks before dropping its workout; null when nothing is unsaved. */
export type UnsavedWorkout = { isEdit: boolean; text: string };
export type KeptWork = { userId: string; unsaved: UnsavedWorkout | null; state: unknown };

// Kept per query client, so another tab or screen never drops a workout being written, until the page reloads or the person signs out.
const kept = new WeakMap<QueryClient, KeptWork>();

export function keepWork(qc: QueryClient, entry: KeptWork): void { kept.set(qc, entry); }
export function keptWork(qc: QueryClient): KeptWork | undefined { return kept.get(qc); }
export function unsavedWorkout(qc: QueryClient, userId: string): UnsavedWorkout | null {
  const entry = kept.get(qc);
  return entry?.userId === userId ? entry.unsaved : null;
}
export function forgetWork(qc: QueryClient): void { kept.delete(qc); }
