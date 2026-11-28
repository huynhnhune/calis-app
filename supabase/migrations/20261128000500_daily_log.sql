-- Capability: daily-log (openspec/specs/daily-log/spec.md)
-- Ticking, skipping with a reason, completing a day and immutable history.
-- day_entries.progress is an array aligned with the day's assignment items:
--   [{ "done": true, "skip": null }, { "done": false, "skip": "Đau gối" }, ...]

-- Today's workout for the caller, or an error when there is none.
create or replace function public.todays_items() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare a record;
begin
  select * into a from my_assignment(app_today());
  if a.id is null then raise exception 'there is no workout for today' using errcode = 'P0001'; end if;
  return a.items;
end $$;

-- Writes one progress element for today, padding the array to the number of items.
create or replace function public.set_progress(p_index int, p_value jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare
  items jsonb := todays_items();
  n int := jsonb_array_length(items);
  e day_entries;
  arr jsonb;
begin
  if p_index < 0 or p_index >= n then raise exception 'no such exercise' using errcode = 'P0001'; end if;
  insert into day_entries (user_id, group_id, day) values (auth.uid(), my_group(), app_today()) on conflict do nothing;
  select * into e from day_entries where user_id = auth.uid() and day = app_today() for update;
  if e.completed_at is not null then raise exception 'this day is already completed' using errcode = 'P0001'; end if;
  select jsonb_agg(case when i = p_index then p_value else coalesce(e.progress -> i, '{"done": false, "skip": null}'::jsonb) end order by i)
    into arr from generate_series(0, n - 1) i;
  update day_entries set progress = arr where user_id = auth.uid() and day = app_today();
end $$;

create or replace function public.tick_item(p_index int, p_done boolean) returns void
language sql security definer set search_path = public as $$
  select set_progress(p_index, jsonb_build_object('done', p_done, 'skip', null))
$$;

create or replace function public.skip_item(p_index int, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_reason is null or length(trim(p_reason)) = 0 then
    raise exception 'a reason is required to skip an exercise' using errcode = 'P0001';
  end if;
  perform set_progress(p_index, jsonb_build_object('done', false, 'skip', trim(p_reason)));
end $$;

-- Completes today when every item is ticked or skipped with a reason, and snapshots it.
create or replace function public.complete_day() returns void
language plpgsql security definer set search_path = public as $$
declare items jsonb := todays_items(); n int := jsonb_array_length(items); e day_entries;
begin
  select * into e from day_entries where user_id = auth.uid() and day = app_today() for update;
  if not found or exists (
       select 1 from generate_series(0, n - 1) i
        where coalesce((e.progress -> i ->> 'done')::boolean, false) = false
          and coalesce(length(trim(e.progress -> i ->> 'skip')), 0) = 0) then
    raise exception 'every exercise must be ticked or skipped with a reason' using errcode = 'P0001';
  end if;
  if e.completed_at is not null then raise exception 'this day is already completed' using errcode = 'P0001'; end if;
  update day_entries
     set completed_at = now(),
         snapshot = jsonb_build_object('items', items, 'progress', e.progress)
   where user_id = auth.uid() and day = app_today();
end $$;

-- A member's completed log for a day (null when not completed). Readable within the group.
create or replace function public.day_log(p_user uuid, p_day date) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform assert_same_group(p_user);
  return (select snapshot from day_entries where user_id = p_user and day = p_day and completed_at is not null);
end $$;

-- Every skipped exercise with its reason on a day (leader only).
create or replace function public.day_skips(p_day date)
returns table (user_id uuid, display_name text, exercise_name text, reason text)
language plpgsql stable security definer set search_path = public as $$
declare g uuid := require_leader();
begin
  return query
    select e.user_id, p.display_name,
           coalesce(e.snapshot -> 'items', (select a.items from assignment_for(e.user_id, e.day) a)) -> (i.ord - 1)::int ->> 'name',
           i.elem ->> 'skip'
      from day_entries e
      join profiles p on p.id = e.user_id
      cross join lateral jsonb_array_elements(e.progress) with ordinality as i(elem, ord)
     where e.group_id = g and e.day = p_day and coalesce(length(i.elem ->> 'skip'), 0) > 0
     order by p.display_name, i.ord;
end $$;
