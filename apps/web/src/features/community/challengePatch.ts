// spec: challenges (Only changed fields count, Editing an upcoming challenge, New start day not in the past) — change edit-challenge
import type { Challenge, ChallengePatch, ChallengeType } from '../../shared/api/types';
import { type EditMode, targetAboveDays } from './challengeState';

export interface ChallengeDraft { name: string; type: ChallengeType; startDay: string; endDay: string; minPct: number; penalty: string;
  target: string; teamTarget: string; exerciseId: string; lessonId: string; description: string; reward: string }

interface Raw { name: string; type: ChallengeType; startDay: string; endDay: string; minRate: number | null; penalty: string;
  target: string; teamTarget: string; exerciseId: string; lessonId: string; description: string; reward: string }

type Canon = { name: string; type: ChallengeType; startDay: string; endDay: string; minRate: number | null; penalty: string | null;
  target: number | null; teamTarget: number | null; exerciseId: string | null; lessonId: string | null; description: string | null; reward: string | null };

const str = (v: string | number | null | undefined) => v == null ? '' : String(v);

export function draftOf(c: Challenge): ChallengeDraft {
  return { name: c.name, type: c.type, startDay: c.startDay, endDay: c.endDay, minPct: Math.round((c.minRate ?? 0.75) * 100),
    penalty: str(c.penalty), target: str(c.target), teamTarget: str(c.teamTarget), exerciseId: str(c.exerciseId), lessonId: str(c.lessonId),
    description: str(c.description), reward: str(c.reward) };
}

function rawOf(c: Challenge): Raw {
  return { name: c.name, type: c.type, startDay: c.startDay, endDay: c.endDay, minRate: c.minRate ?? null, penalty: str(c.penalty),
    target: str(c.target), teamTarget: str(c.teamTarget), exerciseId: str(c.exerciseId), lessonId: str(c.lessonId),
    description: str(c.description), reward: str(c.reward) };
}

function rawOfDraft(d: ChallengeDraft): Raw {
  return { ...d, minRate: d.minPct / 100 };
}

function canon(r: Raw): Canon {
  const total = r.type === 'total';
  return {
    name: r.name.trim(), type: r.type, startDay: r.startDay, endDay: r.endDay,
    minRate: r.type === 'commit' ? r.minRate : null,
    penalty: r.penalty.trim() || null,
    target: r.type === 'consistency' || (total && r.target) ? Number(r.target) : null,
    teamTarget: total && r.teamTarget ? Number(r.teamTarget) : null,
    exerciseId: r.type === 'total' || r.type === 'progress' ? r.exerciseId || null : null,
    lessonId: r.type === 'commit' ? r.lessonId || null : null,
    description: r.description.trim() || null,
    reward: r.reward.trim() || null,
  };
}

export function challengePatch(saved: Challenge, d: ChallengeDraft, mode: EditMode): ChallengePatch {
  const before = canon(rawOf(saved));
  const after = canon(rawOfDraft(d));
  const keys = mode === 'running' ? (['name', 'description', 'reward'] as const) : (Object.keys(after) as Array<keyof Canon>);
  const patch: Record<string, unknown> = {};
  for (const k of keys) {
    if (before[k] !== after[k]) patch[k] = after[k];
  }
  return patch as ChallengePatch;
}

/** The consistency target line on edit: none while type, target and both days equal the opened challenge's. */
export function draftTargetError(opened: ChallengeDraft, d: ChallengeDraft): string | null {
  const unchanged = d.type === opened.type && d.target === opened.target && d.startDay === opened.startDay && d.endDay === opened.endDay;
  return unchanged ? null : targetAboveDays(d.type, d.target, d.startDay, d.endDay);
}

export function draftValid(d: ChallengeDraft, mode: EditMode, today: string, opened?: ChallengeDraft): boolean {
  if (mode === 'running') return d.name.trim() !== '';
  const validTarget = !d.teamTarget || d.type !== 'total' || (Number.isInteger(Number(d.teamTarget)) && Number(d.teamTarget) > 0);
  const validConsistency = d.type !== 'consistency' || (Number.isInteger(Number(d.target)) && Number(d.target) > 0);
  const targetError = opened ? draftTargetError(opened, d) : targetAboveDays(d.type, d.target, d.startDay, d.endDay);
  return Boolean(validTarget && validConsistency && d.name.trim() && d.startDay && d.endDay >= d.startDay && d.startDay >= today
    && (d.type !== 'commit' || (d.minPct > 0 && d.minPct <= 100)) && !targetError);
}
