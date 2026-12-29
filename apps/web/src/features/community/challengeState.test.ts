// spec: challenges (Cancelled challenge in the list and on its page, Cancelled challenge after its end day) — change edit-challenge
import { describe, expect, it } from 'vitest';
import { challengeStatus, isCancelled, leadActions } from './challengeState';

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
