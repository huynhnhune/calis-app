-- Capability: park-sessions (openspec/specs/park-sessions/spec.md)
-- Fixed weekly schedule, extra sessions, answers, check-ins, cancellations and session photos.

create table public.group_schedule (
  group_id uuid primary key references public.groups (id) on delete cascade,
  weekdays smallint[] not null default '{2,4}' check (cardinality(weekdays) between 1 and 7 and weekdays <@ '{0,1,2,3,4,5,6}'),
  start_time time not null default '18:00'
);

create type public.session_kind as enum ('fixed', 'extra');

create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  day date not null,
  start_time time not null,
  title text not null default 'Buổi tập chung',
  plan text,
  place text, -- null = the group's home park, which is not displayed
  kind public.session_kind not null,
  cancelled_reason text check (cancelled_reason is null or length(trim(cancelled_reason)) > 0),
  cancelled_by uuid references public.profiles (id),
  created_at timestamptz not null default now()
);
create unique index sessions_one_fixed_per_day on public.sessions (group_id, day) where kind = 'fixed';
create index sessions_group_day on public.sessions (group_id, day);

create table public.rsvps (
  session_id uuid not null references public.sessions (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  going boolean not null,
  primary key (session_id, user_id)
);

create table public.checkins (
  session_id uuid not null references public.sessions (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  at timestamptz not null default now(),
  primary key (session_id, user_id)
);

create type public.photo_kind as enum ('album', 'session', 'avatar', 'cover', 'challenge_before', 'challenge_after');

create table public.photos (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  owner uuid not null references public.profiles (id) on delete cascade,
  kind public.photo_kind not null,
  path text not null,
  caption text,
  session_id uuid references public.sessions (id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.group_schedule enable row level security;
alter table public.sessions enable row level security;
alter table public.rsvps enable row level security;
alter table public.checkins enable row level security;
alter table public.photos enable row level security;

create policy schedule_read on public.group_schedule for select using (group_id = public.my_group());
create policy sessions_read on public.sessions for select using (group_id = public.my_group());
create policy rsvps_read on public.rsvps for select
  using (exists (select 1 from public.sessions s where s.id = session_id and s.group_id = public.my_group()));
create policy checkins_read on public.checkins for select
  using (exists (select 1 from public.sessions s where s.id = session_id and s.group_id = public.my_group()));
-- Commitment-challenge photos: owner and leader only. Everything else: the whole group.
create policy photos_read on public.photos for select using (
  owner = auth.uid()
  or (group_id = public.my_group() and kind not in ('challenge_before', 'challenge_after'))
  or (kind in ('challenge_before', 'challenge_after') and public.is_leader(group_id)));
create policy photos_delete_own on public.photos for delete using (owner = auth.uid());

-- Every new group gets the default schedule.
create or replace function public.groups_default_schedule() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into group_schedule (group_id) values (new.id) on conflict do nothing;
  return new;
end $$;
create trigger groups_default_schedule after insert on public.groups
  for each row execute function public.groups_default_schedule();

-- Creates missing fixed sessions for the next p_days days and removes untouched
-- future fixed sessions that no longer match the schedule. Run daily by cron.
create or replace function public.ensure_fixed_sessions(p_group uuid, p_days int default 14) returns void
language plpgsql security definer set search_path = public as $$
declare sch group_schedule; t date := app_today();
begin
  select * into sch from group_schedule where group_id = p_group;
  if not found then return; end if;
  delete from sessions s
   where s.group_id = p_group and s.kind = 'fixed' and s.day >= t and s.cancelled_reason is null
     and not (extract(dow from s.day)::smallint = any (sch.weekdays))
     and not exists (select 1 from rsvps r where r.session_id = s.id)
     and not exists (select 1 from checkins c where c.session_id = s.id);
  update sessions set start_time = sch.start_time
   where group_id = p_group and kind = 'fixed' and day >= t and start_time <> sch.start_time;
  insert into sessions (group_id, day, start_time, kind)
  select p_group, d::date, sch.start_time, 'fixed'
    from generate_series(t, t + (p_days - 1), interval '1 day') d
   where extract(dow from d)::smallint = any (sch.weekdays)
  on conflict (group_id, day) where kind = 'fixed' do nothing;
end $$;
revoke execute on function public.ensure_fixed_sessions(uuid, int) from public, anon, authenticated;

create or replace function public.set_schedule(p_weekdays smallint[], p_start time) returns void
language plpgsql security definer set search_path = public as $$
declare g uuid := require_leader();
begin
  update group_schedule set weekdays = p_weekdays, start_time = p_start where group_id = g;
  perform ensure_fixed_sessions(g);
end $$;

create or replace function public.add_session(p_day date, p_start time, p_title text, p_plan text, p_place text)
returns uuid language plpgsql security definer set search_path = public as $$
declare g uuid := require_leader(); id uuid;
begin
  if p_day < app_today() then raise exception 'cannot add a session in the past' using errcode = 'P0001'; end if;
  insert into sessions (group_id, day, start_time, title, plan, place, kind)
  values (g, p_day, p_start, coalesce(nullif(trim(p_title), ''), 'Buổi tập chung'), nullif(trim(p_plan), ''), nullif(trim(p_place), ''), 'extra')
  returning sessions.id into id;
  return id;
end $$;

create or replace function public.session_in_my_group(p_session uuid) returns public.sessions
language plpgsql stable security definer set search_path = public as $$
declare s sessions;
begin
  select * into s from sessions where id = p_session and group_id = my_group();
  if not found then raise exception 'session not found' using errcode = 'P0002'; end if;
  return s;
end $$;

create or replace function public.cancel_session(p_session uuid, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare g uuid := require_leader(); s sessions := session_in_my_group(p_session);
begin
  if p_reason is null or length(trim(p_reason)) = 0 then
    raise exception 'a reason is required to cancel a session' using errcode = 'P0001';
  end if;
  update sessions set cancelled_reason = trim(p_reason), cancelled_by = auth.uid() where id = s.id;
end $$;

create or replace function public.restore_session(p_session uuid) returns void
language plpgsql security definer set search_path = public as $$
declare g uuid := require_leader(); s sessions := session_in_my_group(p_session);
begin
  update sessions set cancelled_reason = null, cancelled_by = null where id = s.id;
end $$;

create or replace function public.answer_session(p_session uuid, p_going boolean) returns void
language plpgsql security definer set search_path = public as $$
declare s sessions := session_in_my_group(p_session);
begin
  if s.cancelled_reason is not null then raise exception 'this session is cancelled' using errcode = 'P0001'; end if;
  if s.day < app_today() then raise exception 'this session is over' using errcode = 'P0001'; end if;
  insert into rsvps (session_id, user_id, going) values (s.id, auth.uid(), p_going)
  on conflict (session_id, user_id) do update set going = excluded.going;
end $$;

create or replace function public.check_in(p_session uuid) returns void
language plpgsql security definer set search_path = public as $$
declare s sessions := session_in_my_group(p_session);
begin
  if s.cancelled_reason is not null then raise exception 'this session is cancelled' using errcode = 'P0001'; end if;
  if s.day <> app_today() then raise exception 'check-in is only possible on the day of the session' using errcode = 'P0001'; end if;
  insert into checkins (session_id, user_id) values (s.id, auth.uid()) on conflict do nothing;
  insert into rsvps (session_id, user_id, going) values (s.id, auth.uid(), true)
  on conflict (session_id, user_id) do update set going = true;
end $$;

-- Adds a photo record (the file itself is uploaded to Storage first).
create or replace function public.add_photo(p_kind public.photo_kind, p_path text, p_caption text, p_session uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare g uuid := my_group(); id uuid;
begin
  if g is null then raise exception 'join a group first' using errcode = '42501'; end if;
  if p_kind = 'session' then
    perform session_in_my_group(p_session);
    if not exists (select 1 from checkins where session_id = p_session and user_id = auth.uid()) then
      raise exception 'check in to the session before adding photos' using errcode = 'P0001';
    end if;
  end if;
  if p_kind = 'cover' and not is_leader(g) then raise exception 'only the leader can do this' using errcode = '42501'; end if;
  insert into photos (group_id, owner, kind, path, caption, session_id)
  values (g, auth.uid(), p_kind, p_path, nullif(trim(p_caption), ''), case when p_kind = 'session' then p_session end)
  returning photos.id into id;
  return id;
end $$;
