-- Capability: challenges (openspec/specs/challenges/spec.md). Change challenge-checkin-grid: check-in day grid, consistency target.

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
           case when d.d > t then 'upcoming'
                when d.d = t then case when e.day is null then 'today_open' else 'today_done' end
                when e.day is null then 'missed' else 'done' end
      from (select g::date as d from generate_series(c.start_day::timestamp, c.end_day::timestamp, interval '1 day') g) d
      left join challenge_entries e on e.challenge_id = c.id and e.user_id = auth.uid() and e.day = d.d
     order by d.d;
end $$;

create or replace function public.create_challenge(p jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare g uuid := require_leader(); id uuid; t challenge_type := (p->>'type')::challenge_type; tg numeric := (p->>'target')::numeric;
begin
  if t = 'consistency' and (tg is null or tg <= 0 or tg <> trunc(tg)) then
    raise exception 'a consistency challenge needs a target in whole days' using errcode = 'P0001';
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
