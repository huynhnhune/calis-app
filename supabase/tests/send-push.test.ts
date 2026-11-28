// spec: notifications / Delivery — Message text, Gone device (change add-push-notifications)
import { describe, expect, it, vi } from 'vitest';
import { deliver, messageFor, type Subscription } from '../functions/send-push/deliver';

const sub = (id: string): Subscription => ({ id, endpoint: `https://push/${id}`, p256dh: 'k', auth: 'a' });

describe('send-push', () => {
  it('Message text', () => {
    const m = messageFor({ kind: 'session_cancelled', payload: { reason: 'Trời mưa', day: '2026-12-01' } });
    expect(m.title).toBe('Buổi tập chung bị hủy');
    expect(m.body).toContain('Trời mưa');
    expect(messageFor({ kind: 'something-new', payload: {} }).title).toBeTruthy();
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
});
