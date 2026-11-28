-- Capability: notifications / Delivery, Opt-in subscriptions (knowledge/decisions/web-push.md).

-- Turning notifications off on this device. Only the owner's own row can be removed.
create or replace function public.unsubscribe_push(p_endpoint text) returns void
language sql security definer set search_path = public as $$
  delete from push_subscriptions where endpoint = p_endpoint and user_id = auth.uid()
$$;

-- Marks unsent rows as sent and returns them, so overlapping sender runs never deliver a row twice.
-- Server only: the send-push Edge Function calls it with the service role.
create or replace function public.claim_notifications(p_limit int default 200)
returns table (id bigint, user_id uuid, kind text, payload jsonb)
language sql security definer set search_path = public as $$
  update notification_queue q set sent_at = now()
   where q.id in (select n.id from notification_queue n where n.sent_at is null order by n.id limit p_limit for update skip locked)
  returning q.id, q.user_id, q.kind, q.payload
$$;
revoke execute on function public.claim_notifications(int) from public, anon, authenticated;
