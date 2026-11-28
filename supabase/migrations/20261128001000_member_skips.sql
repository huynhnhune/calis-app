-- Change add-leader-management-ui — profile: Leader member view / Recent skips.
-- A member's skipped exercises with reasons over the last p_days days (leader or the member).
create or replace function public.member_skips(p_user uuid, p_days int default 28)
returns table (day date, exercise_name text, reason text)
language plpgsql stable security definer set search_path = public as $$
begin
  perform assert_same_group(p_user);
  if p_user <> auth.uid() and not is_leader(my_group()) then
    raise exception 'only the leader can do this' using errcode = '42501';
  end if;
  return query
    select e.day,
           coalesce(e.snapshot -> 'items', (select a.items from assignment_for(e.user_id, e.day) a)) -> (i.ord - 1)::int ->> 'name',
           i.elem ->> 'skip'
      from day_entries e
      cross join lateral jsonb_array_elements(e.progress) with ordinality as i(elem, ord)
     where e.user_id = p_user and e.day between app_today() - p_days and app_today()
       and coalesce(length(i.elem ->> 'skip'), 0) > 0
     order by e.day desc, i.ord;
end $$;
