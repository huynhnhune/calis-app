-- Capability: membership (openspec/specs/membership/spec.md). Change vice-lead: vice leads pass every
-- leader check except appointing (is_group_leader), changing the leader's level or days, and the owner-only handover.

-- Strictly the leader: appointing and returning vice leads, and changing the leader's own level or days.
create or replace function public.is_group_leader(p_group uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from memberships where group_id = p_group and user_id = auth.uid() and role = 'leader')
$$;

-- The leader or a vice lead. Every leader function, policy and storage policy calls this, so all follow.
create or replace function public.is_leader(p_group uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from memberships where group_id = p_group and user_id = auth.uid() and role in ('leader', 'vice_lead'))
$$;

-- A vice lead may not change the leader's level or days; the leader may change his own.
create or replace function public.guard_leader_target(p_group uuid, p_user uuid) returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if exists (select 1 from memberships where group_id = p_group and user_id = p_user and role = 'leader')
     and not is_group_leader(p_group) then
    raise exception 'the vice lead cannot change the leader''s level or days' using errcode = '42501';
  end if;
end $$;
revoke execute on function public.guard_leader_target(uuid, uuid) from public, anon, authenticated;

-- The leader makes a member a vice lead (p_on) or returns a vice lead to member. Level and plans are untouched.
create or replace function public.set_vice_lead(p_user uuid, p_on boolean) returns void
language plpgsql security definer set search_path = public as $$
declare g uuid := my_group(); r member_role;
begin
  if g is null or not is_group_leader(g) then
    raise exception 'only the group leader can do this' using errcode = '42501';
  end if;
  select m.role into r from memberships m where m.group_id = g and m.user_id = p_user for update;
  if not found then raise exception 'not a member of your group' using errcode = 'P0001'; end if;
  if r = 'leader' then raise exception 'the leader cannot be the vice lead' using errcode = 'P0001'; end if;
  if p_on and r = 'vice_lead' then raise exception 'already the vice lead' using errcode = 'P0001'; end if;
  if not p_on and r <> 'vice_lead' then raise exception 'not the vice lead' using errcode = 'P0001'; end if;
  update memberships set role = case when p_on then 'vice_lead'::member_role else 'member'::member_role end
   where group_id = g and user_id = p_user;
end $$;
revoke execute on function public.set_vice_lead(uuid, boolean) from public, anon;
grant execute on function public.set_vice_lead(uuid, boolean) to authenticated;

-- As in 20261128000100, plus the guard.
create or replace function public.set_level(p_user uuid, p_level public.member_level) returns void
language plpgsql security definer set search_path = public as $$
declare g uuid := require_leader();
begin
  perform guard_leader_target(g, p_user);
  update memberships set level = p_level where group_id = g and user_id = p_user;
  if not found then raise exception 'not a member of your group' using errcode = 'P0001'; end if;
end $$;

-- As in 20261128000300, plus the guard. p_days = null returns the member to the level default.
create or replace function public.leader_set_training_days(p_user uuid, p_days smallint[]) returns void
language plpgsql security definer set search_path = public as $$
declare g uuid := require_leader();
begin
  if group_of(p_user) is distinct from g then raise exception 'not a member of your group' using errcode = 'P0001'; end if;
  perform guard_leader_target(g, p_user);
  if p_days is not null then perform check_weekdays(p_days); end if;
  insert into member_plans (group_id, user_id, weekdays, to_default, effective_from, set_by)
  values (g, p_user, p_days, p_days is null, app_today(), auth.uid())
  on conflict (user_id, effective_from) do update
    set weekdays = excluded.weekdays, to_default = excluded.to_default, set_by = excluded.set_by;
  delete from member_plans where user_id = p_user and effective_from > app_today();
end $$;

-- Same as 20261128001500, plus the role so Từng thành viên can mark vice leads. The return type changes, so drop first.
drop function public.member_schedule_overview();
create function public.member_schedule_overview()
returns table (
  user_id uuid, name text, level public.member_level, days smallint[],
  own_plan boolean, self_managed boolean, pending_from date, role public.member_role
)
language plpgsql stable security definer set search_path = public as $$
declare g uuid := require_leader(); today date := app_today();
begin
  return query
    select m.user_id, p.display_name, m.level,
           case when not active.to_default then active.weekdays else lp.weekdays end,
           coalesce(not active.to_default, false),
           coalesce(not active.to_default and active.set_by = m.user_id and m.role <> 'leader', false),
           pending.effective_from,
           m.role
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
