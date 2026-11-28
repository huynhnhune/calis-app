import { localApi } from './local/localApi';
import { supabaseApi, configured as supabaseConfigured } from './supabaseApi';
import type { Api } from './types';

/** Trial mode (knowledge/decisions/e2e-trial-mode.md): a build-time switch, so production bundles drop it. */
export const trial = Boolean(import.meta.env.VITE_LOCAL_DB);

/** The app talks to the backend only through this object (tests replace it). */
export const api: Api = trial ? localApi : supabaseApi;
export const configured = trial || supabaseConfigured;
export type * from './types';
