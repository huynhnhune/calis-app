import type { PluginListenerHandle } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { Preferences } from '@capacitor/preferences';
import { CalisNative } from './calisNative';
import type { ApnsDevice, IosPushState } from './types';

const TOKEN_KEY = 'calis.apnsToken';

export async function iosPushState(): Promise<IosPushState> {
  const { receive } = await PushNotifications.checkPermissions();
  if (receive === 'denied') return 'denied';
  if (receive === 'granted' && (await iosPushToken())) return 'on';
  return 'off';
}

export async function iosEnablePush(): Promise<ApnsDevice | null> {
  const { receive } = await PushNotifications.requestPermissions();
  if (receive !== 'granted') return null;
  return deviceToken();
}

async function deviceToken(): Promise<ApnsDevice> {
  let resolveToken!: (value: string) => void;
  let rejectToken!: (error: Error) => void;
  const value = new Promise<string>((resolve, reject) => {
    resolveToken = resolve;
    rejectToken = reject;
  });
  const handles: PluginListenerHandle[] = await Promise.all([
    PushNotifications.addListener('registration', (token) => resolveToken(token.value)),
    PushNotifications.addListener('registrationError', (error) => rejectToken(new Error(error.error))),
  ]);
  const timer = setTimeout(() => rejectToken(new Error('push registration timed out')), 15_000);
  try {
    await PushNotifications.register();
    const token = await value;
    return { token: token.toLowerCase(), environment: (await CalisNative.info()).apnsEnvironment };
  } finally {
    clearTimeout(timer);
    await Promise.all(handles.map((handle) => handle.remove()));
  }
}

export async function iosPushToken(): Promise<string | null> {
  return (await Preferences.get({ key: TOKEN_KEY })).value ?? null;
}

export async function iosRememberPushToken(token: string): Promise<void> {
  await Preferences.set({ key: TOKEN_KEY, value: token });
}

export async function iosForgetPushToken(): Promise<void> {
  await Preferences.remove({ key: TOKEN_KEY });
}

export async function iosRefreshPushToken(): Promise<{ previous: string; device: ApnsDevice } | null> {
  const previous = await iosPushToken();
  if (!previous) return null;
  const { receive } = await PushNotifications.checkPermissions();
  if (receive !== 'granted') return null;
  const device = await deviceToken();
  return device.token === previous ? null : { previous, device };
}

export function onIosNotificationTap(go: (url: string) => void): void {
  void PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
    const url = action.notification.data?.url;
    go(typeof url === 'string' ? url : '/');
  });
}
