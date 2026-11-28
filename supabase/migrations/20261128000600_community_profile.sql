-- Capabilities: community and profile
-- (openspec/specs/community/spec.md, openspec/specs/profile/spec.md)

-- ================= community =================
create table public.feed_events (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  actor uuid references public.profiles (id) on delete cascade,
  kind text not null, -- pr | skill | streak | challenge_rank | checkin | session_cancelled | photo
  payload jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index feed_events_group_time on public.feed_events (group_id, created_at desc);

create table public.reactions (
  event_id uuid not null references public.feed_events (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  emoji text not null check (emoji in ('fire', 'muscle', 'clap', 'wow')),
  primary key (event_id, user_id, emoji)
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.feed_events (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (length(trim(body)) between 1 and 500),
  created_at timestamptz not null default now()
);

create table public.pokes (
  from_user uuid not null references public.profiles (id) on delete cascade,
  to_user uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  created_at timestamptz not null default now(),
  primary key (from_user, to_user, day)
);

alter table public.feed_events enable row level security;
alter table public.reactions enable row level security;
alter table public.comments enable row level security;
alter table public.pokes enable row level security;

create policy feed_read on public.feed_events for select using (group_id = public.my_group());
create policy reactions_read on public.reactions for select
  using (exists (select 1 from public.feed_events e where e.id = event_id and e.group_id = public.my_group()));
create policy comments_read on public.comments for select
  using (exists (select 1 from public.feed_events e where e.id = event_id and e.group_id = public.my_group()));
create policy comments_write on public.comments for insert
  with check (user_id = auth.uid() and exists (select 1 from public.feed_events e where e.id = event_id and e.group_id = public.my_group()));
create policy comments_delete_own on public.comments for delete using (user_id = auth.uid());
create policy pokes_read on public.pokes for select using (from_user = auth.uid() or to_user = auth.uid());

create or replace function public.post_event(p_group uuid, p_actor uuid, p_kind text, p_payload jsonb) returns void
language sql security definer set search_path = public as $$
  insert into feed_events (group_id, actor, kind, payload) values (p_group, p_actor, p_kind, coalesce(p_payload, '{}'))
$$;
revoke execute on function public.post_event(uuid, uuid, text, jsonb) from public, anon, authenticated;

create or replace function public.toggle_reaction(p_event uuid, p_emoji text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from feed_events where id = p_event and group_id = my_group()) then
    raise exception 'event not found' using errcode = 'P0002';
  end if;
  delete from reactions where event_id = p_event and user_id = auth.uid() and emoji = p_emoji;
  if found then return false; end if;
  insert into reactions (event_id, user_id, emoji) values (p_event, auth.uid(), p_emoji);
  return true;
end $$;

create or replace function public.poke(p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_user = auth.uid() or group_of(p_user) is distinct from my_group() then
    raise exception 'you can only poke someone else in your group' using errcode = 'P0001';
  end if;
  if exists (select 1 from day_entries where user_id = p_user and day = app_today() and (mode is not null or completed_at is not null))
     or is_resting(p_user, app_today()) then
    raise exception 'this member has already confirmed today or is resting' using errcode = 'P0001';
  end if;
  insert into pokes (from_user, to_user, day) values (auth.uid(), p_user, app_today()) on conflict do nothing;
end $$;

create or replace function public.album()
returns setof public.photos
language sql stable security definer set search_path = public as $$
  select * from photos where group_id = my_group() and kind in ('album', 'session') order by created_at desc
$$;

-- Feed: session cancelled, check-ins, streak milestones.
create or replace function public.feed_on_session_cancel() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform post_event(new.group_id, new.cancelled_by, 'session_cancelled',
    jsonb_build_object('session_id', new.id, 'day', new.day, 'reason', new.cancelled_reason));
  return new;
end $$;
create trigger feed_on_session_cancel after update of cancelled_reason on public.sessions
  for each row when (old.cancelled_reason is null and new.cancelled_reason is not null)
  execute function public.feed_on_session_cancel();

create or replace function public.feed_on_checkin() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform post_event((select group_id from sessions where id = new.session_id), new.user_id, 'checkin',
    jsonb_build_object('session_id', new.session_id));
  return new;
end $$;
create trigger feed_on_checkin after insert on public.checkins
  for each row execute function public.feed_on_checkin();

create or replace function public.feed_on_completion() returns trigger
language plpgsql security definer set search_path = public as $$
declare s int := streak(new.user_id);
begin
  if s in (7, 14, 21, 30, 50, 100) then
    perform post_event(new.group_id, new.user_id, 'streak', jsonb_build_object('days', s));
  end if;
  return new;
end $$;
create trigger feed_on_completion after update of completed_at on public.day_entries
  for each row when (old.completed_at is null and new.completed_at is not null)
  execute function public.feed_on_completion();

-- ================= profile =================
create type public.fitness_test as enum ('pushup', 'pullup', 'dips', 'plank', 'hang');
create type public.body_metric as enum ('weight', 'waist', 'chest', 'arm', 'rhr');

create table public.fitness_tests (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  test public.fitness_test not null,
  value numeric not null check (value > 0),
  measured_on date not null default public.app_today(),
  created_at timestamptz not null default now()
);

create table public.body_metrics (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  metric public.body_metric not null,
  value numeric not null check (value > 0),
  measured_on date not null default public.app_today()
);

create table public.skill_progress (
  user_id uuid not null references public.profiles (id) on delete cascade,
  skill text not null check (skill in ('front_lever', 'planche', 'handstand', 'muscle_up')),
  stage int not null default 0 check (stage between 0 and 4),
  best text,
  achieved_on date,
  verified_by uuid references public.profiles (id),
  primary key (user_id, skill)
);

alter table public.fitness_tests enable row level security;
alter table public.body_metrics enable row level security;
alter table public.skill_progress enable row level security;
create policy tests_read on public.fitness_tests for select using (public.group_of(user_id) = public.my_group());
create policy body_read_own on public.body_metrics for select using (user_id = auth.uid());
create policy skills_read on public.skill_progress for select using (public.group_of(user_id) = public.my_group());

create or replace function public.record_test(p_test public.fitness_test, p_value numeric) returns void
language plpgsql security definer set search_path = public as $$
declare prev numeric;
begin
  select max(value) into prev from fitness_tests where user_id = auth.uid() and test = p_test;
  insert into fitness_tests (user_id, test, value) values (auth.uid(), p_test, p_value);
  if prev is not null and p_value > prev then
    perform post_event(my_group(), auth.uid(), 'pr', jsonb_build_object('test', p_test, 'value', p_value, 'previous', prev));
  end if;
end $$;

create or replace function public.test_summary(p_user uuid)
returns table (test public.fitness_test, best numeric, latest numeric, first numeric, measurements int)
language plpgsql stable security definer set search_path = public as $$
begin
  perform assert_same_group(p_user);
  return query
    select t.test, max(t.value),
           (array_agg(t.value order by t.measured_on desc, t.id desc))[1],
           (array_agg(t.value order by t.measured_on, t.id))[1],
           count(*)::int
      from fitness_tests t where t.user_id = p_user group by t.test order by t.test;
end $$;

create or replace function public.record_body_metric(p_metric public.body_metric, p_value numeric, p_day date default null) returns void
language sql security definer set search_path = public as $$
  insert into body_metrics (user_id, metric, value, measured_on) values (auth.uid(), p_metric, p_value, coalesce(p_day, app_today()))
$$;

-- Body metrics as others may see them: hidden, percent change only, or full values.
create or replace function public.body_summary(p_user uuid)
returns table (metric public.body_metric, first_value numeric, last_value numeric, pct_change numeric)
language plpgsql stable security definer set search_path = public as $$
declare pr text := (select privacy from profiles where id = p_user); own boolean := p_user = auth.uid();
begin
  perform assert_same_group(p_user);
  if not own and pr = 'private' then return; end if;
  return query
    with s as (
      select b.metric,
             (array_agg(b.value order by b.measured_on, b.id))[1] as f,
             (array_agg(b.value order by b.measured_on desc, b.id desc))[1] as l
        from body_metrics b where b.user_id = p_user group by b.metric)
    select s.metric,
           case when own or pr = 'public' then s.f end,
           case when own or pr = 'public' then s.l end,
           (s.l - s.f) / s.f * 100
      from s order by s.metric;
end $$;

create or replace function public.record_skill_stage(p_skill text, p_best text) returns int
language plpgsql security definer set search_path = public as $$
declare s int;
begin
  insert into skill_progress (user_id, skill, stage, best, achieved_on) values (auth.uid(), p_skill, 1, p_best, app_today())
  on conflict (user_id, skill) do update
    set stage = skill_progress.stage + 1, best = excluded.best, achieved_on = excluded.achieved_on, verified_by = null
  returning stage into s;
  perform post_event(my_group(), auth.uid(), 'skill', jsonb_build_object('skill', p_skill, 'stage', s));
  return s;
exception when check_violation then
  raise exception 'already at the top stage' using errcode = 'P0001';
end $$;

-- (max pull-ups + max push-ups + max dips) / body weight, using the latest values.
-- Returned to the member and to the leader (unless the member hides body metrics).
create or replace function public.strength_score(p_user uuid) returns numeric
language plpgsql stable security definer set search_path = public as $$
declare total numeric; w numeric; pr text := (select privacy from profiles where id = p_user);
begin
  perform assert_same_group(p_user);
  if p_user <> auth.uid() and not (is_leader(my_group()) and pr <> 'private') then return null; end if;
  select sum(latest) into total from test_summary(p_user) where test in ('pullup', 'pushup', 'dips');
  select value into w from body_metrics where user_id = p_user and metric = 'weight' order by measured_on desc, id desc limit 1;
  return case when w is null or total is null then null else total / w end;
end $$;

-- Pull, push and core against targets above the advanced level (0..1).
create or replace function public.strengths(p_user uuid) returns table (area text, score numeric)
language sql stable security definer set search_path = public as $$
  with t as (select test, latest from test_summary(p_user))
  select 'pull', least(1, (coalesce((select latest from t where test = 'pullup'), 0) / 20 + coalesce((select latest from t where test = 'hang'), 0) / 120) / 2)
  union all
  select 'push', least(1, (coalesce((select latest from t where test = 'pushup'), 0) / 50 + coalesce((select latest from t where test = 'dips'), 0) / 30) / 2)
  union all
  select 'core', least(1, coalesce((select latest from t where test = 'plank'), 0) / 180)
$$;

-- Completed vs planned days over the last p_days days, today excluded (member or leader).
create or replace function public.attendance(p_user uuid, p_days int default 28) returns table (done int, planned int)
language plpgsql stable security definer set search_path = public as $$
begin
  perform assert_same_group(p_user);
  if p_user <> auth.uid() and not is_leader(my_group()) then
    raise exception 'only the leader can do this' using errcode = '42501';
  end if;
  return query
    select (select count(*)::int from day_entries e
             where e.user_id = p_user and e.completed_at is not null and e.day between app_today() - p_days and app_today() - 1),
           (select count(*)::int from generate_series(app_today() - p_days, app_today() - 1, interval '1 day') d
             where is_training_day(p_user, d::date));
end $$;
