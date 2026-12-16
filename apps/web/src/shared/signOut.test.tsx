// spec: membership (Sign out, Sign-out with unsaved work asks first) — change google-sign-in
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, leo, phi } from '../test/fakeApi';
import { renderWithQuery } from '../test/render';
import type { Api } from './api/types';
import { ProfileScreen } from '../features/profile/ProfileScreen';
import { JoinGroup } from '../features/onboarding/JoinGroup';
import { useMe } from './useMe';

const h = vi.hoisted(() => ({ api: null as unknown as Api }));
vi.mock('./api', () => ({ trial: false, configured: true, get api() { return h.api; } }));

beforeEach(() => { h.api = fakeApi(leo); });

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
});
