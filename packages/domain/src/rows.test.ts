// Requirements: specs/workout-assignment/spec.md (FB-1 unit tests)
// - A row counted in reps, A timed row, A combo row: unitWords
// - A wrong number is pointed at: isCount, rowProblem
import { describe, expect, it } from 'vitest';
import { isCount, rowProblem, unitWords } from './rows';

describe('unitWords', () => {
  // spec: workout-assignment / A row counted in reps
  it('a row counted in reps says hiệp and rep', () => {
    expect(unitWords('rep')).toEqual({ sets: 'hiệp', reps: 'rep' });
  });
  // spec: workout-assignment / A timed row
  it('a timed row says hiệp and giây', () => {
    expect(unitWords('s')).toEqual({ sets: 'hiệp', reps: 'giây' });
  });
  // spec: workout-assignment / A combo row
  it('a combo row says vòng and has no second word', () => {
    expect(unitWords('round')).toEqual({ sets: 'vòng', reps: null });
  });
});

describe('isCount', () => {
  // spec: workout-assignment / A wrong number is pointed at
  it('accepts whole numbers above zero', () => {
    expect(isCount(1)).toBe(true);
    expect(isCount(12)).toBe(true);
  });
  // spec: workout-assignment / A wrong number is pointed at
  it('rejects zero, negatives, decimals and NaN', () => {
    expect(isCount(0)).toBe(false);
    expect(isCount(-3)).toBe(false);
    expect(isCount(2.5)).toBe(false);
    expect(isCount(Number.NaN)).toBe(false);
  });
});

describe('rowProblem', () => {
  // spec: workout-assignment / A wrong number is pointed at
  it('returns null for good numbers', () => {
    expect(rowProblem({ sets: 3, reps: 10, unit: 'rep' })).toBeNull();
  });
  // spec: workout-assignment / A wrong number is pointed at
  it('points at sets before reps', () => {
    expect(rowProblem({ sets: 0, reps: 0, unit: 'rep' })).toBe('sets');
  });
  // spec: workout-assignment / A wrong number is pointed at
  it('points at reps', () => {
    expect(rowProblem({ sets: 3, reps: 0, unit: 'rep' })).toBe('reps');
  });
  // spec: workout-assignment / A combo row
  it('a combo is only checked on its first number', () => {
    expect(rowProblem({ sets: 10, reps: 0, unit: 'round' })).toBeNull();
    expect(rowProblem({ sets: 0, reps: 0, unit: 'round' })).toBe('sets');
  });
});
