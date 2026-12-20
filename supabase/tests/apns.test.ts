// spec: notifications (Delivery to the iOS app) — change ios-app-testflight
import { describe, expect, it } from 'vitest';
import { apnsJwt, apnsRequest, sendApns, tokenIssuedAt, type ApnsMessage, type ApnsOptions } from '../functions/send-push/apns';
import { messageFor } from '../functions/send-push/deliver';

const toB64u = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const text = (bytes: Uint8Array) => new TextDecoder().decode(bytes);

async function makeP8() {
  const { publicKey, privateKey } = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const der = new Uint8Array(await crypto.subtle.exportKey('pkcs8', privateKey));
  const lines = btoa(String.fromCharCode(...der)).match(/.{1,64}/g)!.join('\n');
  return { publicKey, p8: `-----BEGIN PRIVATE KEY-----\n${lines}\n-----END PRIVATE KEY-----\n` };
}

const NOW = 1800000000 + 100;
const o: ApnsOptions = { jwt: 'provider-token', bundleId: 'vn.calislvt.app', nowSec: NOW };
const token = 'a'.repeat(64);

describe('apns', () => {
  it('Same text on iOS as on the web', async () => {
    const message: ApnsMessage = messageFor({ kind: 'session_cancelled', payload: { reason: 'Trời mưa' } });
    const req = apnsRequest(token, 'production', message, o);
    expect(new URL(req.url).host).toBe('api.push.apple.com');
    expect(req.url).toBe(`https://api.push.apple.com/3/device/${token}`);
    expect(req.init.method).toBe('POST');
    expect(req.init.headers['apns-topic']).toBe(o.bundleId);
    expect(req.init.headers['apns-push-type']).toBe('alert');
    expect(req.init.headers['apns-priority']).toBe('10');
    expect(req.init.headers['apns-expiration']).toBe(String(NOW + 6 * 3600));
    expect(req.init.headers.authorization.startsWith('bearer ')).toBe(true);
    const body = JSON.parse(req.init.body);
    expect(body.aps.alert.title).toBe('Buổi tập chung bị hủy');
    expect(body.aps.alert.body).toContain('Trời mưa');
    expect(body.aps.alert.body).toBe(message.body);
    expect(body.aps.sound).toBe('default');
    expect(body.url).toBe('/#schedule');
    expect(new URL(apnsRequest(token, 'sandbox', message, o).url).host).toBe('api.sandbox.push.apple.com');

    const { publicKey, p8 } = await makeP8();
    const jwt = await apnsJwt(p8, 'KEYID', 'TEAMID', NOW);
    const [h, c, s] = jwt.split('.');
    expect(JSON.parse(text(fromB64u(h!)))).toEqual({ alg: 'ES256', kid: 'KEYID' });
    const claims = JSON.parse(text(fromB64u(c!)));
    expect(claims.iss).toBe('TEAMID');
    expect(claims.iat).toBe(tokenIssuedAt(NOW));
    expect(tokenIssuedAt(NOW)).toBe(1800000000);
    const valid = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, publicKey, fromB64u(s!), new TextEncoder().encode(`${h}.${c}`));
    expect(valid).toBe(true);
    const later = JSON.parse(text(fromB64u((await apnsJwt(p8, 'KEYID', 'TEAMID', NOW + 100)).split('.')[1]!)));
    expect(later.iat).toBe(claims.iat);

    const fakeFetch = (async () => new Response(JSON.stringify({ reason: 'Unregistered' }), { status: 410 })) as typeof fetch;
    await expect(sendApns(fakeFetch, token, 'production', message, o)).rejects.toMatchObject({ statusCode: 410, reason: 'Unregistered' });
  });
});
