-- Capability: challenges (openspec/specs/challenges/spec.md)

create type public.challenge_type as enum ('total', 'progress', 'consistency', 'commit');

create table public.challenges (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  type public.challenge_type not null,
  exercise_id text references public.exercises (id),
  start_day date not null,
  end_day date not null,
  target numeric,
  team_target numeric,
  min_rate numeric check (min_rate is null or (min_rate > 0 and min_rate <= 1)),
  penalty text,
  lesson_id uuid references public.lessons (id) on delete set null,
  reward text,
  description text,
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  check (end_day >= start_day),
  check (type <> 'commit' or min_rate is not null)
);

create table public.challenge_members (
  challenge_id uuid not null references public.challenges (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  baseline numeric,
  before_photo uuid references public.photos (id) on delete set null,
  after_photo uuid references public.photos (id) on delete set null,
  primary key (challenge_id, user_id)
);

create table public.challenge_entries (
  challenge_id uuid not null references public.challenges (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  value numeric not null,
  primary key (challenge_id, user_id, day)
);

alter table public.challenges enable row level security;
alter table public.challenge_members enable row level security;
alter table public.challenge_entries enable row level security;
create policy challenges_read on public.challenges for select using (group_id = public.my_group());
create policy challenge_members_read on public.challenge_members for select
  using (exists (select 1 from public.challenges c where c.id = challenge_id and c.group_id = public.my_group()));
create policy challenge_entries_read on public.challenge_entries for select
  using (exists (select 1 from public.challenges c where c.id = challenge_id and c.group_id = public.my_group()));

create or replace function public.create_challenge(p jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare g uuid := require_leader(); id uuid; t challenge_type := (p->>'type')::challenge_type;
begin
  insert into challenges (group_id, name, type, exercise_id, start_day, end_day, target, team_target,
                          min_rate, penalty, lesson_id, reward, description, created_by)
  values (g, p->>'name', t, p->>'exercise_id', (p->>'start_day')::date, (p->>'end_day')::date,
          (p->>'target')::numeric, (p->>'team_target')::numeric,
          case when t = 'commit' then coalesce((p->>'min_rate')::numeric, 0.75) end,
          p->>'penalty', (p->>'lesson_id')::uuid, p->>'reward', p->>'description', auth.uid())
  returning challenges.id into id;
  return id;
end $$;

create or replace function public.challenge_in_my_group(p_id uuid) returns public.challenges
language plpgsql stable security definer set search_path = public as $$
declare c challenges;
begin
  select * into c from challenges where id = p_id and group_id = my_group();
  if not found then raise exception 'challenge not found' using errcode = 'P0002'; end if;
  return c;
end $$;

create or replace function public.join_challenge(p_id uuid, p_before_photo uuid) returns void
language plpgsql security definer set search_path = public as $$
declare c challenges := challenge_in_my_group(p_id);
begin
  if c.end_day < app_today() then raise exception 'this challenge has ended' using errcode = 'P0001'; end if;
  if c.type = 'commit' and not exists (
       select 1 from photos where id = p_before_photo and owner = auth.uid() and kind = 'challenge_before') then
    raise exception 'a before photo is required to join' using errcode = 'P0001';
  end if;
  insert into challenge_members (challenge_id, user_id, before_photo) values (c.id, auth.uid(), p_before_photo)
  on conflict do nothing;
end $$;

create or replace function public.set_after_photo(p_id uuid, p_photo uuid) returns void
language plpgsql security definer set search_path = public as $$
declare c challenges := challenge_in_my_group(p_id);
begin
  if app_today() < c.end_day - 2 then
    raise exception 'the after photo opens in the last three days' using errcode = 'P0001';
  end if;
  if not exists (select 1 from photos where id = p_photo and owner = auth.uid() and kind in ('challenge_after', 'challenge_before')) then
    raise exception 'photo not found' using errcode = 'P0002';
  end if;
  update challenge_members set after_photo = p_photo where challenge_id = c.id and user_id = auth.uid();
  if not found then raise exception 'join the challenge first' using errcode = 'P0001'; end if;
end $$;

-- value per participant and the share used for ranking, by challenge type.
create or replace function public.challenge_ranking(p_id uuid)
returns table (user_id uuid, value numeric, pct numeric, rank int)
language sql stable security definer set search_path = public as $$
  with c as (select * from challenge_in_my_group(p_id)),
  v as (
    select m.user_id,
           case c.type
             when 'total' then coalesce((select sum(e.value) from challenge_entries e where e.challenge_id = c.id and e.user_id = m.user_id), 0)
             when 'progress' then (select e.value from challenge_entries e where e.challenge_id = c.id and e.user_id = m.user_id order by e.day desc limit 1)
             else (select count(*) from challenge_entries e where e.challenge_id = c.id and e.user_id = m.user_id)::numeric
           end as value,
           case c.type
             when 'total' then coalesce((select sum(e.value) from challenge_entries e where e.challenge_id = c.id and e.user_id = m.user_id), 0) / nullif(c.target, 0)
             when 'progress' then ((select e.value from challenge_entries e where e.challenge_id = c.id and e.user_id = m.user_id order by e.day desc limit 1) - m.baseline) / nullif(m.baseline, 0)
             else (select count(*) from challenge_entries e where e.challenge_id = c.id and e.user_id = m.user_id)::numeric
                  / greatest(1, least(app_today(), c.end_day) - c.start_day + 1)
           end as pct,
           c.type
      from c join challenge_members m on m.challenge_id = c.id)
  select user_id, value, pct,
         (rank() over (order by case when type in ('progress', 'commit') then pct else value end desc nulls last))::int
    from v
$$;

-- Commitment progress: total days, days needed, days done, days left, rate, reachability, result.
create or replace function public.commit_progress(p_id uuid, p_user uuid)
returns table (total int, need int, done int, days_left int, rate numeric, possible boolean, passed boolean, penalised boolean)
language plpgsql stable security definer set search_path = public as $$
declare c challenges := challenge_in_my_group(p_id); t date := app_today(); tot int; nd int; dn int; today_done boolean; elapsed int; lft int;
begin
  perform assert_same_group(p_user);
  tot := c.end_day - c.start_day + 1;
  nd := ceil(coalesce(c.min_rate, 1) * tot);
  select count(*), bool_or(day = t) into dn, today_done
    from challenge_entries where challenge_id = c.id and user_id = p_user and day between c.start_day and c.end_day;
  today_done := coalesce(today_done, false);
  elapsed := case when t < c.start_day then 0 else least(t, c.end_day) - c.start_day + 1 end
             - case when t between c.start_day and c.end_day and not today_done then 1 else 0 end;
  lft := case when t < c.start_day then tot when t <= c.end_day then c.end_day - t + 1 - case when today_done then 1 else 0 end else 0 end;
  return query select tot, nd, dn, lft,
    case when elapsed > 0 then dn::numeric / elapsed else 1 end,
    dn + lft >= nd, dn >= nd, t > c.end_day and dn < nd;
end $$;

create or replace function public.log_challenge(p_id uuid, p_value numeric) returns void
language plpgsql security definer set search_path = public as $$
declare c challenges := challenge_in_my_group(p_id); t date := app_today(); before int; after int;
begin
  if not exists (select 1 from challenge_members where challenge_id = c.id and user_id = auth.uid()) then
    raise exception 'join the challenge first' using errcode = 'P0001';
  end if;
  if t not between c.start_day and c.end_day then raise exception 'this challenge is not running' using errcode = 'P0001'; end if;
  select rank into before from challenge_ranking(c.id) where user_id = auth.uid();
  case c.type
    when 'total' then
      insert into challenge_entries (challenge_id, user_id, day, value) values (c.id, auth.uid(), t, p_value)
      on conflict (challenge_id, user_id, day) do update set value = challenge_entries.value + excluded.value;
    when 'progress' then
      update challenge_members set baseline = p_value where challenge_id = c.id and user_id = auth.uid() and baseline is null;
      insert into challenge_entries (challenge_id, user_id, day, value) values (c.id, auth.uid(), t, p_value)
      on conflict (challenge_id, user_id, day) do update set value = excluded.value;
    else
      insert into challenge_entries (challenge_id, user_id, day, value) values (c.id, auth.uid(), t, 1) on conflict do nothing;
  end case;
  select rank into after from challenge_ranking(c.id) where user_id = auth.uid();
  if before is not null and after < before then
    perform post_event(c.group_id, auth.uid(), 'challenge_rank', jsonb_build_object('challenge_id', c.id, 'rank', after));
  end if;
end $$;
