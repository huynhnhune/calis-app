create function public.member_schedule_overview()
returns table (
  user_id uuid, name text, level public.member_level, days smallint[],
  own_plan boolean, self_managed boolean, pending_from date
)
language plpgsql stable security definer set search_path = public as $$
declare g uuid := require_leader(); today date := app_today();
begin
  return query
    select m.user_id, p.display_name, m.level,
           case when not active.to_default then active.weekdays else lp.weekdays end,
           coalesce(not active.to_default, false),
           coalesce(not active.to_default and active.set_by = m.user_id and m.role <> 'leader', false),
           pending.effective_from
      from memberships m
      join profiles p on p.id = m.user_id
      join level_plans lp on lp.group_id = m.group_id and lp.level = m.level
      left join lateral (
        select mp.weekdays, mp.to_default, mp.set_by
          from member_plans mp
         where mp.user_id = m.user_id and mp.effective_from <= today
         order by mp.effective_from desc limit 1
      ) active on true
      left join lateral (
        select min(mp.effective_from) as effective_from
          from member_plans mp
         where mp.user_id = m.user_id and mp.effective_from > today
      ) pending on true
     where m.group_id = g
     order by (m.role = 'leader') desc, m.joined_at, p.display_name;
end $$;
