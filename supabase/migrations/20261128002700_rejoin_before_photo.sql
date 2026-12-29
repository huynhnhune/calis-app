-- Capability: challenges (openspec/specs/challenges/spec.md). Change edit-challenge: a member who joins again keeps the before photo they send.

create or replace function public.join_challenge(p_id uuid, p_before_photo uuid) returns void
language plpgsql security definer set search_path = public as $$
declare c challenges := lock_challenge(p_id, false);
begin
  perform refuse_cancelled(c);
  if c.end_day < app_today() then raise exception 'this challenge has ended' using errcode = 'P0001'; end if;
  if c.type = 'commit' and not exists (
       select 1 from photos where id = p_before_photo and owner = auth.uid() and kind = 'challenge_before') then
    raise exception 'a before photo is required to join' using errcode = 'P0001';
  end if;
  insert into challenge_members (challenge_id, user_id, before_photo) values (c.id, auth.uid(), p_before_photo)
  on conflict (challenge_id, user_id) do update set
    left_at = null,
    before_photo = case when c.type = 'commit' then excluded.before_photo else challenge_members.before_photo end
  where challenge_members.left_at is not null;
end $$;
