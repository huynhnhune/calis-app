-- Capability: membership (openspec/specs/membership/spec.md)
-- Groups, profiles, roles, levels and invite codes.

-- "Today" in the group's time zone. Tests may pin it with the app.today setting,
-- which is honoured only for the postgres session user so clients cannot change it.
create or replace function public.app_today() returns date
language sql stable as $$
  select coalesce(
    case when session_user = 'postgres' then nullif(current_setting('app.today', true), '')::date end,
    (now() at time zone 'Asia/Ho_Chi_Minh')::date)
$$;

create type public.member_role as enum ('leader', 'member');
create type public.member_level as enum ('base', 'mid', 'adv');

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  timezone text not null default 'Asia/Ho_Chi_Minh',
  home_place text not null default 'Công viên Lê Văn Tám',
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (length(trim(display_name)) between 1 and 40),
  privacy text not null default 'pct' check (privacy in ('private', 'pct', 'public')),
  avatar_path text,
  created_at timestamptz not null default now()
);

create table public.memberships (
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.member_role not null default 'member',
  level public.member_level not null default 'base',
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create unique index memberships_one_leader on public.memberships (group_id) where role = 'leader';
create unique index memberships_one_group on public.memberships (user_id); -- v1: one group per person

create table public.invites (
  code text primary key,
  group_id uuid not null references public.groups (id) on delete cascade,
  created_by uuid not null references public.profiles (id),
  expires_at timestamptz not null,
  revoked boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------- helpers used by policies and functions ----------
create or replace function public.my_group() returns uuid
language sql stable security definer set search_path = public as $$
  select group_id from memberships where user_id = auth.uid()
$$;

create or replace function public.is_leader(p_group uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from memberships where group_id = p_group and user_id = auth.uid() and role = 'leader')
$$;

create or replace function public.group_of(p_user uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select group_id from memberships where user_id = p_user
$$;

create or replace function public.require_leader() returns uuid
language plpgsql stable security definer set search_path = public as $$
declare g uuid := my_group();
begin
  if g is null or not is_leader(g) then
    raise exception 'only the leader can do this' using errcode = '42501';
  end if;
  return g;
end $$;

-- ---------- row-level security ----------
alter table public.groups enable row level security;
alter table public.profiles enable row level security;
alter table public.memberships enable row level security;
alter table public.invites enable row level security;

create policy groups_read on public.groups for select using (id = public.my_group());
create policy profiles_read on public.profiles for select
  using (id = auth.uid() or public.group_of(id) = public.my_group());
create policy profiles_update_own on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());
create policy memberships_read on public.memberships for select using (group_id = public.my_group());
create policy invites_read on public.invites for select using (public.is_leader(group_id));
-- No insert/update/delete policies: all writes go through the functions below.

-- ---------- functions ----------
-- Creates a group with its first leader (run by the owner when the system is set up).
create or replace function public.bootstrap_group(p_name text, p_leader uuid, p_display_name text)
returns uuid language plpgsql security definer set search_path = public as $$
declare g uuid;
begin
  insert into groups (name) values (p_name) returning id into g;
  insert into profiles (id, display_name) values (p_leader, p_display_name)
    on conflict (id) do update set display_name = excluded.display_name;
  insert into memberships (group_id, user_id, role, level) values (g, p_leader, 'leader', 'adv');
  return g;
end $$;
revoke execute on function public.bootstrap_group(text, uuid, text) from public, anon, authenticated;

create or replace function public.create_invite() returns text
language plpgsql security definer set search_path = public as $$
declare
  g uuid := require_leader();
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  c text;
begin
  update invites set revoked = true where group_id = g and not revoked;
  loop
    c := 'LVT-' || (select string_agg(substr(alphabet, 1 + floor(random() * 32)::int, 1), '') from generate_series(1, 4));
    exit when not exists (select 1 from invites where code = c);
  end loop;
  insert into invites (code, group_id, created_by, expires_at) values (c, g, auth.uid(), now() + interval '7 days');
  return c;
end $$;

create or replace function public.join_group(p_code text, p_display_name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare inv invites;
begin
  if auth.uid() is null then raise exception 'sign in first' using errcode = '42501'; end if;
  select * into inv from invites where code = upper(trim(p_code)) and not revoked;
  if not found then raise exception 'invite code is invalid' using errcode = 'P0001'; end if;
  if inv.expires_at < now() then raise exception 'invite code has expired' using errcode = 'P0001'; end if;
  insert into profiles (id, display_name) values (auth.uid(), p_display_name) on conflict (id) do nothing;
  insert into memberships (group_id, user_id) values (inv.group_id, auth.uid()) on conflict do nothing;
  return inv.group_id;
end $$;

create or replace function public.set_level(p_user uuid, p_level public.member_level) returns void
language plpgsql security definer set search_path = public as $$
declare g uuid := require_leader();
begin
  update memberships set level = p_level where group_id = g and user_id = p_user;
  if not found then raise exception 'not a member of your group' using errcode = 'P0001'; end if;
end $$;
