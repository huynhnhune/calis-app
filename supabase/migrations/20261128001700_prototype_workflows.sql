alter table public.profiles add column streak_goal integer check (streak_goal in (14, 30, 50, 100, 200, 365));
alter table public.challenge_members add column left_at timestamptz;

create function public.incoming_pokes(p_day date)
returns table ("fromUserId" uuid, name text, day date)
language sql stable security invoker set search_path = public as $$
  select p.from_user, pr.display_name, p.day
    from pokes p join profiles pr on pr.id = p.from_user
   where p.day = p_day and p.to_user = auth.uid()
$$;

create function public.my_training_history(p_from date, p_to date)
returns table (day date, mode public.day_mode, "completedAt" timestamptz)
language sql stable security invoker set search_path = public as $$
  select e.day, e.mode, e.completed_at from day_entries e
   where e.user_id = auth.uid() and e.day between p_from and p_to order by e.day
$$;

create function public.undo_skip(p_index int) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform 1 from day_entries e
    where e.user_id = auth.uid() and e.day = app_today() and e.completed_at is null
      and length(trim(e.progress -> p_index ->> 'skip')) > 0
    for update;
  if not found then raise exception 'no editable skipped item' using errcode = 'P0001'; end if;
  perform set_progress(p_index, '{"done":false,"skip":null}');
end $$;

create function public.complete_extra_day() returns void
language plpgsql security definer set search_path = public as $$
declare t date := app_today(); u uuid := auth.uid(); g uuid := my_group();
begin
  if g is null or is_training_day(u, t) or exists (select 1 from my_assignment(t)) then
    raise exception 'extra training requires a rest day without a workout' using errcode = 'P0001';
  end if;
  insert into day_entries(user_id, group_id, day, mode, completed_at, snapshot)
    values (u, g, t, 'self', now(), '{"items":[],"progress":[]}')
  on conflict (user_id, day) do update
     set mode = 'self', completed_at = excluded.completed_at, progress = '[]', snapshot = excluded.snapshot
   where day_entries.completed_at is null;
  if found then
    update rsvps set going = false where user_id = u and session_id = (
      select id from sessions where group_id = g and day = t and cancelled_reason is null
      order by start_time limit 1
    );
  end if;
end $$;

create function public.session_results(p_session uuid)
returns table ("userId" uuid, name text, "completedAt" timestamptz, snapshot jsonb)
language plpgsql stable security definer set search_path = public as $$
declare s sessions := session_in_my_group(p_session);
begin
  return query select c.user_id, p.display_name, d.completed_at,
      case when d.completed_at is not null then d.snapshot end
    from checkins c join profiles p on p.id = c.user_id
    left join day_entries d on d.user_id = c.user_id and d.day = s.day and d.group_id = s.group_id
    where c.session_id = s.id order by p.display_name;
end $$;

