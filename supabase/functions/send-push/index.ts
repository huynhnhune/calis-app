// Supabase Edge Function (Deno): delivers queued notifications as Web Push messages.
// Scheduled every minute by pg_cron (migrations/*_supabase_only_push_cron.sql). Rows are claimed first,
// so each notification is sent at most once (knowledge/decisions/web-push.md).
// Env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT.
import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3';
import { deliver, type Queued, type Subscription } from './deliver.ts';
import { apnsJwt, sendApns, tokenIssuedAt } from './apns.ts';

Deno.serve(async () => {
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  webpush.setVapidDetails(Deno.env.get('VAPID_SUBJECT')!, Deno.env.get('VAPID_PUBLIC_KEY')!, Deno.env.get('VAPID_PRIVATE_KEY')!);
  const apnsKey = Deno.env.get('APNS_KEY_P8');
  const apnsKeyId = Deno.env.get('APNS_KEY_ID');
  const apnsTeamId = Deno.env.get('APNS_TEAM_ID');
  const apnsBundleId = Deno.env.get('APNS_BUNDLE_ID');
  const { data: rows, error } = await db.rpc('claim_notifications', { p_limit: 200 });
  if (error) return new Response(error.message, { status: 500 });

  let cachedToken: Promise<string> | undefined;
  const providerToken = (): Promise<string> => {
    cachedToken ??= (async () => {
      const nowSec = Math.floor(Date.now() / 1000);
      const issuedAt = tokenIssuedAt(nowSec);
      const { data } = await db.from('apns_provider_token').select('issued_at, jwt').eq('id', 1).maybeSingle();
      if (data && data.issued_at === issuedAt) return data.jwt as string;
      const jwt = await apnsJwt(apnsKey!, apnsKeyId!, apnsTeamId!, nowSec);
      await db.from('apns_provider_token').upsert({ id: 1, issued_at: issuedAt, jwt });
      return jwt;
    })();
    return cachedToken;
  };

  const result = await deliver((rows ?? []) as Queued[], {
    subscriptionsOf: async (userId) =>
      ((await db.from('push_subscriptions').select('id, endpoint, p256dh, auth, kind, apns_environment').eq('user_id', userId)).data ?? []) as Subscription[],
    send: async (s, message) => {
      if (s.kind === 'apns') {
        if (!apnsKey || !apnsKeyId || !apnsTeamId || !apnsBundleId) throw new Error('APNs is not configured');
        await sendApns(fetch, s.endpoint, s.apns_environment!, JSON.parse(message), {
          jwt: await providerToken(),
          bundleId: apnsBundleId,
          nowSec: Math.floor(Date.now() / 1000),
        });
        return;
      }
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh!, auth: s.auth! } }, message, { TTL: 6 * 3600 });
    },
    remove: async (s) => { await db.from('push_subscriptions').delete().eq('id', s.id); },
  });
  return Response.json(result);
});
