import { vi } from 'vitest';
import type { AuthStorage } from '../shared/ios/types';

export const iosBridge = {
  isIosApp: true as boolean,
  IOS_REDIRECT: 'calislvt://auth-callback',
  iosAuthStorage: undefined as AuthStorage | undefined,
  iosWebAuth: vi.fn(),
  iosPushState: vi.fn(),
  iosEnablePush: vi.fn(),
  iosPushToken: vi.fn(),
  iosRememberPushToken: vi.fn(),
  iosForgetPushToken: vi.fn(),
  iosRefreshPushToken: vi.fn(),
  onIosNotificationTap: vi.fn(),
};

export function resetIosBridge(ios: boolean) {
  iosBridge.isIosApp = ios;
  iosBridge.IOS_REDIRECT = 'calislvt://auth-callback';
  iosBridge.iosAuthStorage = undefined;
  iosBridge.iosWebAuth.mockReset().mockRejectedValue(new Error('sign-in cancelled'));
  iosBridge.iosPushState.mockReset().mockResolvedValue('off');
  iosBridge.iosEnablePush.mockReset().mockResolvedValue(null);
  iosBridge.iosPushToken.mockReset().mockResolvedValue(null);
  iosBridge.iosRememberPushToken.mockReset().mockResolvedValue(undefined);
  iosBridge.iosForgetPushToken.mockReset().mockResolvedValue(undefined);
  iosBridge.iosRefreshPushToken.mockReset().mockResolvedValue(null);
  iosBridge.onIosNotificationTap.mockReset().mockReturnValue(undefined);
}
