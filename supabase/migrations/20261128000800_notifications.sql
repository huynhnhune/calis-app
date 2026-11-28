-- Capability: notifications (openspec/specs/notifications/spec.md)
-- The database decides who is notified; the send-push Edge Function delivers the queue.

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

create table public.notification_queue (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null, -- reminder | poke | session_cancelled | assigned
  day date not null default public.app_today(),
  payload jsonb not null default '{}',
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
create unique index notification_one_reminder_per_day on public.notification_queue (user_id, day) where kind = 'reminder';

alter table public.push_subscriptions enable row level security;
alter table public.notification_queue enable row level security;
create policy subscriptions_own on public.push_subscriptions for select using (user_id = auth.uid());
create policy subscriptions_delete_own on public.push_subscriptions for delete using (user_id = auth.uid());
-- notification_queue: no client access at all.

create or replace function public.subscribe_push(p_endpoint text, p_p256dh text, p_auth text) returns void
language sql security definer set search_path = public as $$
  insert into push_subscriptions (user_id, endpoint, p256dh, auth) values (auth.uid(), p_endpoint, p_p256dh, p_auth)
  on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth
$$;

-- Queues a notification only for members who allowed notifications on some device.
create or replace function public.enqueue(p_user uuid, p_kind text, p_payload jsonb) returns void
language sql security definer set search_path = public as $$
  insert into notification_queue (user_id, kind, payload)
  select p_user, p_kind, coalesce(p_payload, '{}')
   where exists (select 1 from push_subscriptions where user_id = p_user)
  on conflict do nothing
$$;
revoke execute on function public.enqueue(uuid, text, jsonb) from public, anon, authenticated;

-- 21:00 in Asia/Ho_Chi_Minh (scheduled with pg_cron): one reminder per unfinished training day.
create or replace function public.evening_reminders() returns int
language plpgsql security definer set search_path = public as $$
declare n int := 0; r record;
begin
  for r in
    select m.user_id from memberships m
     where not is_resting(m.user_id, app_today())
       and not exists (select 1 from day_entries e where e.user_id = m.user_id and e.day = app_today() and e.completed_at is not null)
  loop
    perform enqueue(r.user_id, 'reminder', jsonb_build_object('day', app_today()));
    n := n + 1;
  end loop;
  return n;
end $$;
revoke execute on function public.evening_reminders() from public, anon, authenticated;

create or replace function public.notify_on_poke() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform enqueue(new.to_user, 'poke', jsonb_build_object('from', new.from_user));
  return new;
end $$;
create trigger notify_on_poke after insert on public.pokes for each row execute function public.notify_on_poke();

create or replace function public.notify_on_session_cancel() returns trigger
language plpgsql security definer set search_path = public as $$
declare r record;
begin
  for r in select user_id from rsvps where session_id = new.id and going loop
    perform enqueue(r.user_id, 'session_cancelled',
      jsonb_build_object('session_id', new.id, 'day', new.day, 'reason', new.cancelled_reason));
  end loop;
  return new;
end $$;
create trigger notify_on_session_cancel after update of cancelled_reason on public.sessions
  for each row when (old.cancelled_reason is null and new.cancelled_reason is not null)
  execute function public.notify_on_session_cancel();

create or replace function public.notify_on_personal_assignment() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform enqueue(new.target_user, 'assigned', jsonb_build_object('day', new.day));
  return new;
end $$;
create trigger notify_on_personal_assignment after insert on public.assignments
  for each row when (new.target_user is not null) execute function public.notify_on_personal_assignment();
