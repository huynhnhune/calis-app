import { Preferences } from '@capacitor/preferences';
import { CalisNative } from './calisNative';
import type { AuthStorage } from './types';

export const isIosApp: boolean = true;
export const IOS_REDIRECT = 'calislvt://auth-callback';
export const iosAuthStorage: AuthStorage | undefined = {
  getItem: async (key) => (await Preferences.get({ key })).value ?? null,
  setItem: async (key, value) => { await Preferences.set({ key, value }); },
  removeItem: async (key) => { await Preferences.remove({ key }); },
};
export async function iosWebAuth(url: string): Promise<string> {
  return (await CalisNative.webAuth({ url, callbackScheme: 'calislvt' })).url;
}
export { iosPushState, iosEnablePush, iosPushToken, iosRememberPushToken, iosForgetPushToken, iosRefreshPushToken, onIosNotificationTap } from './iosPush';
export type { ApnsDevice, ApnsEnvironment, IosPushState } from './types';
