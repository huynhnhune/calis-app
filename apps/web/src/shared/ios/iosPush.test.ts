// spec: notifications (Opt-in on the iOS app, Sign-out on the iOS app stops that iPhone's notifications) — change ios-app-testflight
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PushNotifications } from '@capacitor/push-notifications';
import { Preferences } from '@capacitor/preferences';
import { CalisNative } from './calisNative';
import { iosEnablePush, iosForgetPushToken, iosPushState, iosRefreshPushToken, iosRememberPushToken } from './iosPush';

vi.mock('@capacitor/push-notifications', () => ({
  PushNotifications: { checkPermissions: vi.fn(), requestPermissions: vi.fn(), register: vi.fn(), addListener: vi.fn() },
}));
vi.mock('@capacitor/preferences', () => ({
  Preferences: { get: vi.fn(), set: vi.fn(), remove: vi.fn() },
}));
vi.mock('./calisNative', () => ({
  CalisNative: { info: vi.fn() },
}));

const TOKEN = 'AB12'.repeat(16);
const LOWER = TOKEN.toLowerCase();
const KEY = 'calis.apnsToken';
const listeners = new Map<string, (event: unknown) => void>();
const store = new Map<string, string>();

function fire(event: string, payload: unknown) {
  listeners.get(event)?.(payload);
}

beforeEach(() => {
  listeners.clear();
  store.clear();
  vi.mocked(PushNotifications.checkPermissions).mockReset().mockResolvedValue({ receive: 'prompt' } as never);
  vi.mocked(PushNotifications.requestPermissions).mockReset().mockResolvedValue({ receive: 'granted' } as never);
  vi.mocked(PushNotifications.addListener).mockReset().mockImplementation(async (event: string, cb: (e: unknown) => void) => {
    listeners.set(event, cb);
    return { remove: vi.fn() } as never;
  });
  vi.mocked(PushNotifications.register).mockReset().mockImplementation(async () => {
    fire('registration', { value: TOKEN });
  });
  vi.mocked(Preferences.get).mockReset().mockImplementation(async ({ key }: { key: string }) => ({ value: store.get(key) ?? null }) as never);
  vi.mocked(Preferences.set).mockReset().mockImplementation(async ({ key, value }: { key: string; value: string }) => {
    store.set(key, value);
  });
  vi.mocked(Preferences.remove).mockReset().mockImplementation(async ({ key }: { key: string }) => {
    store.delete(key);
  });
  vi.mocked(CalisNative.info).mockReset().mockResolvedValue({ apnsEnvironment: 'sandbox' });
});

describe('Opt-in on the iOS app, Sign-out on the iOS app stops that iPhone\'s notifications', () => {
  it('iOS app does not ask on launch (iosPush)', async () => {
    await iosRememberPushToken(LOWER);
    vi.mocked(PushNotifications.checkPermissions).mockResolvedValue({ receive: 'granted' } as never);

    const refreshed = await iosRefreshPushToken();

    expect(refreshed).toBeNull();
    expect(PushNotifications.register).toHaveBeenCalled();
    expect(PushNotifications.requestPermissions).not.toHaveBeenCalled();
  });

  it('iOS app does not ask on launch without a stored token (iosPush)', async () => {
    vi.mocked(PushNotifications.checkPermissions).mockResolvedValue({ receive: 'granted' } as never);

    expect(await iosRefreshPushToken()).toBeNull();
    expect(PushNotifications.register).not.toHaveBeenCalled();
    expect(PushNotifications.requestPermissions).not.toHaveBeenCalled();
  });

  it('Refused permission on iOS saves no device (iosPush)', async () => {
    vi.mocked(PushNotifications.requestPermissions).mockResolvedValue({ receive: 'denied' } as never);

    expect(await iosEnablePush()).toBeNull();
    expect(PushNotifications.register).not.toHaveBeenCalled();
  });

  it('Signing in again on iOS shows Bật thông báo', async () => {
    vi.mocked(PushNotifications.checkPermissions).mockResolvedValue({ receive: 'granted' } as never);
    await iosRememberPushToken(LOWER);

    expect(await iosPushState()).toBe('on');

    await iosForgetPushToken();

    expect(await iosPushState()).toBe('off');
  });

  it('iosPushState returns denied / off / on as in the contract', async () => {
    vi.mocked(PushNotifications.checkPermissions).mockResolvedValue({ receive: 'denied' } as never);
    expect(await iosPushState()).toBe('denied');

    vi.mocked(PushNotifications.checkPermissions).mockResolvedValue({ receive: 'granted' } as never);
    expect(await iosPushState()).toBe('off');

    await iosRememberPushToken(LOWER);
    expect(await iosPushState()).toBe('on');
  });

  it('iosEnablePush returns the lower-case token and the environment on granted', async () => {
    expect(await iosEnablePush()).toEqual({ token: LOWER, environment: 'sandbox' });
  });

  it('iosRefreshPushToken returns null when the token is unchanged and the previous and new device when it changed', async () => {
    await iosRememberPushToken(LOWER);
    vi.mocked(PushNotifications.checkPermissions).mockResolvedValue({ receive: 'granted' } as never);
    expect(await iosRefreshPushToken()).toBeNull();

    await iosRememberPushToken('old-token');
    expect(await iosRefreshPushToken()).toEqual({
      previous: 'old-token',
      device: { token: LOWER, environment: 'sandbox' },
    });
  });

  it('registrationError rejects with its message', async () => {
    vi.mocked(PushNotifications.register).mockImplementation(async () => {
      fire('registrationError', { error: 'APNs refused' });
    });

    await expect(iosEnablePush()).rejects.toThrow('APNs refused');
  });

  it('no registration within 15 000 ms rejects push registration timed out', async () => {
    vi.useFakeTimers();
    try {
      vi.mocked(PushNotifications.register).mockImplementation(async () => undefined);
      const attempt = iosEnablePush();
      const assertion = expect(attempt).rejects.toThrow('push registration timed out');
      await vi.advanceTimersByTimeAsync(15_000);
      await assertion;
    } finally {
      vi.useRealTimers();
    }
  });
});
