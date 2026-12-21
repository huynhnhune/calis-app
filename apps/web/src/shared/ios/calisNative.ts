import { registerPlugin } from '@capacitor/core';
import type { ApnsEnvironment } from './types';

export const CalisNative = registerPlugin<{ webAuth(o: { url: string; callbackScheme: string }): Promise<{ url: string }>; info(): Promise<{ apnsEnvironment: ApnsEnvironment }> }>('CalisNative');
