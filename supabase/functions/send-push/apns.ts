export type ApnsEnvironment = 'sandbox' | 'production';
export const APNS_HOST: Record<ApnsEnvironment, string> = { sandbox: '', production: '' };
export function tokenIssuedAt(nowSec: number): number { return 0; }
export async function apnsJwt(p8: string, keyId: string, teamId: string, nowSec: number): Promise<string> { return ''; }
export interface ApnsMessage { title: string; body: string; url: string }
export interface ApnsOptions { jwt: string; bundleId: string; nowSec: number }
export function apnsRequest(token: string, env: ApnsEnvironment, m: ApnsMessage, o: ApnsOptions):
  { url: string; init: { method: 'POST'; headers: Record<string, string>; body: string } } {
  return { url: '', init: { method: 'POST', headers: {}, body: '' } };
}
export async function sendApns(fetchFn: typeof fetch, token: string, env: ApnsEnvironment, m: ApnsMessage, o: ApnsOptions): Promise<void> {}
