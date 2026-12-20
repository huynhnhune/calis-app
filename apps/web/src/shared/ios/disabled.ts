import type { ApnsDevice, AuthStorage, IosPushState } from './types';

export const isIosApp: boolean = false;
export const IOS_REDIRECT = '';
export const iosAuthStorage: AuthStorage | undefined = undefined;
export async function iosWebAuth(_url: string): Promise<string> { throw new Error('iOS app only'); }
export async function iosPushState(): Promise<IosPushState> { throw new Error('iOS app only'); }
export async function iosEnablePush(): Promise<ApnsDevice | null> { throw new Error('iOS app only'); }
export async function iosPushToken(): Promise<string | null> { return null; }
export async function iosRememberPushToken(_token: string): Promise<void> { throw new Error('iOS app only'); }
export async function iosForgetPushToken(): Promise<void> { throw new Error('iOS app only'); }
export async function iosRefreshPushToken(): Promise<{ previous: string; device: ApnsDevice } | null> { return null; }
export function onIosNotificationTap(_go: (url: string) => void): void { return; }
export type { ApnsDevice, ApnsEnvironment, IosPushState } from './types';
