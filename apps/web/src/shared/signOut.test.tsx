// spec: membership (Sign out, Sign-out with unsaved work asks first) — change google-sign-in
// spec: ios-app (Sign out on the iOS app), notifications (Sign-out on iOS stops that iPhone's notifications) — change ios-app-testflight
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, leo, phi } from '../test/fakeApi';
import { renderWithQuery } from '../test/render';
import { resetIosBridge, iosBridge } from '../test/iosBridgeMock';
import type { Api } from './api/types';
import { ProfileScreen } from '../features/profile/ProfileScreen';
import { JoinGroup } from '../features/onboarding/JoinGroup';
import { useMe } from './useMe';

const h = vi.hoisted(() => ({ api: null as unknown as Api }));
vi.mock('./api', () => ({ trial: false, configured: true, get api() { return h.api; } }));
vi.mock('./ios/iosBridge', async () => (await import('../test/iosBridgeMock')).iosBridge);

beforeEach(() => { h.api = fakeApi(leo); resetIosBridge(false); });

function Gate() {
  const me = useMe();
  return me.isError ? <p>Đã đăng xuất</p> : <ProfileScreen />;
}

function Probe() {
  useMe();
  return null;
}

describe('sign-out', () => {
  it('Member signs out from the Tôi tab', async () => {
    const user = userEvent.setup();
    vi.mocked(h.api.signOut).mockImplementation(async () => {
      vi.mocked(h.api.me).mockRejectedValue(new Error('not signed in'));
    });
    renderWithQuery(<Gate />);
    await user.click(await screen.findByRole('button', { name: 'Đăng xuất' }));
    expect(await screen.findByText('Đã đăng xuất')).toBeInTheDocument();
    expect(h.api.signOut).toHaveBeenCalledTimes(1);
  });

  it('Wrong Google account signs out from the code entry', async () => {
    const user = userEvent.setup();
    renderWithQuery(<><Probe /><JoinGroup onJoined={() => undefined} /></>);
    await waitFor(() => expect(h.api.me).toHaveBeenCalledTimes(1));
    await user.click(screen.getByRole('button', { name: 'Đăng xuất' }));
    await waitFor(() => expect(h.api.signOut).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(h.api.me).toHaveBeenCalledTimes(2));
  });

  it('Sign-out without unsaved work asks nothing', async () => {
    h.api = fakeApi(phi);
    const user = userEvent.setup();
    renderWithQuery(<ProfileScreen />);
    await user.click(await screen.findByRole('button', { name: 'Đăng xuất' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(h.api.signOut).toHaveBeenCalledTimes(1);
  });

  it('Web sign-out still keeps notifications', async () => {
    const user = userEvent.setup();
    renderWithQuery(<ProfileScreen />);
    await user.click(await screen.findByRole('button', { name: 'Đăng xuất' }));
    await waitFor(() => expect(h.api.signOut).toHaveBeenCalledTimes(1));
    expect(h.api.unsubscribePush).not.toHaveBeenCalled();
    expect(iosBridge.iosPushToken).not.toHaveBeenCalled();
  });
});

describe('iOS app', () => {
  beforeEach(() => { resetIosBridge(true); });

  it('Member signs out on the iOS app', async () => {
    const user = userEvent.setup();
    vi.mocked(h.api.signOut).mockImplementation(async () => {
      vi.mocked(h.api.me).mockRejectedValue(new Error('not signed in'));
    });
    renderWithQuery(<Gate />);
    await user.click(await screen.findByRole('button', { name: 'Đăng xuất' }));
    expect(await screen.findByText('Đã đăng xuất')).toBeInTheDocument();
    expect(h.api.signOut).toHaveBeenCalledTimes(1);
  });

  it('Sign-out on iOS stops that iPhone\'s notifications', async () => {
    const user = userEvent.setup();
    iosBridge.iosPushToken.mockResolvedValue('ab…');
    renderWithQuery(<ProfileScreen />);
    await user.click(await screen.findByRole('button', { name: 'Đăng xuất' }));
    await waitFor(() => expect(h.api.signOut).toHaveBeenCalledTimes(1));
    expect(h.api.unsubscribePush).toHaveBeenCalledWith('ab…');
    expect(iosBridge.iosForgetPushToken).toHaveBeenCalledTimes(1);
    const unsubscribe = vi.mocked(h.api.unsubscribePush).mock.invocationCallOrder[0] ?? 0;
    const forget = iosBridge.iosForgetPushToken.mock.invocationCallOrder[0] ?? 0;
    const out = vi.mocked(h.api.signOut).mock.invocationCallOrder[0] ?? 0;
    expect(unsubscribe).toBeLessThan(forget);
    expect(forget).toBeLessThan(out);

    vi.mocked(h.api.signOut).mockClear();
    iosBridge.iosForgetPushToken.mockClear();
    vi.mocked(h.api.unsubscribePush).mockRejectedValue(new Error('offline'));
    await user.click(screen.getByRole('button', { name: 'Đăng xuất' }));
    expect(await screen.findByText('Chưa đăng xuất được. Kiểm tra mạng rồi thử lại.')).toBeInTheDocument();
    expect(h.api.signOut).not.toHaveBeenCalled();
    expect(iosBridge.iosForgetPushToken).not.toHaveBeenCalled();
  });
});
