// spec: ios-app (Sign in on the iOS app with Google, Same group data and rules on the iOS app, Install the iOS app from a public TestFlight link); notifications (Opt-in on the iOS app) — change ios-app-testflight
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, leo, phi } from '../test/fakeApi';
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
  resetIosBridge(true);
});

const SIGN_IN = 'Đăng nhập bằng Google';
const FAILED = 'Đăng nhập Google chưa hoàn tất. Thử lại nhé.';
const MEMBER_TABS = ['Lịch', 'Tập chung', 'Nhóm', 'Tôi'];

describe('iOS app', () => {
  it('Stranger with the link sees only the code entry', async () => {
    vi.mocked(h.api.me).mockResolvedValue(null);
    renderWithQuery(<App />);
    expect(await screen.findByRole('heading', { name: 'Vào nhóm' })).toBeInTheDocument();
    expect(screen.getByLabelText('Mã mời')).toBeInTheDocument();
    expect(screen.getByLabelText('Tên hiển thị')).toBeInTheDocument();
    for (const tab of MEMBER_TABS) expect(screen.queryByText(tab)).toBeNull();
  });

  it('iOS sign-in screen offers only Google', async () => {
    vi.mocked(h.api.me).mockRejectedValue(new Error('not signed in'));
    renderWithQuery(<App />);
    expect(await screen.findByRole('button', { name: SIGN_IN })).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(document.querySelector('input[type="password"]')).toBeNull();
  });

  it('Member who joined on the web goes straight in on iOS', async () => {
    const user = userEvent.setup();
    vi.mocked(h.api.me).mockRejectedValueOnce(new Error('not signed in')).mockResolvedValue(leo);
    renderWithQuery(<App />);
    await user.click(await screen.findByRole('button', { name: SIGN_IN }));
    expect(h.api.signInWithGoogle).toHaveBeenCalledTimes(1);
    expect((await screen.findAllByText('Lịch'))[0]).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Vào nhóm' })).toBeNull();
  });

  it('First sign-in on iOS shows the code entry', async () => {
    const user = userEvent.setup();
    vi.mocked(h.api.me).mockRejectedValueOnce(new Error('not signed in')).mockResolvedValue(null);
    renderWithQuery(<App />);
    await user.click(await screen.findByRole('button', { name: SIGN_IN }));
    expect(await screen.findByRole('heading', { name: 'Vào nhóm' })).toBeInTheDocument();
    expect(screen.getByLabelText('Mã mời')).toBeInTheDocument();
  });

  it('Cancelled Google sign-in on iOS stays signed out', async () => {
    const user = userEvent.setup();
    vi.mocked(h.api.me).mockRejectedValue(new Error('not signed in'));
    vi.mocked(h.api.signInWithGoogle).mockRejectedValue(new Error('sign-in cancelled'));
    renderWithQuery(<App />);
    const button = await screen.findByRole('button', { name: SIGN_IN });
    await user.click(button);
    expect(await screen.findByText(FAILED)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: SIGN_IN })).toBeEnabled();
  });

  it('Reopening the iOS app keeps a member signed in', async () => {
    vi.mocked(h.api.me).mockResolvedValue(leo);
    const first = renderWithQuery(<App />);
    await screen.findAllByText('Lịch');
    first.unmount();

    renderWithQuery(<App />);
    expect((await screen.findAllByText('Lịch'))[0]).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: SIGN_IN })).toBeNull();
  });

  it('Member on iOS has no Giao bài tab', async () => {
    vi.mocked(h.api.me).mockResolvedValue(leo);
    renderWithQuery(<App />);
    expect((await screen.findAllByText('Lịch'))[0]).toBeInTheDocument();
    for (const tab of MEMBER_TABS) expect(screen.getAllByText(tab).length).toBeGreaterThan(0);
    expect(screen.queryByText('Giao bài')).toBeNull();
  });

  it('Leader on iOS sees Giao bài', async () => {
    vi.mocked(h.api.me).mockResolvedValue(phi);
    renderWithQuery(<App />);
    expect((await screen.findAllByText('Giao bài'))[0]).toBeInTheDocument();
  });

  it('iOS app does not ask on launch', async () => {
    vi.mocked(h.api.me).mockResolvedValue(leo);
    renderWithQuery(<App />);
    await screen.findAllByText('Lịch');
    expect(iosBridge.iosEnablePush).not.toHaveBeenCalled();
  });
});
