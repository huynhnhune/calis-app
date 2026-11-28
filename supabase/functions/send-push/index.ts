// Supabase Edge Function (Deno): delivers queued notifications as Web Push messages.
// Invoke on a schedule (e.g. every minute) or from a database webhook on notification_queue.
// Env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT.
import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3';

const TEXT: Record<string, (p: Record<string, string>) => { title: string; body: string }> = {
  reminder: () => ({ title: 'Hôm nay bạn chưa tập', body: 'Mở app để xác nhận hoặc hoàn thành buổi tập.' }),
  poke: () => ({ title: 'Có người nhắc bạn', body: 'Xác nhận buổi tập hôm nay nhé!' }),
  session_cancelled: (p) => ({ title: 'Buổi tập chung bị hủy', body: `Lý do: ${p.reason ?? ''}` }),
  assigned: () => ({ title: 'Bạn có bài tập riêng', body: 'Anh Phi Le vừa giao bài cho bạn.' }),
};

Deno.serve(async () => {
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  webpush.setVapidDetails(Deno.env.get('VAPID_SUBJECT')!, Deno.env.get('VAPID_PUBLIC_KEY')!, Deno.env.get('VAPID_PRIVATE_KEY')!);
  const { data: queue, error } = await db.from('notification_queue').select('*').is('sent_at', null).limit(200);
  if (error) return new Response(error.message, { status: 500 });
  let sent = 0;
  for (const n of queue ?? []) {
    const { data: subs } = await db.from('push_subscriptions').select('*').eq('user_id', n.user_id);
    const msg = (TEXT[n.kind] ?? TEXT.reminder)(n.payload ?? {});
    for (const s of subs ?? []) {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(msg));
        sent++;
      } catch (e) {
        if ((e as { statusCode?: number }).statusCode === 410) await db.from('push_subscriptions').delete().eq('id', s.id);
      }
    }
    await db.from('notification_queue').update({ sent_at: new Date().toISOString() }).eq('id', n.id);
  }
  return Response.json({ sent });
});
