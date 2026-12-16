-- Capability: membership (openspec/specs/membership/spec.md). Change google-sign-in: the leader's Google account.

create or replace function public.hand_over_leader(p_group uuid, p_new_leader uuid, p_display_name text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from groups where id = p_group) then
    raise exception 'no such group' using errcode = 'P0001';
  end if;
  if not exists (select 1 from auth.users where id = p_new_leader) then
    raise exception 'no such account' using errcode = 'P0001';
  end if;
  if exists (select 1 from memberships where user_id = p_new_leader and group_id <> p_group) then
    raise exception 'already a member of another group' using errcode = 'P0001';
  end if;
  insert into profiles (id, display_name) values (p_new_leader, p_display_name)
    on conflict (id) do update set display_name = excluded.display_name;
  update memberships set role = 'member'
    where group_id = p_group and role = 'leader' and user_id <> p_new_leader;
  insert into memberships (group_id, user_id, role, level) values (p_group, p_new_leader, 'leader', 'adv')
    on conflict (group_id, user_id) do update set role = 'leader';
end $$;
revoke execute on function public.hand_over_leader(uuid, uuid, text) from public, anon, authenticated;
