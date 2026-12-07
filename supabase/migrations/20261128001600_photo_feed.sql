create function public.feed_on_group_photo()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform post_event(new.group_id, new.owner, 'photo', jsonb_build_object('photo_id', new.id));
  return new;
end $$;

create trigger group_photo_feed after insert on public.photos
for each row when (new.kind in ('album', 'session'))
execute function public.feed_on_group_photo();
