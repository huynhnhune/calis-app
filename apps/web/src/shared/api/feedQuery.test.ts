// spec: community (Automatic feed events) — change fix-app-feedback
import { beforeAll, describe, expect, it, vi } from 'vitest';

const fetchMock = vi.fn(async (_url: string | URL | Request) => new Response('[]', { status: 200, headers: { 'content-type': 'application/json' } }));

let supabaseApi: typeof import('./supabaseApi')['supabaseApi'];

beforeAll(async () => {
  vi.stubEnv('VITE_SUPABASE_URL', 'https://x.supabase.co');
  vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'k');
  vi.stubGlobal('fetch', fetchMock);
  ({ supabaseApi } = await import('./supabaseApi'));
});

describe('Supabase feed query', () => {
  it('Check-ins do not use up the feed', async () => {
    await supabaseApi.feed();
    const request = fetchMock.mock.calls.map(([url]) => new URL(String(url))).find((url) => url.pathname === '/rest/v1/feed_events');
    // The database leaves check-ins out before it applies the limit, so 50 other events still come back.
    expect(request?.searchParams.get('kind')).toBe('neq.checkin');
    expect(request?.searchParams.get('limit')).toBe('50');
  });
});
