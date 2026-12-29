-- Capability: challenges (openspec/specs/challenges/spec.md). Change edit-challenge: edit, delete and cancel a challenge; the cancelled state in every reader.

alter table public.challenges
  add column version int not null default 0,
  add column cancelled_on date,
  add column cancelled_by uuid references public.profiles (id) on delete set null,
  add constraint challenges_cancel_in_range check (cancelled_on is null or cancelled_on between start_day and end_day);

create or replace function public.lock_challenge(p_id uuid, p_exclusive boolean) returns public.challenges
language plpgsql security definer set search_path = public as $$
declare c challenges;
begin
  if p_exclusive then
    select * into c from challenges where id = p_id and group_id = my_group() for update;
  else
    select * into c from challenges where id = p_id and group_id = my_group() for share;
  end if;
  if not found then raise exception 'challenge not found' using errcode = 'P0002'; end if;
  return c;
end $$;
revoke execute on function public.lock_challenge(uuid, boolean) from public, anon, authenticated;

create or replace function public.refuse_cancelled(c public.challenges) returns void
language plpgsql as $$
begin
  if c.cancelled_on is not null then
    raise exception 'this challenge was cancelled and is not running' using errcode = 'P0001';
  end if;
end $$;
revoke execute on function public.refuse_cancelled(public.challenges) from public, anon, authenticated;

create or replace function public.update_challenge(p_id uuid, p_version int, p jsonb) returns int
language plpgsql security definer set search_path = public as $$
declare g uuid; c challenges; n challenges; k text; t date := app_today(); changed text[] := '{}';
begin
  g := require_leader();
  c := lock_challenge(p_id, true);
  for k in select jsonb_object_keys(p) loop
    if k not in ('name', 'type', 'start_day', 'end_day', 'target', 'team_target', 'min_rate', 'penalty', 'lesson_id', 'exercise_id', 'description', 'reward') then
      raise exception 'unknown challenge field %', k using errcode = '22023';
    end if;
  end loop;
  perform refuse_cancelled(c);
  if t > c.end_day then raise exception 'an ended challenge cannot be edited' using errcode = 'P0001'; end if;

  n := c;
  if p ? 'name' then n.name := trim(p->>'name'); end if;
  if p ? 'type' then n.type := (p->>'type')::challenge_type; end if;
  if p ? 'start_day' then n.start_day := (p->>'start_day')::date; end if;
  if p ? 'end_day' then n.end_day := (p->>'end_day')::date; end if;
  if p ? 'target' then n.target := (p->>'target')::numeric; end if;
  if p ? 'team_target' then n.team_target := (p->>'team_target')::numeric; end if;
  if p ? 'min_rate' then n.min_rate := (p->>'min_rate')::numeric; end if;
  if p ? 'penalty' then n.penalty := nullif(trim(p->>'penalty'), ''); end if;
  if p ? 'description' then n.description := nullif(trim(p->>'description'), ''); end if;
  if p ? 'reward' then n.reward := nullif(trim(p->>'reward'), ''); end if;
  if p ? 'exercise_id' then n.exercise_id := nullif(p->>'exercise_id', ''); end if;
  if p ? 'lesson_id' then n.lesson_id := nullif(p->>'lesson_id', '')::uuid; end if;
  n.min_rate := case when n.type = 'commit' then coalesce(n.min_rate, 0.75) end;

  if n.name is distinct from c.name then changed := array_append(changed, 'name'); end if;
  if n.type is distinct from c.type then changed := array_append(changed, 'type'); end if;
  if n.start_day is distinct from c.start_day then changed := array_append(changed, 'start_day'); end if;
  if n.end_day is distinct from c.end_day then changed := array_append(changed, 'end_day'); end if;
  if n.target is distinct from c.target then changed := array_append(changed, 'target'); end if;
  if n.team_target is distinct from c.team_target then changed := array_append(changed, 'team_target'); end if;
  if n.min_rate is distinct from c.min_rate then changed := array_append(changed, 'min_rate'); end if;
  if n.penalty is distinct from c.penalty then changed := array_append(changed, 'penalty'); end if;
  if n.lesson_id is distinct from c.lesson_id then changed := array_append(changed, 'lesson_id'); end if;
  if n.exercise_id is distinct from c.exercise_id then changed := array_append(changed, 'exercise_id'); end if;
  if n.description is distinct from c.description then changed := array_append(changed, 'description'); end if;
  if n.reward is distinct from c.reward then changed := array_append(changed, 'reward'); end if;
  if cardinality(changed) = 0 then return c.version; end if;

  if c.version <> p_version then
    raise exception 'this challenge was changed by someone else' using errcode = 'P0001';
  end if;
  if t >= c.start_day and exists (select 1 from unnest(changed) f where f not in ('name', 'description', 'reward')) then
    raise exception 'a started challenge only takes a new name, description or reward' using errcode = 'P0001';
  end if;
  if 'type' = any(changed) and exists (select 1 from challenge_members m where m.challenge_id = c.id and m.left_at is null) then
    raise exception 'members have joined, so the type cannot change' using errcode = 'P0001';
  end if;
  if 'start_day' = any(changed) and n.start_day < t then
    raise exception 'the start day cannot be before today' using errcode = 'P0001';
  end if;
  if 'name' = any(changed) and (n.name is null or n.name = '') then
    raise exception 'a challenge needs a name' using errcode = 'P0001';
  end if;
  if ('start_day' = any(changed) or 'end_day' = any(changed)) and n.end_day < n.start_day then
    raise exception 'the end day cannot be before the start day' using errcode = 'P0001';
  end if;
  if ('type' = any(changed) or 'target' = any(changed)) and n.type = 'consistency'
     and (n.target is null or n.target <= 0 or n.target <> trunc(n.target)) then
    raise exception 'a consistency challenge needs a target in whole days' using errcode = 'P0001';
  end if;
  if ('type' = any(changed) or 'min_rate' = any(changed)) and n.type = 'commit'
     and (n.min_rate <= 0 or n.min_rate > 1) then
    raise exception 'the minimum rate must be above 0 and at most 1' using errcode = 'P0001';
  end if;

  update challenges set name = n.name, type = n.type, exercise_id = n.exercise_id, start_day = n.start_day,
         end_day = n.end_day, target = n.target, team_target = n.team_target, min_rate = n.min_rate,
         penalty = n.penalty, lesson_id = n.lesson_id, reward = n.reward, description = n.description,
         version = c.version + 1
   where id = c.id;
  return c.version + 1;
