-- Supabase-only: run the send-push Edge Function every minute (knowledge/decisions/web-push.md). Not applied in PGlite tests.
-- Needs two Vault secrets created once per project (README "Push notifications"):
--   select vault.create_secret('https://<project-ref>.supabase.co', 'project_url');
--   select vault.create_secret('<service role key>', 'service_role_key');
create extension if not exists pg_net;

select cron.schedule('send-push', '* * * * *', $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/send-push',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'service_role_key')),
    body := '{}'::jsonb)
  where exists (select 1 from public.notification_queue where sent_at is null)
$$);
