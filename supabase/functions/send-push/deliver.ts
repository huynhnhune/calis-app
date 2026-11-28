// Pure delivery logic for the send-push Edge Function: no imports, so Deno runs it and Vitest (Node) tests it.
// spec: openspec/specs/notifications/spec.md — Requirement: Delivery.

export interface Queued { id: number; user_id: string; kind: string; payload: Record<string, unknown> | null }
export interface Subscription { id: string; endpoint: string; p256dh: string; auth: string }
export interface Message { title: string; body: string; url: string }
export interface DeliveryDeps {
  subscriptionsOf(userId: string): Promise<Subscription[]>;
  /** Sends one Web Push message; throws an error with `statusCode` on failure. */
  send(sub: Subscription, message: string): Promise<void>;
  remove(sub: Subscription): Promise<void>;
}

const TEXT: Record<string, (p: Record<string, unknown>) => Omit<Message, 'url'>> = {
  reminder: () => ({ title: 'Hôm nay bạn chưa tập', body: 'Mở app để xác nhận hoặc hoàn thành buổi tập.' }),
  poke: () => ({ title: 'Có người nhắc bạn', body: 'Xác nhận buổi tập hôm nay nhé!' }),
  session_cancelled: (p) => ({ title: 'Buổi tập chung bị hủy', body: `Lý do: ${String(p.reason ?? '')}` }),
  assigned: () => ({ title: 'Bạn có bài tập riêng', body: 'Anh Phi Le vừa giao bài cho bạn.' }),
};
const URL_FOR: Record<string, string> = { session_cancelled: '/#schedule' };

export function messageFor(n: Pick<Queued, 'kind' | 'payload'>): Message {
  const text = (TEXT[n.kind] ?? (() => ({ title: 'Calis Lê Văn Tám', body: 'Có cập nhật mới trong nhóm.' })))(n.payload ?? {});
  return { ...text, url: URL_FOR[n.kind] ?? '/' };
}

/** 404 and 410 mean the device unsubscribed or the app was removed. */
const gone = (e: unknown) => [404, 410].includes((e as { statusCode?: number }).statusCode ?? 0);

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
