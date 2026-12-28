import type { QueryClient } from '@tanstack/react-query';
import { isIosApp } from './ios/iosBridge';

/** The question the Giao bài editor asks before dropping its workout; null when nothing is unsaved. */
export type UnsavedWorkout = { isEdit: boolean; text: string };
export type KeptWork = { userId: string; unsaved: UnsavedWorkout | null; state: unknown };

const STORE = 'calis.keptWork';

// Kept per query client, so another tab or screen never drops a workout being written, until the page reloads or the person signs out.
const kept = new WeakMap<QueryClient, KeptWork>();

/** The library's editors; each keeps one form that is still being written. */
export type DraftKind = 'lesson' | 'combo';
const drafts = new WeakMap<QueryClient, { userId: string; forms: Partial<Record<DraftKind, unknown>> }>();

/** Keeps a library form until the page reloads; undefined drops it. In memory only, also on iOS. */
export function keepDraft(qc: QueryClient, userId: string, kind: DraftKind, draft: unknown): void {
  const entry = drafts.get(qc);
  drafts.set(qc, { userId, forms: { ...(entry?.userId === userId ? entry.forms : {}), [kind]: draft } });
}
export function keptDraft<T>(qc: QueryClient, userId: string, kind: DraftKind): T | undefined {
  const entry = drafts.get(qc);
  return entry?.userId === userId ? entry.forms[kind] as T | undefined : undefined;
}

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
  drafts.delete(qc);
  if (isIosApp) sessionStorage.removeItem(STORE);
}
