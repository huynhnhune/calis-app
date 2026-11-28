-- Capability: community / Photo storage (knowledge/decisions/photo-storage.md).
-- A photo record must point into the owner's own Storage folder: <group id>/<owner id>/<file>.
create or replace function public.add_photo(p_kind public.photo_kind, p_path text, p_caption text, p_session uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare g uuid := my_group(); id uuid; prefix text := g::text || '/' || auth.uid()::text || '/';
begin
  if g is null then raise exception 'join a group first' using errcode = '42501'; end if;
  if p_path is null or left(p_path, length(prefix)) <> prefix or length(p_path) <= length(prefix) or p_path like '%..%' then
    raise exception 'the photo must be in your own folder' using errcode = '42501';
  end if;
  if p_kind = 'session' then
    perform session_in_my_group(p_session);
    if not exists (select 1 from checkins where session_id = p_session and user_id = auth.uid()) then
      raise exception 'check in to the session before adding photos' using errcode = 'P0001';
    end if;
  end if;
  if p_kind = 'cover' and not is_leader(g) then raise exception 'only the leader can do this' using errcode = '42501'; end if;
  insert into photos (group_id, owner, kind, path, caption, session_id)
  values (g, auth.uid(), p_kind, p_path, nullif(trim(p_caption), ''), case when p_kind = 'session' then p_session end)
  returning photos.id into id;
  return id;
end $$;
