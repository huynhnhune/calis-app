// Requirements: specs/workout-assignment/spec.md (FB-1 unit tests)
// - A row counted in reps, A timed row, A combo row: unitWords
// - A wrong number is pointed at: isCount, rowProblem
// - Moving a row up: moveRow
// - The ends of the list: canMoveRow
import { describe, expect, it } from 'vitest';
import { canMoveRow, isCount, moveRow, rowProblem, unitWords } from './rows';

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

describe('canMoveRow', () => {
  // spec: workout-assignment / The ends of the list
  it('the first row cannot move up', () => {
    expect(canMoveRow(0, 3, -1)).toBe(false);
  });
  // spec: workout-assignment / The ends of the list
  it('the last row cannot move down', () => {
    expect(canMoveRow(2, 3, 1)).toBe(false);
  });
  // spec: workout-assignment / The ends of the list
  it('a single row cannot move', () => {
    expect(canMoveRow(0, 1, -1)).toBe(false);
    expect(canMoveRow(0, 1, 1)).toBe(false);
  });
  // spec: workout-assignment / The ends of the list
  it('every other move is offered', () => {
    expect(canMoveRow(1, 3, -1)).toBe(true);
    expect(canMoveRow(1, 3, 1)).toBe(true);
    expect(canMoveRow(0, 3, 1)).toBe(true);
  });
});

describe('moveRow', () => {
  const rows = [
    { section: 'A', exercise: 'pullup', sets: 3, reps: 5 },
    { section: 'A', exercise: 'pushup', sets: 4, reps: 10 },
    { section: 'B', exercise: 'plank', sets: 2, reps: 45 },
  ];

  // spec: workout-assignment / Moving a row up
  it('moves a row up and keeps each row\'s exercise and numbers', () => {
    const out = moveRow(rows, 1, -1);
    expect(out.map((r) => r.exercise)).toEqual(['pushup', 'pullup', 'plank']);
    expect(out[0]).toMatchObject({ sets: 4, reps: 10 });
    expect(out[1]).toMatchObject({ sets: 3, reps: 5 });
  });
  // spec: workout-assignment / Moving a row up
  it('moves a row down', () => {
    const out = moveRow(rows, 0, 1);
    expect(out.map((r) => r.exercise)).toEqual(['pushup', 'pullup', 'plank']);
  });
  // spec: workout-assignment / Moving a row up
  it('a moved row takes the section of its new place', () => {
    const out = moveRow(rows, 1, 1);
    expect(out.map((r) => r.section)).toEqual(['A', 'A', 'B']);
    expect(out.map((r) => r.exercise)).toEqual(['pullup', 'plank', 'pushup']);
  });
  // spec: workout-assignment / Moving a row up
  it('out of range returns an unchanged copy', () => {
    const out = moveRow(rows, 0, -1);
    expect(out).toEqual(rows);
    expect(out).not.toBe(rows);
  });
  // spec: workout-assignment / Moving a row up
  it('does not mutate its input', () => {
    const before = JSON.parse(JSON.stringify(rows));
    moveRow(rows, 1, -1);
    expect(rows).toEqual(before);
  });
});
