// Pure delivery logic for the send-push Edge Function: no imports, so Deno runs it and Vitest (Node) tests it.
// spec: openspec/specs/notifications/spec.md — Requirement: Delivery.

export interface Queued { id: number; user_id: string; kind: string; payload: Record<string, unknown> | null }
export interface Subscription {
  id: string;
  endpoint: string;
  kind: 'web' | 'apns';
  p256dh: string | null;
  auth: string | null;
  apns_environment: 'sandbox' | 'production' | null;
}
export interface Message { title: string; body: string; url: string }
export interface DeliveryDeps {
  subscriptionsOf(userId: string): Promise<Subscription[]>;
  /** Sends one Web Push message; throws an error with `statusCode` on failure. */
  send(sub: Subscription, message: string): Promise<void>;
  remove(sub: Subscription): Promise<void>;
}

/** "T6 27/11" for '2026-11-27'. */
function shortDay(day: string): string {
  const d = new Date(`${day}T00:00:00Z`);
  const weekday = d.getUTCDay() === 0 ? 'CN' : `T${d.getUTCDay() + 1}`;
  return `${weekday} ${d.getUTCDate()}/${d.getUTCMonth() + 1}`;
}

function assignedText(p: Record<string, unknown>): Omit<Message, 'url'> {
  const from = typeof p.from === 'string' && p.from ? p.from : 'Trưởng nhóm';
  const days = Array.isArray(p.days) ? p.days.filter((d): d is string => typeof d === 'string') : [];
  const when = days.length === 0 ? '' : days.length === 1 ? ` · ${shortDay(days[0]!)}` : ` · ${days.length} ngày từ ${shortDay(days[0]!)}`;
  return p.edited === true
    ? { title: 'Bài tập của bạn đã thay đổi', body: `${from} vừa sửa bài riêng của bạn${when}.` }
    : { title: 'Bạn có bài tập riêng', body: `${from} giao bài riêng cho bạn${when}.` };
}

const TEXT: Record<string, (p: Record<string, unknown>) => Omit<Message, 'url'>> = {
  reminder: () => ({ title: 'Hôm nay bạn chưa tập', body: 'Mở app để xác nhận hoặc hoàn thành buổi tập.' }),
  poke: () => ({ title: 'Có người nhắc bạn', body: 'Xác nhận buổi tập hôm nay nhé!' }),
  session_cancelled: (p) => ({ title: 'Buổi tập chung bị hủy', body: `Lý do: ${String(p.reason ?? '')}` }),
  assigned: assignedText,
  comment: (p) => ({ title: `${String(p.from || 'Có người')} bình luận bài của bạn`, body: String(p.body ?? '') }),
};
const URL_FOR: Record<string, string> = { session_cancelled: '/#schedule', assigned: '/#today', comment: '/#group' };

export function messageFor(n: Pick<Queued, 'kind' | 'payload'>): Message {
  const text = (TEXT[n.kind] ?? (() => ({ title: 'Calis Lê Văn Tám', body: 'Có cập nhật mới trong nhóm.' })))(n.payload ?? {});
  return { ...text, url: URL_FOR[n.kind] ?? '/' };
}

/** 404 and 410 mean the device unsubscribed or the app was removed. */
const gone = (e: unknown) => {
  const { statusCode, reason } = e as { statusCode?: number; reason?: string };
  return statusCode === 404 || statusCode === 410 || (statusCode === 400 && reason === 'BadDeviceToken');
};

export async function deliver(rows: Queued[], deps: DeliveryDeps): Promise<{ sent: number; removed: number; failed: number }> {
  const result = { sent: 0, removed: 0, failed: 0 };
  for (const n of rows) {
    const message = JSON.stringify(messageFor(n));
    for (const sub of await deps.subscriptionsOf(n.user_id)) {
      try {
        await deps.send(sub, message);
        result.sent++;
      } catch (e) {
        if (gone(e)) { await deps.remove(sub); result.removed++; } else result.failed++;
      }
    }
  }
  return result;
}
