export type ApnsEnvironment = 'sandbox' | 'production';
export type IosPushState = 'denied' | 'off' | 'on';
export interface ApnsDevice { token: string; environment: ApnsEnvironment }
export interface AuthStorage { getItem(key: string): Promise<string | null>; setItem(key: string, value: string): Promise<void>; removeItem(key: string): Promise<void> }
