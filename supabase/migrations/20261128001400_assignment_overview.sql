create function public.assignment_overview(p_from date, p_to date)
returns table (day date, id uuid, target_level public.member_level, target_user uuid, note text, items jsonb)
language plpgsql stable security definer set search_path = public as $$
declare g uuid := require_leader();
begin
  return query
    select a.day, a.id, a.target_level, a.target_user, a.note, assignment_items_json(a.id)
      from assignments a
     where a.group_id = g and a.day between p_from and p_to
     order by a.day desc, a.target_level, a.target_user;
end $$;
