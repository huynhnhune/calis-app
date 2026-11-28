import { supabaseApi } from './supabaseApi';
import type { Api } from './types';

/** The app talks to the backend only through this object (tests replace it). */
export const api: Api = supabaseApi;
export { configured } from './supabaseApi';
export type * from './types';
