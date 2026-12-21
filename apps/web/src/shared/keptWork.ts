import type { QueryClient } from '@tanstack/react-query';
import { isIosApp } from './ios/iosBridge';

/** The question the Giao bài editor asks before dropping its workout; null when nothing is unsaved. */
export type UnsavedWorkout = { isEdit: boolean; text: string };
export type KeptWork = { userId: string; unsaved: UnsavedWorkout | null; state: unknown };

const STORE = 'calis.keptWork';

// Kept per query client, so another tab or screen never drops a workout being written, until the page reloads or the person signs out.
const kept = new WeakMap<QueryClient, KeptWork>();

function restore(qc: QueryClient): void {
  if (!isIosApp || kept.has(qc)) return;
  const raw = sessionStorage.getItem(STORE);
  if (raw === null) return;
  try {
    kept.set(qc, JSON.parse(raw) as KeptWork);
  } catch {
    sessionStorage.removeItem(STORE);
  }
}

export function keepWork(qc: QueryClient, entry: KeptWork): void {
  kept.set(qc, entry);
  if (isIosApp) sessionStorage.setItem(STORE, JSON.stringify(entry));
}
export function keptWork(qc: QueryClient): KeptWork | undefined {
  restore(qc);
  return kept.get(qc);
}
export function unsavedWorkout(qc: QueryClient, userId: string): UnsavedWorkout | null {
  restore(qc);
  const entry = kept.get(qc);
  return entry?.userId === userId ? entry.unsaved : null;
}
export function forgetWork(qc: QueryClient): void {
  kept.delete(qc);
  if (isIosApp) sessionStorage.removeItem(STORE);
}
