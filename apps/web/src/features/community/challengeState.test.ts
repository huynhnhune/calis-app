// spec: challenges (Cancelled challenge in the list and on its page, Cancelled challenge after its end day) — change edit-challenge
// spec: challenges (Consistency target within the challenge's days) — change challenge-polish
import { describe, expect, it } from 'vitest';
import { challengeStatus, daysInclusive, entryLimitError, isCancelled, leadActions, targetAboveDays } from './challengeState';

const range = { startDay: '2026-12-10', endDay: '2026-12-20' };
const today = '2026-12-15';

describe('Cancelled challenge in the list and on its page', () => {
  it('challengeStatus: upcoming is soon', () => {
    expect(challengeStatus({ ...range, cancelledOn: null }, '2026-12-09')).toBe('soon');
  });
  it('challengeStatus: running is live', () => {
    expect(challengeStatus({ ...range, cancelledOn: null }, today)).toBe('live');
  });
  it('challengeStatus: ended is done', () => {
    expect(challengeStatus({ ...range, cancelledOn: null }, '2026-12-21')).toBe('done');
  });
  it('challengeStatus: cancelled is done even before its end day', () => {
    expect(challengeStatus({ ...range, cancelledOn: '2026-12-12' }, today)).toBe('done');
  });
  it('challengeStatus: cancelled past its end day is done', () => {
    expect(challengeStatus({ ...range, cancelledOn: '2026-12-12' }, '2026-12-25')).toBe('done');
  });
  it('leadActions: upcoming offers edit upcoming and delete', () => {
    expect(leadActions({ ...range, cancelledOn: null }, '2026-12-09')).toEqual({ edit: 'upcoming', canDelete: true, canCancel: false });
  });
  it('leadActions: running offers edit running and cancel', () => {
    expect(leadActions({ ...range, cancelledOn: null }, today)).toEqual({ edit: 'running', canDelete: false, canCancel: true });
  });
  it('leadActions: ended offers nothing', () => {
    expect(leadActions({ ...range, cancelledOn: null }, '2026-12-21')).toEqual({ edit: null, canDelete: false, canCancel: false });
  });
  it('leadActions: cancelled offers nothing', () => {
    expect(leadActions({ ...range, cancelledOn: '2026-12-12' }, today)).toEqual({ edit: null, canDelete: false, canCancel: false });
  });
  it('leadActions: cancelled past its end day offers nothing', () => {
    expect(leadActions({ ...range, cancelledOn: '2026-12-12' }, '2026-12-25')).toEqual({ edit: null, canDelete: false, canCancel: false });
  });
});

describe('Cancelled challenge after its end day', () => {
  it('isCancelled is true only with a cancel day', () => {
    expect(isCancelled({ cancelledOn: '2026-12-12' })).toBe(true);
    expect(isCancelled({ cancelledOn: null })).toBe(false);
    expect(isCancelled({})).toBe(false);
  });
});

describe("Consistency target within the challenge's days", () => {
  it('daysInclusive counts both ends', () => {
    expect(daysInclusive('2026-12-03', '2027-01-02')).toBe(31);
    expect(daysInclusive('2026-12-03', '2026-12-03')).toBe(1);
  });
  it('daysInclusive is null for a missing or reversed day', () => {
    expect(daysInclusive('', '2026-12-03')).toBeNull();
    expect(daysInclusive('2026-12-03', '')).toBeNull();
    expect(daysInclusive('2026-12-03', '2026-12-01')).toBeNull();
  });
  it('targetAboveDays is null when equal', () => {
    expect(targetAboveDays('consistency', '31', '2026-12-03', '2027-01-02')).toBeNull();
  });
  it('targetAboveDays names the days when above', () => {
    expect(targetAboveDays('consistency', '26', '2026-12-03', '2026-12-22'))
      .toBe('Mục tiêu không được lớn hơn số ngày của challenge (20 ngày).');
  });
  it('targetAboveDays ignores other types', () => {
    expect(targetAboveDays('total', '26', '2026-12-03', '2026-12-22')).toBeNull();
  });
});

describe('One entry takes at most 10.000', () => {
  it('entryLimitError is null at 10000 and names the limit above it', () => {
    expect(entryLimitError('10000')).toBeNull();
    expect(entryLimitError('10001')).toBe('Mỗi lần ghi tối đa 10.000 rep.');
  });
  it('entryLimitError is null for an empty or non-numeric text', () => {
    expect(entryLimitError('')).toBeNull();
    expect(entryLimitError('abc')).toBeNull();
  });
});
