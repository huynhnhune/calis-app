import { describe, expect, it } from 'vitest';
import { comboText, dayLabel, dose, fitWithin, planLabel, vnToday, weekDays } from './format';

describe('dose', () => {
  // spec: workout-library / Timed exercise
  it('shows timed exercises as sets × seconds', () => {
    expect(dose({ sets: 3, reps: 45, unit: 's' })).toBe('3 × 45s');
  });
  it('shows repetitions without a unit', () => {
    expect(dose({ sets: 4, reps: 6, unit: 'rep' })).toBe('4 × 6');
  });
  // spec: workout-library / 5md
  it('shows combos as rounds', () => {
    expect(dose({ sets: 10, reps: 1, unit: 'round' })).toBe('10 vòng');
  });
});

describe('comboText', () => {
  it('lists the parts of one round', () => {
    expect(comboText([{ exercise: 'pullup', reps: 5 }, { exercise: 'pushup', reps: 10 }],
      { pullup: 'Pull-up', pushup: 'Push-up' })).toBe('5 Pull-up + 10 Push-up');
  });
});

describe('weekDays', () => {
  it('returns Monday to Sunday of the week containing the day', () => {
    expect(weekDays('2026-11-26')).toEqual([
      '2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28', '2026-11-29',
    ]);
  });
  it('treats Sunday as the end of the week', () => {
    expect(weekDays('2026-11-29')[0]).toBe('2026-11-23');
  });
});

describe('planLabel', () => {
  it('names a full week "Tập mỗi ngày"', () => {
    expect(planLabel([0, 1, 2, 3, 4, 5, 6])).toBe('Tập mỗi ngày');
  });
  it('lists rest days when there are fewer of them', () => {
    expect(planLabel([1, 2, 4, 5, 6])).toBe('Nghỉ T4 · CN');
  });
  it('lists training days when there are fewer of them', () => {
    expect(planLabel([5, 1, 3])).toBe('Tập T2 · T4 · T6');
  });
});

describe('dayLabel', () => {
  it('formats a date the Vietnamese way', () => {
    expect(dayLabel('2026-11-26')).toBe('T5, 26/11');
    expect(dayLabel('2026-11-29')).toBe('CN, 29/11');
  });
});

describe('vnToday', () => {
  it('uses the Asia/Ho_Chi_Minh date, not UTC', () => {
    expect(vnToday(new Date('2026-11-26T18:30:00Z'))).toBe('2026-11-27'); // 01:30 in Vietnam
    expect(vnToday(new Date('2026-11-26T16:30:00Z'))).toBe('2026-11-26'); // 23:30 in Vietnam
  });
});

// spec: community / Photo storage — Large photo is resized
describe('fitWithin', () => {
  it('Large photo is resized', () => {
    expect(fitWithin(4032, 3024, 1600)).toEqual({ width: 1600, height: 1200 });
    expect(fitWithin(3024, 4032, 1600)).toEqual({ width: 1200, height: 1600 });
  });
  it('keeps a small photo as it is', () => {
    expect(fitWithin(800, 600, 1600)).toEqual({ width: 800, height: 600 });
  });
});
