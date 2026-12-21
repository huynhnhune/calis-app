export type ApnsEnvironment = 'sandbox' | 'production';
export const APNS_HOST: Record<ApnsEnvironment, string> = {
  sandbox: 'https://api.sandbox.push.apple.com',
  production: 'https://api.push.apple.com',
};

export function tokenIssuedAt(nowSec: number): number {
  return Math.floor(nowSec / 1800) * 1800;
}

const b64url = (bytes: Uint8Array): string =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const jsonB64url = (value: unknown): string => b64url(new TextEncoder().encode(JSON.stringify(value)));

export async function apnsJwt(p8: string, keyId: string, teamId: string, nowSec: number): Promise<string> {
  const pem = p8.replace(/-----(BEGIN|END) PRIVATE KEY-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const signingInput = `${jsonB64url({ alg: 'ES256', kid: keyId })}.${jsonB64url({ iss: teamId, iat: tokenIssuedAt(nowSec) })}`;
  const signature = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(signingInput)));
  return `${signingInput}.${b64url(signature)}`;
}

export interface ApnsMessage { title: string; body: string; url: string }
export interface ApnsOptions { jwt: string; bundleId: string; nowSec: number }

export function apnsRequest(token: string, env: ApnsEnvironment, m: ApnsMessage, o: ApnsOptions):
  { url: string; init: { method: 'POST'; headers: Record<string, string>; body: string } } {
  return {
    url: `${APNS_HOST[env]}/3/device/${token}`,
    init: {
      method: 'POST',
      headers: {
        authorization: `bearer ${o.jwt}`,
        'apns-topic': o.bundleId,
        'apns-push-type': 'alert',
        'apns-priority': '10',
        'apns-expiration': String(o.nowSec + 6 * 3600),
      },
      body: JSON.stringify({ aps: { alert: { title: m.title, body: m.body }, sound: 'default' }, url: m.url }),
    },
  };
}

export async function sendApns(fetchFn: typeof fetch, token: string, env: ApnsEnvironment, m: ApnsMessage, o: ApnsOptions): Promise<void> {
  const { url, init } = apnsRequest(token, env, m, o);
  const res = await fetchFn(url, init);
  if (res.status === 200) return;
  const reason: string = ((await res.json().catch(() => ({}))) as { reason?: string }).reason ?? String(res.status);
  throw Object.assign(new Error(reason), { statusCode: res.status, reason });
}
