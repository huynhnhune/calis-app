-- Capability: training-calendar (openspec/specs/training-calendar/spec.md)
-- Training days (level defaults + personal plans with history), daily confirmation,
-- who trains on a day, streaks for daily trainers, weekly counts.

create table public.level_plans (
  group_id uuid not null references public.groups (id) on delete cascade,
  level public.member_level not null,
  weekdays smallint[] not null check (cardinality(weekdays) between 1 and 7 and weekdays <@ '{0,1,2,3,4,5,6}'),
  primary key (group_id, level)
);

-- A member's plan from effective_from on. to_default = back to the level default.
create table public.member_plans (
  id bigint generated always as identity primary key,
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  weekdays smallint[] check (weekdays is null or (cardinality(weekdays) between 1 and 7 and weekdays <@ '{0,1,2,3,4,5,6}')),
  to_default boolean not null default false,
  effective_from date not null,
  set_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  unique (user_id, effective_from),
  check (to_default or weekdays is not null)
);

create type public.day_mode as enum ('park', 'self', 'rest');

-- One row per member per day they interacted with. progress/snapshot are used by the daily log.
create table public.day_entries (
  user_id uuid not null references public.profiles (id) on delete cascade,
  group_id uuid not null references public.groups (id) on delete cascade,
  day date not null,
  mode public.day_mode,
  progress jsonb not null default '[]',
  completed_at timestamptz,
  snapshot jsonb,
  primary key (user_id, day)
);
create index day_entries_group_day on public.day_entries (group_id, day);

alter table public.level_plans enable row level security;
alter table public.member_plans enable row level security;
alter table public.day_entries enable row level security;
create policy level_plans_read on public.level_plans for select using (group_id = public.my_group());
create policy member_plans_read on public.member_plans for select using (group_id = public.my_group());
create policy day_entries_read on public.day_entries for select using (group_id = public.my_group());

-- Default plans for every new group: base Mon/Wed/Fri, mid all but Wed/Sun, adv every day.
create or replace function public.groups_default_plans() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into level_plans (group_id, level, weekdays) values
    (new.id, 'base', '{1,3,5}'), (new.id, 'mid', '{1,2,4,5,6}'), (new.id, 'adv', '{0,1,2,3,4,5,6}')
  on conflict do nothing;
  return new;
end $$;
create trigger groups_default_plans after insert on public.groups
  for each row execute function public.groups_default_plans();

-- Raises unless the caller may read data about p_user (same group). The owner (no auth) may.
create or replace function public.assert_same_group(p_user uuid) returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is not null and (group_of(p_user) is distinct from my_group() or my_group() is null) then
    raise exception 'not a member of your group' using errcode = '42501';
  end if;
end $$;

create or replace function public.plan_days(p_user uuid, p_day date) returns smallint[]
language plpgsql stable security definer set search_path = public as $$
declare mp member_plans; m memberships;
begin
  perform assert_same_group(p_user);
  select * into mp from member_plans where user_id = p_user and effective_from <= p_day
   order by effective_from desc limit 1;
  if found and not mp.to_default then return mp.weekdays; end if;
  select * into m from memberships where user_id = p_user;
  return (select weekdays from level_plans where group_id = m.group_id and level = m.level);
end $$;

create or replace function public.is_training_day(p_user uuid, p_day date) returns boolean
language sql stable security definer set search_path = public as $$
  select extract(dow from p_day)::smallint = any (plan_days(p_user, p_day))
$$;

create or replace function public.is_daily_trainer(p_user uuid, p_day date default null) returns boolean
language sql stable security definer set search_path = public as $$
  select cardinality(plan_days(p_user, coalesce(p_day, app_today()))) = 7
$$;

create or replace function public.check_weekdays(p_days smallint[]) returns void
language plpgsql immutable as $$
begin
  if p_days is null or cardinality(p_days) = 0 then
    raise exception 'choose at least one training day' using errcode = 'P0001';
  end if;
  if not (p_days <@ '{0,1,2,3,4,5,6}') then raise exception 'weekdays are 0 (Sunday) to 6 (Saturday)' using errcode = 'P0001'; end if;
end $$;

-- A member's own change applies from tomorrow.
create or replace function public.set_my_training_days(p_days smallint[]) returns void
language plpgsql security definer set search_path = public as $$
declare g uuid := my_group();
begin
  if g is null then raise exception 'join a group first' using errcode = '42501'; end if;
  perform check_weekdays(p_days);
  insert into member_plans (group_id, user_id, weekdays, to_default, effective_from, set_by)
  values (g, auth.uid(), (select array_agg(distinct d order by d) from unnest(p_days) d), false, app_today() + 1, auth.uid())
  on conflict (user_id, effective_from) do update set weekdays = excluded.weekdays, to_default = false, set_by = excluded.set_by;
end $$;

create or replace function public.reset_my_training_days() returns void
language plpgsql security definer set search_path = public as $$
declare g uuid := my_group();
begin
  insert into member_plans (group_id, user_id, weekdays, to_default, effective_from, set_by)
  values (g, auth.uid(), null, true, app_today() + 1, auth.uid())
  on conflict (user_id, effective_from) do update set weekdays = null, to_default = true, set_by = excluded.set_by;
end $$;

