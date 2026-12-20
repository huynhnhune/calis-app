// spec: notifications / Delivery — Message text, Gone device (change add-push-notifications)
//   Delivery to the iOS app (change ios-app-testflight): "Web and iOS devices both receive", "Uninstalled iOS app is removed", "Web hint leaves the web device on".
import { describe, expect, it, vi } from 'vitest';
import { deliver, messageFor, type Subscription } from '../functions/send-push/deliver';

const sub = (id: string): Subscription => ({ id, endpoint: `https://push/${id}`, kind: 'web', p256dh: 'k', auth: 'a', apns_environment: null });
const apnsSub = (id: string): Subscription => ({ id, endpoint: 'ab'.repeat(32), kind: 'apns', p256dh: null, auth: null, apns_environment: 'sandbox' });

describe('send-push', () => {
  it('Message text', () => {
    const m = messageFor({ kind: 'session_cancelled', payload: { reason: 'Trời mưa', day: '2026-12-01' } });
    expect(m.title).toBe('Buổi tập chung bị hủy');
    expect(m.body).toContain('Trời mưa');
    expect(messageFor({ kind: 'something-new', payload: {} }).title).toBeTruthy();
  });

  it('names the leader and the days of a personal workout, and a change', () => {
    expect(messageFor({ kind: 'assigned', payload: { from: 'Phi Le', days: ['2026-11-27'], edited: false } })).toEqual(
      { title: 'Bạn có bài tập riêng', body: 'Phi Le giao bài riêng cho bạn · T6 27/11.', url: '/#today' });
    expect(messageFor({ kind: 'assigned', payload: { from: 'Phi Le', days: ['2026-11-27', '2026-11-28', '2026-11-30', '2026-12-01'], edited: false } }).body)
      .toBe('Phi Le giao bài riêng cho bạn · 4 ngày từ T6 27/11.');
    expect(messageFor({ kind: 'assigned', payload: { from: 'Phi Le', days: ['2026-11-30'], edited: true } })).toMatchObject(
      { title: 'Bài tập của bạn đã thay đổi', body: 'Phi Le vừa sửa bài riêng của bạn · T2 30/11.' });
    // Queued before this version: no name or days.
    expect(messageFor({ kind: 'assigned', payload: { day: '2026-11-27' } }).body).toBe('Trưởng nhóm giao bài riêng cho bạn.');
  });

  it('shows who commented and what', () => {
    expect(messageFor({ kind: 'comment', payload: { from: 'Đông', body: 'Đỉnh quá!', event_id: 'e1' } })).toEqual(
      { title: 'Đông bình luận bài của bạn', body: 'Đỉnh quá!', url: '/#group' });
  });

  it('Gone device', async () => {
    const send = vi.fn(async (s: Subscription, _message: string) => {
      if (s.id === 'old-phone') throw Object.assign(new Error('gone'), { statusCode: 410 });
    });
    const remove = vi.fn(async () => undefined);
    const result = await deliver(
      [{ id: 1, user_id: 'becky', kind: 'poke', payload: {} }],
      { subscriptionsOf: async () => [sub('old-phone'), sub('new-phone')], send, remove },
    );
    expect(send).toHaveBeenCalledTimes(2);
    expect(send.mock.calls[1]![0].id).toBe('new-phone');
    expect(JSON.parse(send.mock.calls[1]![1])).toMatchObject({ title: 'Có người nhắc bạn' });
    expect(remove).toHaveBeenCalledWith(expect.objectContaining({ id: 'old-phone' }));
    expect(result).toEqual({ sent: 1, removed: 1, failed: 0 });
  });

  it('keeps a device after a temporary failure', async () => {
    const remove = vi.fn(async () => undefined);
    const result = await deliver(
      [{ id: 2, user_id: 'leo', kind: 'reminder', payload: {} }],
      { subscriptionsOf: async () => [sub('phone')], send: async () => { throw Object.assign(new Error('busy'), { statusCode: 503 }); }, remove },
    );
    expect(remove).not.toHaveBeenCalled();
    expect(result).toEqual({ sent: 0, removed: 0, failed: 1 });
  });

  it('Web and iOS devices both receive', async () => {
    const send = vi.fn(async (_s: Subscription, _message: string) => undefined);
    const remove = vi.fn(async () => undefined);
    const result = await deliver(
      [{ id: 3, user_id: 'becky', kind: 'reminder', payload: {} }],
      { subscriptionsOf: async () => [sub('w'), apnsSub('a')], send, remove },
    );
    expect(send).toHaveBeenCalledTimes(2);
    expect(send.mock.calls[0]![0].id).toBe('w');
    expect(send.mock.calls[1]![0].id).toBe('a');
    expect(result).toEqual({ sent: 2, removed: 0, failed: 0 });
  });

  it('Uninstalled iOS app is removed', async () => {
    const run = async (error: Record<string, unknown> | null) => {
      const send = vi.fn(async (s: Subscription, _message: string) => {
        if (s.kind === 'apns' && error) throw Object.assign(new Error('apns'), error);
      });
      const remove = vi.fn(async (_s: Subscription) => undefined);
      const result = await deliver(
        [{ id: 4, user_id: 'becky', kind: 'reminder', payload: {} }],
        { subscriptionsOf: async () => [apnsSub('a'), sub('w')], send, remove },
      );
      return { send, remove, result };
    };

    const unregistered = await run({ statusCode: 410, reason: 'Unregistered' });
    expect(unregistered.remove).toHaveBeenCalledWith(expect.objectContaining({ id: 'a' }));
    expect(unregistered.send.mock.calls[1]![0].id).toBe('w');
    expect(unregistered.result).toEqual({ sent: 1, removed: 1, failed: 0 });

    const badToken = await run({ statusCode: 400, reason: 'BadDeviceToken' });
    expect(badToken.remove).toHaveBeenCalledWith(expect.objectContaining({ id: 'a' }));
    expect(badToken.result).toEqual({ sent: 1, removed: 1, failed: 0 });

    const otherTopic = await run({ statusCode: 400, reason: 'DeviceTokenNotForTopic' });
    expect(otherTopic.remove).not.toHaveBeenCalled();
    expect(otherTopic.result).toEqual({ sent: 1, removed: 0, failed: 1 });
  });

  it('Web hint leaves the web device on', async () => {
    const send = vi.fn(async (_s: Subscription, _message: string) => undefined);
    const remove = vi.fn(async () => undefined);
    const result = await deliver(
      [{ id: 5, user_id: 'leo', kind: 'poke', payload: {} }],
      { subscriptionsOf: async () => [sub('w'), apnsSub('a')], send, remove },
    );
    expect(send).toHaveBeenCalledTimes(2);
    expect(send.mock.calls[0]![0].id).toBe('w');
    expect(send.mock.calls[1]![0].id).toBe('a');
    expect(remove).not.toHaveBeenCalled();
    expect(result).toEqual({ sent: 2, removed: 0, failed: 0 });
  });
});
