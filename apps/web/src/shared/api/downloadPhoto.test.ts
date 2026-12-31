// spec: community (Download a group photo, A failed download keeps the enlarged view usable) — change photo-download
import { beforeEach, describe, expect, it, vi } from 'vitest';

const fetchMock = vi.fn(async (_url: string | URL | Request, _init?: RequestInit) => new Response('', { status: 200 }));

let supabaseApi: typeof import('./supabaseApi')['supabaseApi'];

beforeEach(async () => {
  vi.stubEnv('VITE_SUPABASE_URL', 'https://x.supabase.co');
  vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'k');
  vi.stubGlobal('fetch', fetchMock);
  fetchMock.mockReset();
  ({ supabaseApi } = await import('./supabaseApi'));
});

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

describe('Supabase downloadPhoto', () => {
  it('a missing file rejects with photo not found (HTTP 400 with 404 code)', async () => {
    fetchMock.mockResolvedValueOnce(json(400, { statusCode: '404', error: 'not_found', message: 'Object not found' }));
    await expect(supabaseApi.downloadPhoto('album', 'group/a.jpg')).rejects.toThrow('photo not found');
  });

  it('a missing file rejects with photo not found (HTTP 404)', async () => {
    fetchMock.mockResolvedValueOnce(json(404, { statusCode: '404', error: 'not_found', message: 'Object not found' }));
    await expect(supabaseApi.downloadPhoto('album', 'group/a.jpg')).rejects.toThrow('photo not found');
  });

  it('an expired session is not photo not found', async () => {
    fetchMock.mockResolvedValueOnce(json(400, { statusCode: '403', error: 'Unauthorized', message: 'jwt expired' }));
    const err = await supabaseApi.downloadPhoto('album', 'group/a.jpg').catch((e: unknown) => e);
    expect(err).toBeInstanceOf(Error);
    expect((err as Error).message).not.toBe('photo not found');
  });

  it('a network failure is not photo not found', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    const err = await supabaseApi.downloadPhoto('album', 'group/a.jpg').catch((e: unknown) => e);
    expect(err).toBeInstanceOf(Error);
    expect((err as Error).message).not.toBe('photo not found');
  });

  it('fetches the stored file with a cache nonce, not a signed link', async () => {
    fetchMock.mockResolvedValueOnce(new Response(new Blob(['jpg'], { type: 'image/jpeg' }), { status: 200 }));
    const blob = await supabaseApi.downloadPhoto('album', 'group/a.jpg');
    expect(blob).toBeInstanceOf(Blob);
    const url = new URL(String(fetchMock.mock.calls[0]?.[0]));
    expect(url.pathname).toContain('/object/');
    expect(url.pathname).not.toContain('/sign/');
    expect(url.pathname).toContain('group/a.jpg');
    expect(url.searchParams.get('cacheNonce')).not.toBeNull();
  });
});
