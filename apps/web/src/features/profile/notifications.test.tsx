// spec: notifications / Opt-in subscriptions — Turn notifications on, off, iPhone app not on the Home Screen
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi } from '../../test/fakeApi';
import { renderWithQuery } from '../../test/render';
import type { Api } from '../../shared/api/types';
import { ProfileScreen } from './ProfileScreen';

const h = vi.hoisted(() => ({ api: null as unknown as Api }));
vi.mock('../../shared/api', () => ({ trial: false, get api() { return h.api; } }));
const push = vi.hoisted(() => ({ pushState: vi.fn(), enablePush: vi.fn(), disablePush: vi.fn() }));
vi.mock('../../shared/push', () => push);

beforeEach(() => {
  h.api = fakeApi();
  push.pushState.mockReset(); push.enablePush.mockReset(); push.disablePush.mockReset();
});

async function openRow() {
  const user = userEvent.setup();
  renderWithQuery(<ProfileScreen />);
  await user.click(await screen.findByRole('button', { name: 'Thông báo' }));
  return user;
}

describe('Notifications', () => {
  it('Turn notifications on', async () => {
    push.pushState.mockResolvedValue('off');
    push.enablePush.mockResolvedValue({ endpoint: 'https://push/leo', p256dh: 'k', auth: 'a' });
    const user = await openRow();
    await user.click(await screen.findByRole('button', { name: 'Bật thông báo' }));
    await waitFor(() => expect(h.api.subscribePush).toHaveBeenCalledWith('https://push/leo', 'k', 'a'));
  });

  it('Turn notifications off', async () => {
    push.pushState.mockResolvedValue('on');
    push.disablePush.mockResolvedValue('https://push/leo');
    const user = await openRow();
    await user.click(await screen.findByRole('button', { name: 'Tắt thông báo' }));
    await waitFor(() => expect(h.api.unsubscribePush).toHaveBeenCalledWith('https://push/leo'));
  });

  it('iPhone app not on the Home Screen', async () => {
    push.pushState.mockResolvedValue('install');
    await openRow();
    expect(await screen.findByText(/Thêm vào MH chính/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Bật thông báo' })).not.toBeInTheDocument();
  });

  it('explains a refused permission', async () => {
    push.pushState.mockResolvedValue('denied');
    await openRow();
    expect(await screen.findByText(/Cài đặt/)).toBeInTheDocument();
  });

  it('nothing is saved when the member refuses the prompt', async () => {
    push.pushState.mockResolvedValue('off');
    push.enablePush.mockResolvedValue(null);
    const user = await openRow();
    await user.click(await screen.findByRole('button', { name: 'Bật thông báo' }));
    await waitFor(() => expect(push.enablePush).toHaveBeenCalled());
    expect(h.api.subscribePush).not.toHaveBeenCalled();
  });
});
