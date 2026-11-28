-- Supabase-only setup (Storage buckets and pg_cron). Not applied in PGlite tests.

-- Object paths: <group_id>/<user_id>/<file>.
insert into storage.buckets (id, name, public) values
  ('group-media', 'group-media', false),
  ('challenge-photos', 'challenge-photos', false)
on conflict (id) do nothing;

create policy "group media: members read" on storage.objects for select to authenticated
  using (bucket_id = 'group-media' and (storage.foldername(name))[1]::uuid = public.my_group());
create policy "group media: upload own" on storage.objects for insert to authenticated
  with check (bucket_id = 'group-media' and (storage.foldername(name))[1]::uuid = public.my_group()
              and (storage.foldername(name))[2]::uuid = auth.uid());
create policy "group media: delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'group-media' and (storage.foldername(name))[2]::uuid = auth.uid());

-- Commitment-challenge photos: the owner and the group leader only.
create policy "challenge photos: owner or leader read" on storage.objects for select to authenticated
  using (bucket_id = 'challenge-photos' and ((storage.foldername(name))[2]::uuid = auth.uid()
         or public.is_leader((storage.foldername(name))[1]::uuid)));
create policy "challenge photos: upload own" on storage.objects for insert to authenticated
  with check (bucket_id = 'challenge-photos' and (storage.foldername(name))[1]::uuid = public.my_group()
              and (storage.foldername(name))[2]::uuid = auth.uid());

-- Schedules (UTC): 00:05 and 21:00 in Asia/Ho_Chi_Minh.
create extension if not exists pg_cron;
select cron.schedule('fixed-sessions', '5 17 * * *', $$select public.ensure_fixed_sessions(id) from public.groups$$);
select cron.schedule('evening-reminders', '0 14 * * *', $$select public.evening_reminders()$$);
