import type { Role } from './api/types';

/** The leader or a vice lead: may use every leader screen and control (change vice-lead). */
export const leads = (role: Role | undefined | null): boolean => role === 'leader' || role === 'vice_lead';

/** The role shown before the level on Tôi and on the Lịch shortcut; members show none. */
export const ROLE_LABEL: Record<Role, string | null> = { leader: 'Trưởng nhóm', vice_lead: 'Vice lead', member: null };