end $$;

create or replace function public.delete_challenge(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare g uuid; c challenges;
begin
  g := require_leader();
  c := lock_challenge(p_id, true);
  perform refuse_cancelled(c);
  if app_today() >= c.start_day then
    raise exception 'only an upcoming challenge can be deleted' using errcode = 'P0001';
  end if;
  delete from feed_events where group_id = c.group_id and kind = 'challenge_rank' and payload->>'challenge_id' = c.id::text;
  delete from challenges where id = c.id;
end $$;

create or replace function public.cancel_challenge(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare g uuid; c challenges;
begin
  g := require_leader();
  c := lock_challenge(p_id, true);
  perform refuse_cancelled(c);
  if app_today() < c.start_day or app_today() > c.end_day then
    raise exception 'only a running challenge can be cancelled' using errcode = 'P0001';
  end if;
  update challenges set cancelled_on = app_today(), cancelled_by = auth.uid() where id = c.id;
end $$;

revoke execute on function public.update_challenge(uuid, int, jsonb) from public, anon;
grant execute on function public.update_challenge(uuid, int, jsonb) to authenticated;
revoke execute on function public.delete_challenge(uuid) from public, anon;
grant execute on function public.delete_challenge(uuid) to authenticated;
revoke execute on function public.cancel_challenge(uuid) from public, anon;
grant execute on function public.cancel_challenge(uuid) to authenticated;

create or replace function public.join_challenge(p_id uuid, p_before_photo uuid) returns void
language plpgsql security definer set search_path = public as $$
declare c challenges := lock_challenge(p_id, false);
begin
  perform refuse_cancelled(c);
  if c.end_day < app_today() then raise exception 'this challenge has ended' using errcode = 'P0001'; end if;
  if c.type = 'commit' and not exists (
       select 1 from photos where id = p_before_photo and owner = auth.uid() and kind = 'challenge_before') then
    raise exception 'a before photo is required to join' using errcode = 'P0001';
  end if;
  insert into challenge_members (challenge_id, user_id, before_photo) values (c.id, auth.uid(), p_before_photo)
  on conflict (challenge_id, user_id) do update set left_at = null where challenge_members.left_at is not null;
end $$;

create or replace function public.leave_challenge(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare c challenges := lock_challenge(p_id, false);
begin
  perform refuse_cancelled(c);
  if c.type = 'commit' or c.end_day < app_today() then
    raise exception 'cannot leave this challenge' using errcode = 'P0001';
  end if;
  update challenge_members set left_at = now()
    where challenge_id = c.id and user_id = auth.uid() and left_at is null;
end $$;

create or replace function public.set_after_photo(p_id uuid, p_photo uuid) returns void
language plpgsql security definer set search_path = public as $$
declare c challenges := lock_challenge(p_id, false);
begin
  perform refuse_cancelled(c);
  if app_today() < c.end_day - 2 then
    raise exception 'the after photo opens in the last three days' using errcode = 'P0001';
  end if;
  if not exists (select 1 from photos where id = p_photo and owner = auth.uid() and kind in ('challenge_after', 'challenge_before')) then
    raise exception 'photo not found' using errcode = 'P0002';
  end if;
  update challenge_members set after_photo = p_photo where challenge_id = c.id and user_id = auth.uid();
  if not found then raise exception 'join the challenge first' using errcode = 'P0001'; end if;
end $$;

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
                  / greatest(1, least(app_today(), c.end_day, c.cancelled_on) - c.start_day + 1)
           end as pct,
           c.type
      from c join challenge_members m on m.challenge_id = c.id and m.left_at is null)
  select user_id, value, pct,
         (rank() over (order by case when type in ('progress', 'commit') then pct else value end desc nulls last))::int
    from v
$$;

create or replace function public.log_challenge(p_id uuid, p_value numeric) returns void
language plpgsql security definer set search_path = public as $$
declare c challenges := lock_challenge(p_id, false); t date := app_today(); before int; after int;
begin
  perform refuse_cancelled(c);
  perform 1 from challenge_members where challenge_id = c.id and user_id = auth.uid() and left_at is null for update;
  if not found then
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

create or replace function public.challenge_days(p_id uuid)
returns table (n int, day date, state text)
language plpgsql stable security invoker set search_path = public as $$
#variable_conflict use_column
declare c challenges := challenge_in_my_group(p_id); t date := app_today();
begin
  if c.type not in ('commit', 'consistency') then
    raise exception 'this challenge has no check-in days' using errcode = 'P0001';
  end if;
  if not exists (select 1 from challenge_members m
                  where m.challenge_id = c.id and m.user_id = auth.uid() and m.left_at is null) then
    raise exception 'join the challenge first' using errcode = 'P0001';
  end if;
  return query
    select (d.d - c.start_day + 1)::int, d.d,
           case when c.cancelled_on is not null then case when e.day is null then 'missed' else 'done' end
                when d.d > t then 'upcoming'
                when d.d = t then case when e.day is null then 'today_open' else 'today_done' end
                when e.day is null then 'missed' else 'done' end
      from (select g::date as d from generate_series(c.start_day::timestamp, c.end_day::timestamp, interval '1 day') g) d
      left join challenge_entries e on e.challenge_id = c.id and e.user_id = auth.uid() and e.day = d.d
     order by d.d;
end $$;

create or replace function public.challenge_commit_progress(p_id uuid, p_user uuid)
returns table (total int, need int, done int, days_left int, rate numeric, possible boolean, passed boolean, penalised boolean)
language plpgsql stable security definer set search_path = public as $$
declare c challenges := challenge_in_my_group(p_id); t date := app_today(); tot int; nd int; dn int; today_done boolean; elapsed int; lft int;
begin
  perform assert_same_group(p_user);
  tot := c.end_day - c.start_day + 1;
  nd := ceil(coalesce(c.min_rate, 1) * tot);
  select count(*), bool_or(day = t) into dn, today_done
    from challenge_entries where challenge_id = c.id and user_id = p_user and day between c.start_day and c.end_day;
  if c.cancelled_on is not null then
    elapsed := c.cancelled_on - c.start_day + 1;
    return query select tot, nd, dn, 0, dn::numeric / elapsed, dn >= nd, dn >= nd, false;
    return;
  end if;
  today_done := coalesce(today_done, false);
  elapsed := case when t < c.start_day then 0 else least(t, c.end_day) - c.start_day + 1 end
             - case when t between c.start_day and c.end_day and not today_done then 1 else 0 end;
  lft := case when t < c.start_day then tot when t <= c.end_day then c.end_day - t + 1 - case when today_done then 1 else 0 end else 0 end;
  return query select tot, nd, dn, lft,
    case when elapsed > 0 then dn::numeric / elapsed else 1 end,
    dn + lft >= nd, dn >= nd, t > c.end_day and dn < nd;
end $$;

create or replace function public.commit_progress(p_id uuid, p_user uuid)
returns table (total int, need int, done int, days_left int, rate numeric, possible boolean, passed boolean, penalised boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  if (challenge_in_my_group(p_id)).cancelled_on is not null then return; end if;
  return query select * from challenge_commit_progress(p_id, p_user);
end $$;

revoke execute on function public.challenge_commit_progress(uuid, uuid) from public, anon;
grant execute on function public.challenge_commit_progress(uuid, uuid) to authenticated;
