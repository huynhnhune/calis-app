// spec: challenges (Only changed fields count, Editing an upcoming challenge, New start day not in the past) — change edit-challenge
// spec: challenges (Consistency target within the challenge's days) — change challenge-polish
import { describe, expect, it } from 'vitest';
import type { Challenge } from '../../shared/api/types';
import { challengePatch, draftOf, draftValid } from './challengePatch';

const today = '2026-11-26';
const saved: Challenge = {
  id: 'c1', name: 'Tháng 1 – Không bỏ buổi', type: 'consistency', startDay: '2026-12-03', endDay: '2027-01-31', joined: false,
  penalty: null, progress: null, myRank: null, participants: 0, target: 26, minRate: null, checkedToday: false,
  myBeforePhoto: null, myAfterPhoto: null, version: 3,
};

describe('challengePatch', () => {
  it('Name-only save on a running progress challenge (patch): only name is in the patch', () => {
    const progress: Challenge = { ...saved, id: 'p1', name: 'Squat tháng 1', type: 'progress', startDay: '2026-11-20', endDay: '2026-12-20', target: null, exerciseId: 'squat' };
    const d = { ...draftOf(progress), name: 'Squat tháng 1 mới' };
    expect(challengePatch(progress, d, 'running')).toEqual({ name: 'Squat tháng 1 mới' });
  });
  it('Change every field before anyone joins (patch): a type change clears minRate and lessonId', () => {
    const commit: Challenge = { ...saved, type: 'commit', minRate: 0.75, lessonId: 'L1', target: null };
    const d = { ...draftOf(commit), type: 'total' as const, target: '500' };
    const patch = challengePatch(commit, d, 'upcoming');
    expect(patch.type).toBe('total');
    expect(patch.minRate).toBeNull();
    expect(patch.lessonId).toBeNull();
  });
  it('Form refuses a blank name (draftValid)', () => {
    const d = { ...draftOf(saved), name: '   ' };
    expect(draftValid(d, 'running', today, draftOf(saved))).toBe(false);
    expect(draftValid(d, 'upcoming', today, draftOf(saved))).toBe(false);
  });
  it('Form refuses a start day in the past (draftValid)', () => {
    expect(draftValid({ ...draftOf(saved), startDay: '2026-11-25' }, 'upcoming', today, draftOf(saved))).toBe(false);
    expect(draftValid({ ...draftOf(saved), startDay: today }, 'upcoming', today, draftOf(saved))).toBe(true);
  });
  it('Edit form refuses a wrong consistency target (draftValid)', () => {
    for (const target of ['', '0', '2.5']) {
      expect(draftValid({ ...draftOf(saved), target }, 'upcoming', today, draftOf(saved))).toBe(false);
    }
    expect(draftValid({ ...draftOf(saved), target: '26' }, 'upcoming', today, draftOf(saved))).toBe(true);
  });
  it('Edit form refuses an end before the start (draftValid)', () => {
    expect(draftValid({ ...draftOf(saved), endDay: '2026-12-01' }, 'upcoming', today, draftOf(saved))).toBe(false);
  });
  it('Unchanged locked field sent with its saved value (patch): an unchanged field is not in the patch', () => {
    const d = { ...draftOf(saved), name: 'Không bỏ buổi B' };
    const patch = challengePatch(saved, d, 'upcoming');
    expect(patch).toEqual({ name: 'Không bỏ buổi B' });
    expect(patch).not.toHaveProperty('type');
  });
});

describe("Consistency target within the challenge's days", () => {
  it('draftValid refuses a consistency target above the days', () => {
    const d = { ...draftOf(saved), endDay: '2026-12-22', target: '26' };
    expect(draftValid(d, 'upcoming', today, draftOf(saved))).toBe(false);
  });
  it('draftValid allows a target equal to the days', () => {
    const d = { ...draftOf(saved), endDay: '2026-12-22', target: '20' };
    expect(draftValid(d, 'upcoming', today, draftOf(saved))).toBe(true);
  });
});

describe("Consistency target within the challenge's days (older challenge)", () => {
  const older = { ...draftOf(saved), endDay: '2027-01-01', target: '35' };
  it('draftValid keeps an older target above the days when only the name changes', () => {
    expect(draftValid({ ...older, name: 'Tên mới' }, 'upcoming', today, older)).toBe(true);
  });
  it('draftValid refuses when the type changes alone and the target stays above the days', () => {
    const opened = { ...older, type: 'progress' as const };
    expect(draftValid({ ...opened, type: 'consistency' }, 'upcoming', today, opened)).toBe(false);
  });
  it('draftValid refuses when the target changes alone and stays above the days', () => {
    expect(draftValid({ ...older, target: '36' }, 'upcoming', today, older)).toBe(false);
  });
  it('draftValid refuses when the start changes alone and the target stays above the days', () => {
    expect(draftValid({ ...older, startDay: '2026-12-02' }, 'upcoming', today, older)).toBe(false);
  });
  it('draftValid refuses when the end changes alone and the target stays above the days', () => {
    expect(draftValid({ ...older, endDay: '2027-01-03' }, 'upcoming', today, older)).toBe(false);
  });
  it('draftValid allows a changed target that fits the days', () => {
    expect(draftValid({ ...older, target: '30' }, 'upcoming', today, older)).toBe(true);
  });
});
