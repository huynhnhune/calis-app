// spec: app-shell (Navigation, Vice lead sees the leader's controls, Permission messages, Role changes while the app is open) — change vice-lead
import { act, screen, waitFor } from '@testing-library/react';
import { focusManager } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { dong, fakeApi, leo } from '../test/fakeApi';
import { renderWithQuery } from '../test/render';
import { resetIosBridge } from '../test/iosBridgeMock';
import type { Api } from '../shared/api/types';
import { App } from './App';

const h = vi.hoisted(() => ({ api: null as unknown as Api }));
vi.mock('../shared/api', () => ({ trial: false, configured: true, get api() { return h.api; } }));
vi.mock('./TrialBar', () => ({ TrialWho: () => null }));
vi.mock('../shared/ios/iosBridge', async () => (await import('../test/iosBridgeMock')).iosBridge);

beforeEach(() => {
  h.api = fakeApi();
  location.hash = '';
  resetIosBridge(false);
});

const refocus = () => act(() => { focusManager.setFocused(false); focusManager.setFocused(true); });

describe('App · vice lead', () => {
  it('Vice lead sees the Giao bài tab', async () => {
    vi.mocked(h.api.me).mockResolvedValue(dong);
    renderWithQuery(<App />);
    expect((await screen.findAllByText('Giao bài'))[0]).toBeInTheDocument();
  });

  it('Role read after losing the role removes Giao bài', async () => {
    vi.mocked(h.api.me).mockResolvedValue(dong);
    renderWithQuery(<App />);
    await screen.findAllByText('Giao bài');
    vi.mocked(h.api.me).mockResolvedValue({ ...dong, role: 'member' });
    refocus();
    await waitFor(() => expect(screen.queryByText('Giao bài')).toBeNull());
  });

  it('Reload after losing the role hides Giao bài', async () => {
    vi.mocked(h.api.me).mockResolvedValue({ ...dong, role: 'member' });
    renderWithQuery(<App />);
    expect((await screen.findAllByText('Lịch'))[0]).toBeInTheDocument();
    expect(screen.queryByText('Giao bài')).toBeNull();
  });

  it('Appointed while the app is open', async () => {
    vi.mocked(h.api.me).mockResolvedValue(leo);
    renderWithQuery(<App />);
    await screen.findAllByText('Lịch');
    expect(screen.queryByText('Giao bài')).toBeNull();
    vi.mocked(h.api.me).mockResolvedValue({ ...leo, role: 'vice_lead' });
    refocus();
    expect((await screen.findAllByText('Giao bài'))[0]).toBeInTheDocument();
  });
});
