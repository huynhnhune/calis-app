// spec: membership (Sign in with Google, Access only for members, Joining with a code) — change google-sign-in
// spec: ios-app (Sign in on the iOS app with Google) — change ios-app-testflight
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, leo } from '../test/fakeApi';
import { renderWithQuery } from '../test/render';
import { resetIosBridge, iosBridge } from '../test/iosBridgeMock';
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

const SIGN_IN = 'Đăng nhập bằng Google';
const MEMBER_TABS = ['Lịch', 'Tập chung', 'Nhóm', 'Tôi', 'Giao bài'];

describe('App gate', () => {
  it('First Google sign-in shows the code entry', async () => {
    vi.mocked(h.api.me).mockResolvedValue(null);
    renderWithQuery(<App />);
    expect(await screen.findByRole('heading', { name: 'Vào nhóm' })).toBeInTheDocument();
    expect(screen.getByLabelText('Mã mời')).toBeInTheDocument();
    expect(screen.getByLabelText('Tên hiển thị')).toBeInTheDocument();
    expect(screen.queryByRole('navigation')).toBeNull();
    expect(screen.queryByText('Lịch')).toBeNull();
  });

  it('Returning member skips the code entry', async () => {
    vi.mocked(h.api.me).mockResolvedValue(leo);
    renderWithQuery(<App />);
    expect((await screen.findAllByText('Lịch'))[0]).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Vào nhóm' })).toBeNull();
    expect(h.api.joinGroup).not.toHaveBeenCalled();
  });

  it('Web sign-in unchanged after the iOS app', async () => {
    vi.mocked(h.api.me).mockResolvedValue(leo);
    renderWithQuery(<App />);
    expect((await screen.findAllByText('Lịch'))[0]).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Vào nhóm' })).toBeNull();
    expect(h.api.joinGroup).not.toHaveBeenCalled();
    expect(iosBridge.iosRefreshPushToken).not.toHaveBeenCalled();
  });

  it('Reload keeps a member signed in', async () => {
    vi.mocked(h.api.me).mockResolvedValue(leo);
    const first = renderWithQuery(<App />);
    await screen.findAllByText('Lịch');
    first.unmount();

    renderWithQuery(<App />);
    expect((await screen.findAllByText('Lịch'))[0]).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: SIGN_IN })).toBeNull();
  });

  it('Signed-in non-member sees only the code entry', async () => {
    vi.mocked(h.api.me).mockResolvedValue(null);
    renderWithQuery(<App />);
    await screen.findByRole('heading', { name: 'Vào nhóm' });
    for (const tab of MEMBER_TABS) expect(screen.queryByText(tab)).toBeNull();
  });

  it('Code entry returns after reload', async () => {
    vi.mocked(h.api.me).mockResolvedValue(null);
    const first = renderWithQuery(<App />);
    expect(await screen.findByRole('heading', { name: 'Vào nhóm' })).toBeInTheDocument();
    first.unmount();

    renderWithQuery(<App />);
    expect(await screen.findByRole('heading', { name: 'Vào nhóm' })).toBeInTheDocument();
  });

  it('Reload after sign-out stays signed out', async () => {
    vi.mocked(h.api.me).mockRejectedValue(new Error('not signed in'));
    renderWithQuery(<App />);
    expect(await screen.findByRole('button', { name: SIGN_IN })).toBeInTheDocument();
    for (const tab of MEMBER_TABS) expect(screen.queryByText(tab)).toBeNull();

    location.hash = '#today';
    await waitFor(() => expect(screen.getByRole('button', { name: SIGN_IN })).toBeInTheDocument());
    for (const tab of MEMBER_TABS) expect(screen.queryByText(tab)).toBeNull();
  });

  it('Valid code', async () => {
    const user = userEvent.setup();
    vi.mocked(h.api.me).mockResolvedValueOnce(null).mockResolvedValue(leo);
    renderWithQuery(<App />);
    await screen.findByRole('heading', { name: 'Vào nhóm' });
    await user.type(screen.getByLabelText('Mã mời'), 'LVT-7Q2K');
    await user.type(screen.getByLabelText('Tên hiển thị'), 'Leo');
    await user.click(screen.getByRole('button', { name: 'Vào nhóm' }));
    expect(h.api.joinGroup).toHaveBeenCalledWith('LVT-7Q2K', 'Leo');
    expect((await screen.findAllByText('Lịch'))[0]).toBeInTheDocument();
  });
});

// spec: change fix-app-feedback — app-shell (Mobile layout)
describe('App shell · fix-app-feedback', () => {
  it('No brand bar for members', async () => {
    vi.mocked(h.api.me).mockResolvedValue(leo);
    renderWithQuery(<App />);
    expect((await screen.findAllByText('Lịch'))[0]).toBeInTheDocument();
    expect(screen.queryByText('Calis Lê Văn Tám')).toBeNull();
    expect(document.querySelector('header.top')).toBeNull();
  });
});
