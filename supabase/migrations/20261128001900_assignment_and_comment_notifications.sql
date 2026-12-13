-- Capability: notifications (openspec/specs/notifications/spec.md — Event notifications)
-- A personal workout sends one notification per assigning action, naming the leader and the days, and says when it
-- was a change; editing re-creates the row, so the per-row trigger notified again on every save. Comments on a
-- member's feed post notify its author; reactions stay silent.

drop trigger if exists notify_on_personal_assignment on public.assignments;
drop function if exists public.notify_on_personal_assignment();

create or replace function public.assign_workout(p_level public.member_level, p_user uuid, p_days date[], p_items jsonb, p_note text)
returns int language plpgsql security definer set search_path = public as $$
declare g uuid := require_leader(); d date; n int := 0; aid uuid; done date[] := '{}'; replaced int := 0;
begin
  if (p_level is null) = (p_user is null) then raise exception 'choose a level or one member' using errcode = 'P0001'; end if;
  if p_user is not null and group_of(p_user) is distinct from g then raise exception 'not a member of your group' using errcode = 'P0001'; end if;
  perform normalise_items(g, p_items); -- validate once
  foreach d in array p_days loop
    if d < app_today() then raise exception 'cannot assign a day in the past' using errcode = 'P0001'; end if;
    continue when not exists (
      select 1 from memberships m
       where m.group_id = g and (m.user_id = p_user or (p_user is null and m.level = p_level))
         and not is_resting(m.user_id, d));
    delete from assignments where group_id = g and day = d
       and target_level is not distinct from p_level and target_user is not distinct from p_user;
    if found then replaced := replaced + 1; end if;
    insert into assignments (group_id, day, target_level, target_user, note, created_by)
    values (g, d, p_level, p_user, nullif(trim(p_note), ''), auth.uid()) returning id into aid;
    insert into assignment_items (assignment_id, position, section, exercise_id, combo_id, sets, reps)
    select aid, x.n_pos, x.n_section, x.n_exercise, x.n_combo, x.n_sets, x.n_reps from normalise_items(g, p_items) x;
    n := n + 1;
    done := done || d;
  end loop;
  if n = 0 then raise exception 'nobody trains on the selected days' using errcode = 'P0001'; end if;
  if p_user is not null then
    perform enqueue(p_user, 'assigned', jsonb_build_object(
      'from', (select display_name from profiles where id = auth.uid()),
      'days', (select jsonb_agg(x order by x) from unnest(done) x),
      'edited', replaced = n));
  end if;
  return n;
end $$;

create or replace function public.notify_on_comment() returns trigger
language plpgsql security definer set search_path = public as $$
declare author uuid;
begin
  select actor into author from feed_events where id = new.event_id;
  if author is not null and author <> new.user_id then
    perform enqueue(author, 'comment', jsonb_build_object(
      'event_id', new.event_id,
      'from', (select display_name from profiles where id = new.user_id),
      'body', left(new.body, 120)));
  end if;
  return new;
end $$;
create trigger notify_on_comment after insert on public.comments for each row execute function public.notify_on_comment();
