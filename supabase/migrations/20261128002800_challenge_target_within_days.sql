-- Capability: challenges (openspec/specs/challenges/spec.md). Change challenge-polish: a consistency target may not exceed the challenge's days.

create or replace function public.create_challenge(p jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare g uuid := require_leader(); id uuid; t challenge_type := (p->>'type')::challenge_type; tg numeric := (p->>'target')::numeric;
begin
  if t = 'consistency' and (tg is null or tg <= 0 or tg <> trunc(tg)) then
    raise exception 'a consistency challenge needs a target in whole days' using errcode = 'P0001';
  end if;
  if t = 'consistency' and tg > (p->>'end_day')::date - (p->>'start_day')::date + 1 then
    raise exception 'a consistency target cannot be more than the days of the challenge' using errcode = 'P0001';
  end if;
  insert into challenges (group_id, name, type, exercise_id, start_day, end_day, target, team_target,
                          min_rate, penalty, lesson_id, reward, description, created_by)
  values (g, p->>'name', t, p->>'exercise_id', (p->>'start_day')::date, (p->>'end_day')::date,
          (p->>'target')::numeric, (p->>'team_target')::numeric,
          case when t = 'commit' then coalesce((p->>'min_rate')::numeric, 0.75) end,
          p->>'penalty', (p->>'lesson_id')::uuid, p->>'reward', p->>'description', auth.uid())
  returning challenges.id into id;
  return id;
end $$;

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
  if ('type' = any(changed) or 'target' = any(changed) or 'start_day' = any(changed) or 'end_day' = any(changed))
     and n.type = 'consistency' and n.target > n.end_day - n.start_day + 1 then
    raise exception 'a consistency target cannot be more than the days of the challenge' using errcode = 'P0001';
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