-- The leader's override applies from today. p_days = null returns the member to the level default.
create or replace function public.leader_set_training_days(p_user uuid, p_days smallint[]) returns void
language plpgsql security definer set search_path = public as $$
declare g uuid := require_leader();
begin
  if group_of(p_user) is distinct from g then raise exception 'not a member of your group' using errcode = 'P0001'; end if;
  if p_days is not null then perform check_weekdays(p_days); end if;
  insert into member_plans (group_id, user_id, weekdays, to_default, effective_from, set_by)
  values (g, p_user, p_days, p_days is null, app_today(), auth.uid())
  on conflict (user_id, effective_from) do update
    set weekdays = excluded.weekdays, to_default = excluded.to_default, set_by = excluded.set_by;
  delete from member_plans where user_id = p_user and effective_from > app_today();
end $$;

create or replace function public.set_level_plan(p_level public.member_level, p_days smallint[]) returns void
language plpgsql security definer set search_path = public as $$
declare g uuid := require_leader();
begin
  perform check_weekdays(p_days);
  update level_plans set weekdays = p_days where group_id = g and level = p_level;
end $$;

-- Confirm (or clear with null) how the caller trains on a day. Keeps park attendance in sync.
create or replace function public.confirm_day(p_day date, p_mode public.day_mode) returns void
language plpgsql security definer set search_path = public as $$
declare g uuid := my_group(); s sessions;
begin
  if g is null then raise exception 'join a group first' using errcode = '42501'; end if;
  if p_day < app_today() then raise exception 'past days cannot be changed' using errcode = 'P0001'; end if;
  if exists (select 1 from day_entries where user_id = auth.uid() and day = p_day and completed_at is not null) then
    raise exception 'this day is already completed' using errcode = 'P0001';
  end if;
  insert into day_entries (user_id, group_id, day, mode) values (auth.uid(), g, p_day, p_mode)
  on conflict (user_id, day) do update set mode = excluded.mode;

  select * into s from sessions where group_id = g and day = p_day and cancelled_reason is null
   order by start_time limit 1;
  if found then
    if p_mode = 'park' then
      insert into rsvps (session_id, user_id, going) values (s.id, auth.uid(), true)
      on conflict (session_id, user_id) do update set going = true;
    elsif p_mode is null then
      delete from rsvps where session_id = s.id and user_id = auth.uid();
    else
      update rsvps set going = false where session_id = s.id and user_id = auth.uid();
    end if;
  end if;
end $$;

-- Answering a session also confirms the day as park (or clears a park confirmation).
create or replace function public.answer_session(p_session uuid, p_going boolean) returns void
language plpgsql security definer set search_path = public as $$
declare s sessions := session_in_my_group(p_session);
begin
  if s.cancelled_reason is not null then raise exception 'this session is cancelled' using errcode = 'P0001'; end if;
  if s.day < app_today() then raise exception 'this session is over' using errcode = 'P0001'; end if;
  insert into rsvps (session_id, user_id, going) values (s.id, auth.uid(), p_going)
  on conflict (session_id, user_id) do update set going = excluded.going;
  if p_going then
    insert into day_entries (user_id, group_id, day, mode) values (auth.uid(), s.group_id, s.day, 'park')
    on conflict (user_id, day) do update set mode = 'park' where day_entries.completed_at is null;
  else
    update day_entries set mode = null where user_id = auth.uid() and day = s.day and mode = 'park' and completed_at is null;
  end if;
end $$;

-- Everyone in the caller's group and how they train on p_day.
-- status: park | self | rest (confirmed or planned) | none (training day, not confirmed).
create or replace function public.day_roster(p_day date)
returns table (user_id uuid, display_name text, level public.member_level, status text, done boolean)
language sql stable security definer set search_path = public as $$
  select m.user_id, p.display_name, m.level,
         case when e.mode is not null then e.mode::text
              when is_training_day(m.user_id, p_day) then 'none'
              else 'rest' end,
         coalesce(e.completed_at is not null, false)
    from memberships m
    join profiles p on p.id = m.user_id
    left join day_entries e on e.user_id = m.user_id and e.day = p_day
   where m.group_id = my_group()
   order by p.display_name
$$;

-- Consecutive completed days ending today (or yesterday if today is not finished).
-- Only daily trainers have a streak; a rest today resets it.
create or replace function public.streak(p_user uuid) returns int
language plpgsql stable security definer set search_path = public as $$
declare t date := app_today(); d date; n int := 0;
begin
  perform assert_same_group(p_user);
  if not is_daily_trainer(p_user, t) then return null; end if;
  if exists (select 1 from day_entries where user_id = p_user and day = t and mode = 'rest' and completed_at is null) then
    return 0;
  end if;
  d := case when exists (select 1 from day_entries where user_id = p_user and day = t and completed_at is not null)
            then t else t - 1 end;
  while exists (select 1 from day_entries where user_id = p_user and day = d and completed_at is not null) loop
    n := n + 1; d := d - 1;
  end loop;
  return n;
end $$;

-- Completed days this week (Monday to Sunday) against planned training days.
create or replace function public.week_count(p_user uuid) returns table (done int, planned int)
language sql stable security definer set search_path = public as $$
  with w as (select (app_today() - (extract(isodow from app_today())::int - 1))::date as monday)
  select (select count(*)::int from day_entries e, w
           where e.user_id = p_user and e.completed_at is not null and e.day between w.monday and w.monday + 6),
         (select count(*)::int from w, generate_series(w.monday, w.monday + 6, interval '1 day') d
           where is_training_day(p_user, d::date))
$$;
