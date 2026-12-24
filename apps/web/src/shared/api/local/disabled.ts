// Stand-in for ./localApi in normal builds (vite.config.ts aliases it), so PGlite and the SQL never reach production.
import type { Api, Role } from '../types';

const off = () => { throw new Error('trial mode is not part of this build'); };
export const localApi = new Proxy({}, { get: off }) as Api;
export const trialMembers = off as () => Promise<{ current: string; members: Array<{ id: string; name: string; role: Role }> }>;
export const switchTrialUser = off as (id: string) => void;
