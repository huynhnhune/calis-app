-- Capability: park-sessions (Attendance answers), training-calendar (Daily confirmation)
-- A member who checked in to a session was there: they can no longer answer "not going"
-- or move the day away from park. Repairs answers that were changed after a check-in.

update public.rsvps r set going = true
  from public.checkins c
 where c.session_id = r.session_id and c.user_id = r.user_id and not r.going;

create or replace function public.confirm_day(p_day date, p_mode public.day_mode) returns void
language plpgsql security definer set search_path = public as $$
declare g uuid := my_group(); s sessions;
begin
  if g is null then raise exception 'join a group first' using errcode = '42501'; end if;
  if p_day < app_today() then raise exception 'past days cannot be changed' using errcode = 'P0001'; end if;
  if exists (select 1 from day_entries where user_id = auth.uid() and day = p_day and completed_at is not null) then
    raise exception 'this day is already completed' using errcode = 'P0001';
  end if;

  select * into s from sessions where group_id = g and day = p_day and cancelled_reason is null
   order by start_time limit 1;
  if found and p_mode is distinct from 'park'
     and exists (select 1 from checkins where session_id = s.id and user_id = auth.uid()) then
    raise exception 'already checked in to this session' using errcode = 'P0001';
  end if;

  insert into day_entries (user_id, group_id, day, mode) values (auth.uid(), g, p_day, p_mode)
  on conflict (user_id, day) do update set mode = excluded.mode;

  if s.id is not null then
    if p_mode = 'park' then
      insert into rsvps (session_id, user_id, going) values (s.id, auth.uid(), true)
      on conflict (session_id, user_id) do update set going = true;
    elsif p_mode is null then
      delete from rsvps where session_id = s.id and user_id = auth.uid();
    else
      update rsvps set going = false where session_id = s.id and user_id = auth.uid();
    end if;
  end if;
end $$;

create or replace function public.answer_session(p_session uuid, p_going boolean) returns void
language plpgsql security definer set search_path = public as $$
declare s sessions := session_in_my_group(p_session);
begin
  if s.cancelled_reason is not null then raise exception 'this session is cancelled' using errcode = 'P0001'; end if;
  if s.day < app_today() then raise exception 'this session is over' using errcode = 'P0001'; end if;
  if not p_going and exists (select 1 from checkins where session_id = s.id and user_id = auth.uid()) then
    raise exception 'already checked in to this session' using errcode = 'P0001';
  end if;
  insert into rsvps (session_id, user_id, going) values (s.id, auth.uid(), p_going)
  on conflict (session_id, user_id) do update set going = excluded.going;
  if p_going then
    insert into day_entries (user_id, group_id, day, mode) values (auth.uid(), s.group_id, s.day, 'park')
    on conflict (user_id, day) do update set mode = 'park' where day_entries.completed_at is null;
  else
    update day_entries set mode = null where user_id = auth.uid() and day = s.day and mode = 'park' and completed_at is null;
  end if;
end $$;
