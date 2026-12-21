// spec: ios-app (Unsaved workout on the iOS app) — change ios-app-testflight
import { QueryClient } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { iosBridge } from '../test/iosBridgeMock';
import { forgetWork, keepWork, keptWork, unsavedWorkout, type KeptWork } from './keptWork';

vi.mock('./ios/iosBridge', async () => (await import('../test/iosBridgeMock')).iosBridge);

const STORE = 'calis.keptWork';
const entry: KeptWork = { userId: 'leo', unsaved: { isEdit: false, text: 'Bài mới' }, state: { day: '2026-11-27', draft: null } };

describe('keptWork on the iOS app', () => {
  beforeEach(() => {
    sessionStorage.clear();
    iosBridge.isIosApp = true;
  });

  it('keepWork writes the workout to session storage on iOS', () => {
    keepWork(new QueryClient(), entry);
    expect(JSON.parse(sessionStorage.getItem(STORE) ?? 'null')).toEqual(entry);
  });

  it('a new query client gets the kept workout back on iOS', () => {
    keepWork(new QueryClient(), entry);
    expect(keptWork(new QueryClient())).toEqual(entry);
  });

  it('unsavedWorkout reads the kept workout of a new query client on iOS', () => {
    keepWork(new QueryClient(), entry);
    expect(unsavedWorkout(new QueryClient(), 'leo')).toEqual({ isEdit: false, text: 'Bài mới' });
  });

  it('forgetWork clears the kept workout from session storage', () => {
    const qc = new QueryClient();
    keepWork(qc, entry);
    forgetWork(qc);
    expect(sessionStorage.getItem(STORE)).toBeNull();
    expect(keptWork(new QueryClient())).toBeUndefined();
  });

  it('a corrupt entry is removed and treated as empty', () => {
    sessionStorage.setItem(STORE, '{not json');
    expect(keptWork(new QueryClient())).toBeUndefined();
    expect(sessionStorage.getItem(STORE)).toBeNull();
  });

  it('the web writes nothing to session storage', () => {
    iosBridge.isIosApp = false;
    const qc = new QueryClient();
    keepWork(qc, entry);
    expect(sessionStorage.getItem(STORE)).toBeNull();
    expect(keptWork(qc)).toEqual(entry);
    forgetWork(qc);
    expect(keptWork(qc)).toBeUndefined();
  });
});
