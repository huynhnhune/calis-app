-- Capability: challenges (openspec/specs/challenges/spec.md). Change rep-entry-limit: one entry in a total or progress challenge takes at most 10000.

create or replace function public.log_challenge(p_id uuid, p_value numeric) returns void
language plpgsql security definer set search_path = public as $$
declare c challenges := lock_challenge(p_id, false); t date := app_today(); before int; after int;
begin
  perform refuse_cancelled(c);
  perform 1 from challenge_members where challenge_id = c.id and user_id = auth.uid() and left_at is null for update;
  if not found then
    raise exception 'join the challenge first' using errcode = 'P0001';
  end if;
  if t not between c.start_day and c.end_day then raise exception 'this challenge is not running' using errcode = 'P0001'; end if;
  if c.type in ('total', 'progress') and p_value > 10000 then
    raise exception 'one entry takes at most 10000' using errcode = 'P0001';
  end if;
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
