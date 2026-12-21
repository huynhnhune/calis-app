// spec: ios-app (Sign in on the iOS app with Google) — change ios-app-testflight
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { iosBridge, resetIosBridge } from '../../test/iosBridgeMock';
import type { AuthStorage } from '../ios/types';

const h = vi.hoisted(() => ({
  client: {
    auth: {
      signInWithOAuth: vi.fn(),
      exchangeCodeForSession: vi.fn(),
      getSession: vi.fn(),
      signOut: vi.fn(),
    },
  },
  createClient: vi.fn(),
}));

vi.mock('@supabase/supabase-js', () => ({ createClient: h.createClient }));
vi.mock('../ios/iosBridge', async () => (await import('../../test/iosBridgeMock')).iosBridge);

const storage = { getItem: vi.fn(), setItem: vi.fn(), removeItem: vi.fn() } as unknown as AuthStorage;

type SupabaseApi = typeof import('./supabaseApi')['supabaseApi'];
let supabaseApi: SupabaseApi;
let clientOptions: unknown[] = [];

beforeAll(async () => {
  vi.stubEnv('VITE_SUPABASE_URL', 'https://x.supabase.co');
  vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'k');
  h.createClient.mockReturnValue(h.client);
  resetIosBridge(true);
  iosBridge.iosAuthStorage = storage;
  ({ supabaseApi } = await import('./supabaseApi'));
  clientOptions = h.createClient.mock.calls[0] ?? [];
});

beforeEach(() => {
  resetIosBridge(true);
  iosBridge.iosAuthStorage = storage;
  h.client.auth.signInWithOAuth.mockReset().mockResolvedValue({ data: { url: 'https://accounts.google.test/auth' }, error: null });
  h.client.auth.exchangeCodeForSession.mockReset().mockResolvedValue({ data: {}, error: null });
});

describe('iOS sign-in', () => {
  it('Cancelled Google sign-in on iOS stays signed out', async () => {
    iosBridge.iosWebAuth.mockRejectedValueOnce(new Error('sign-in cancelled'));
    await expect(supabaseApi.signInWithGoogle()).rejects.toThrow('sign-in cancelled');
    expect(h.client.auth.exchangeCodeForSession).not.toHaveBeenCalled();

    iosBridge.iosWebAuth.mockResolvedValueOnce('calislvt://auth-callback?error=access_denied&error_description=x');
    await expect(supabaseApi.signInWithGoogle()).rejects.toThrow('x');
    expect(h.client.auth.exchangeCodeForSession).not.toHaveBeenCalled();

    iosBridge.iosWebAuth.mockResolvedValueOnce('calislvt://auth-callback?code=abc');
    await supabaseApi.signInWithGoogle();
    expect(h.client.auth.exchangeCodeForSession).toHaveBeenCalledWith('abc');
  });

  it('asks Google through the app redirect without the browser redirect', async () => {
    iosBridge.iosWebAuth.mockResolvedValueOnce('calislvt://auth-callback?code=abc');
    await supabaseApi.signInWithGoogle();
    expect(h.client.auth.signInWithOAuth).toHaveBeenCalledWith({
      provider: 'google',
      options: { redirectTo: 'calislvt://auth-callback', skipBrowserRedirect: true, queryParams: { prompt: 'select_account' } },
    });
    expect(iosBridge.iosWebAuth).toHaveBeenCalledWith('https://accounts.google.test/auth');
  });

  it('client keeps the session in the iOS storage and skips URL detection', () => {
    expect(clientOptions).toEqual(['https://x.supabase.co', 'k', expect.objectContaining({
      auth: expect.objectContaining({ detectSessionInUrl: false, storage }),
    })]);
  });
});
