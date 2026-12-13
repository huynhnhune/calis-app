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
});
