// spec: notifications / Opt-in subscriptions — Turn notifications on, off, iPhone app not on the Home Screen
// spec: notifications / iOS app — Turn notifications on in the iOS app; Refused permission on iOS saves no device; Blocked notifications on iOS point to Settings; iOS app shows the button, not the Home Screen hint; Turning off on iOS keeps the web device; iOS notifications on shows the web hint; iOS notifications off shows no web hint
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { dong, fakeApi } from '../../test/fakeApi';
import { renderWithQuery } from '../../test/render';
import type { Api } from '../../shared/api/types';
import { ProfileScreen } from './ProfileScreen';
import { iosBridge, resetIosBridge } from '../../test/iosBridgeMock';

const h = vi.hoisted(() => ({ api: null as unknown as Api }));
vi.mock('../../shared/api', () => ({ trial: false, get api() { return h.api; } }));
const push = vi.hoisted(() => ({ pushState: vi.fn(), enablePush: vi.fn(), disablePush: vi.fn() }));
vi.mock('../../shared/push', () => push);
vi.mock('../../shared/ios/iosBridge', async () => (await import('../../test/iosBridgeMock')).iosBridge);

beforeEach(() => {
  h.api = fakeApi();
  push.pushState.mockReset(); push.enablePush.mockReset(); push.disablePush.mockReset();
  resetIosBridge(false);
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

  describe('iOS app', () => {
    beforeEach(() => {
      resetIosBridge(true);
    });

    it('Turn notifications on in the iOS app', async () => {
      const token = 'ab'.repeat(32);
      iosBridge.iosPushState.mockResolvedValueOnce('off').mockResolvedValue('on');
      iosBridge.iosEnablePush.mockResolvedValue({ token, environment: 'sandbox' });
      const user = await openRow();
      await user.click(await screen.findByRole('button', { name: 'Bật thông báo' }));
      await waitFor(() => expect(iosBridge.iosRememberPushToken).toHaveBeenCalledWith(token));
      expect(h.api.subscribeApns).toHaveBeenCalledWith(token, 'sandbox');
      expect(vi.mocked(h.api.subscribeApns).mock.invocationCallOrder[0] ?? 0).toBeLessThan(iosBridge.iosRememberPushToken.mock.invocationCallOrder[0] ?? Infinity);
    });

    it('Refused permission on iOS saves no device', async () => {
      iosBridge.iosPushState.mockResolvedValue('off');
      iosBridge.iosEnablePush.mockResolvedValue(null);
      const user = await openRow();
      await user.click(await screen.findByRole('button', { name: 'Bật thông báo' }));
      await waitFor(() => expect(iosBridge.iosEnablePush).toHaveBeenCalled());
      expect(h.api.subscribeApns).not.toHaveBeenCalled();
      expect(iosBridge.iosRememberPushToken).not.toHaveBeenCalled();
    });

    it('Blocked notifications on iOS point to Settings', async () => {
      iosBridge.iosPushState.mockResolvedValue('denied');
      await openRow();
      expect(await screen.findByText('Bạn đã chặn thông báo. Vào Cài đặt của iPhone, cho phép thông báo cho app rồi quay lại đây.')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Bật thông báo' })).not.toBeInTheDocument();
      expect(screen.getByText('Bị chặn')).toBeInTheDocument();
    });

    it('iOS app shows the button, not the Home Screen hint', async () => {
      iosBridge.iosPushState.mockResolvedValue('off');
      await openRow();
      expect(await screen.findByRole('button', { name: 'Bật thông báo' })).toBeInTheDocument();
      expect(screen.queryByText(/Thêm vào MH chính/)).not.toBeInTheDocument();
      expect(push.pushState).not.toHaveBeenCalled();
    });

    it('Turning off on iOS keeps the web device', async () => {
      const token = 'ab'.repeat(32);
      iosBridge.iosPushState.mockResolvedValue('on');
      iosBridge.iosPushToken.mockResolvedValue(token);
      const user = await openRow();
      await user.click(await screen.findByRole('button', { name: 'Tắt thông báo' }));
      await waitFor(() => expect(iosBridge.iosForgetPushToken).toHaveBeenCalled());
      expect(h.api.unsubscribePush).toHaveBeenCalledWith(token);
      expect(vi.mocked(h.api.unsubscribePush).mock.invocationCallOrder[0] ?? 0).toBeLessThan(iosBridge.iosForgetPushToken.mock.invocationCallOrder[0] ?? Infinity);
    });

    it('iOS notifications on shows the web hint', async () => {
      iosBridge.iosPushState.mockResolvedValue('on');
      await openRow();
      expect(await screen.findByText('Nếu đã bật thông báo ở bản web trên iPhone này, hãy mở bản web, vào Tôi → Thông báo → Tắt thông báo để không nhận hai lần.')).toBeInTheDocument();
    });

    it('iOS notifications off shows no web hint', async () => {
      iosBridge.iosPushState.mockResolvedValue('off');
      await openRow();
      expect(await screen.findByRole('button', { name: 'Bật thông báo' })).toBeInTheDocument();
      expect(screen.queryByText(/^Nếu đã bật thông báo ở bản web/)).not.toBeInTheDocument();
    });
  });
});

describe('Notification settings · roles', () => {
  it('Notification settings name the vice lead', async () => {
    h.api = fakeApi(dong);
    push.pushState.mockResolvedValue('off');
    await openRow();
    expect(await screen.findByText(/khi trưởng nhóm hoặc vice lead giao hoặc sửa bài riêng cho bạn/)).toBeInTheDocument();
  });
});
