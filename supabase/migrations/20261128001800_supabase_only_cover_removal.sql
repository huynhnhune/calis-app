create policy "group media: leader deletes group cover" on storage.objects for delete to authenticated
  using (bucket_id = 'group-media' and exists (
    select 1 from public.photos p where p.path = storage.objects.name
      and p.kind = 'cover' and p.group_id = public.my_group() and public.is_leader(p.group_id)
  ));