create function public.leave_challenge(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare c challenges := challenge_in_my_group(p_id);
begin
  if c.type = 'commit' or c.end_day < app_today() then
    raise exception 'cannot leave this challenge' using errcode = 'P0001';
  end if;
  update challenge_members set left_at = now()
    where challenge_id = c.id and user_id = auth.uid() and left_at is null;
end $$;

create function public.challenge_participant_photos(p_id uuid)
returns table ("userId" uuid, name text, before text, after text)
language sql stable security invoker set search_path = public as $$
  select cm.user_id, pr.display_name, b.path, a.path
    from challenges c join challenge_members cm on cm.challenge_id = c.id
    join profiles pr on pr.id = cm.user_id
    left join photos b on b.id = cm.before_photo
    left join photos a on a.id = cm.after_photo
   where c.id = p_id and c.type = 'commit' and cm.left_at is null
     and (cm.user_id = auth.uid() or is_leader(c.group_id))
$$;

create function public.active_invite() returns jsonb
language sql stable security invoker set search_path = public as $$
  select jsonb_build_object('code', i.code, 'expiresAt', i.expires_at)
    from invites i where i.group_id = my_group() and not i.revoked and i.expires_at > now()
    order by i.created_at desc limit 1
$$;

create function public.group_photo_delete_target(p_id uuid) returns text
language plpgsql stable security definer set search_path = public as $$
declare target text;
begin
  select path into target from photos where id = p_id and group_id = my_group()
     and ((kind in ('album', 'session') and owner = auth.uid()) or (kind = 'cover' and is_leader(group_id)));
  if not found then raise exception 'photo not found or not allowed' using errcode = '42501'; end if;
  return target;
end $$;

create function public.delete_group_photo(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform 1 from photos where id = p_id for update;
  if not found then return; end if;
  perform group_photo_delete_target(p_id);
  delete from feed_events where group_id = my_group() and kind = 'photo' and payload ->> 'photo_id' = p_id::text;
  delete from photos where id = p_id;
end $$;

create or replace function public.join_challenge(p_id uuid, p_before_photo uuid) returns void
language plpgsql security definer set search_path = public as $$
declare c challenges := challenge_in_my_group(p_id);
begin
  if c.end_day < app_today() then raise exception 'this challenge has ended' using errcode = 'P0001'; end if;
  if c.type = 'commit' and not exists (
       select 1 from photos where id = p_before_photo and owner = auth.uid() and kind = 'challenge_before') then
    raise exception 'a before photo is required to join' using errcode = 'P0001';
  end if;
  insert into challenge_members (challenge_id, user_id, before_photo) values (c.id, auth.uid(), p_before_photo)
  on conflict (challenge_id, user_id) do update set left_at = null where challenge_members.left_at is not null;
end $$;

create or replace function public.challenge_ranking(p_id uuid)
returns table (user_id uuid, value numeric, pct numeric, rank int)
language sql stable security definer set search_path = public as $$
  with c as (select * from challenge_in_my_group(p_id)),
  v as (
    select m.user_id,
           case c.type
             when 'total' then coalesce((select sum(e.value) from challenge_entries e where e.challenge_id = c.id and e.user_id = m.user_id), 0)
             when 'progress' then (select e.value from challenge_entries e where e.challenge_id = c.id and e.user_id = m.user_id order by e.day desc limit 1)
             else (select count(*) from challenge_entries e where e.challenge_id = c.id and e.user_id = m.user_id)::numeric
           end as value,
           case c.type
             when 'total' then coalesce((select sum(e.value) from challenge_entries e where e.challenge_id = c.id and e.user_id = m.user_id), 0) / nullif(c.target, 0)
             when 'progress' then ((select e.value from challenge_entries e where e.challenge_id = c.id and e.user_id = m.user_id order by e.day desc limit 1) - m.baseline) / nullif(m.baseline, 0)
             else (select count(*) from challenge_entries e where e.challenge_id = c.id and e.user_id = m.user_id)::numeric
                  / greatest(1, least(app_today(), c.end_day) - c.start_day + 1)
           end as pct,
           c.type
      from c join challenge_members m on m.challenge_id = c.id and m.left_at is null)
  select user_id, value, pct,
         (rank() over (order by case when type in ('progress', 'commit') then pct else value end desc nulls last))::int
    from v
$$;

create or replace function public.log_challenge(p_id uuid, p_value numeric) returns void
language plpgsql security definer set search_path = public as $$
declare c challenges := challenge_in_my_group(p_id); t date := app_today(); before int; after int;
begin
  perform 1 from challenge_members where challenge_id = c.id and user_id = auth.uid() and left_at is null for update;
  if not found then
    raise exception 'join the challenge first' using errcode = 'P0001';
  end if;
  if t not between c.start_day and c.end_day then raise exception 'this challenge is not running' using errcode = 'P0001'; end if;
  select rank into before from challenge_ranking(c.id) where user_id = auth.uid();
  case c.type
    when 'total' then
      insert into challenge_entries (challenge_id, user_id, day, value) values (c.id, auth.uid(), t, p_value)
      on conflict (challenge_id, user_id, day) do update set value = challenge_entries.value + excluded.value;
    when 'progress' then
      update challenge_members set baseline = p_value where challenge_id = c.id and user_id = auth.uid() and baseline is null;
      insert into challenge_entries (challenge_id, user_id, day, value) values (c.id, auth.uid(), t, p_value)
      on conflict (challenge_id, user_id, day) do update set value = excluded.value;
    else
      insert into challenge_entries (challenge_id, user_id, day, value) values (c.id, auth.uid(), t, 1) on conflict do nothing;
  end case;
  select rank into after from challenge_ranking(c.id) where user_id = auth.uid();
  if before is not null and after < before then
    perform post_event(c.group_id, auth.uid(), 'challenge_rank', jsonb_build_object('challenge_id', c.id, 'rank', after));
  end if;
end $$;
