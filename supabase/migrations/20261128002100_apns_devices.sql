-- Capability: notifications / Opt-in on the iOS app, Delivery to the iOS app (change ios-app-testflight).
alter table public.push_subscriptions
  add column kind text not null default 'web',
  add column apns_environment text,
  alter column p256dh drop not null,
  alter column auth drop not null,
  add constraint push_subscriptions_kind check (kind in ('web', 'apns')),
  add constraint push_subscriptions_shape check (
    (kind = 'web' and p256dh is not null and auth is not null and apns_environment is null)
    or (kind = 'apns' and p256dh is null and auth is null
        and apns_environment in ('sandbox', 'production') and endpoint ~ '^[0-9a-f]{64,200}$'));
comment on column public.push_subscriptions.endpoint is
  'Web Push endpoint URL, or the APNs device token (lowercase hex) when kind = apns.';

-- The APNs provider token (JWT), reused for one 30-minute window. Only the service role (send-push) reads and writes it.
create table public.apns_provider_token (
  id int primary key default 1 check (id = 1),
  issued_at bigint not null,
  jwt text not null
);
alter table public.apns_provider_token enable row level security;
revoke all on public.apns_provider_token from anon, authenticated;

create or replace function public.subscribe_apns(p_token text, p_environment text) returns void
language plpgsql security definer set search_path = public as $$
declare t text := lower(trim(p_token));
begin
  if auth.uid() is null then raise exception 'sign in first' using errcode = '42501'; end if;
  if t is null or t !~ '^[0-9a-f]{64,200}$' then raise exception 'invalid device token' using errcode = '22023'; end if;
  if p_environment is null or p_environment not in ('sandbox', 'production') then
    raise exception 'invalid apns environment' using errcode = '22023';
  end if;
  insert into push_subscriptions (user_id, endpoint, kind, apns_environment) values (auth.uid(), t, 'apns', p_environment)
  on conflict (endpoint) do update set user_id = excluded.user_id, kind = 'apns', p256dh = null, auth = null,
    apns_environment = excluded.apns_environment;
end $$;
revoke execute on function public.subscribe_apns(text, text) from public, anon;
grant execute on function public.subscribe_apns(text, text) to authenticated;
