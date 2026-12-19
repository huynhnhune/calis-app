// spec: challenges (Check-in day grid, Check-in grid on the card, Check-in updates the grid, Check-in grid is read-only and personal, Grid on commit and consistency challenges, Consistency challenge target) — change challenge-checkin-grid
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi } from '../../test/fakeApi';
import { renderWithQuery } from '../../test/render';
import type { Api, CheckinDay } from '../../shared/api/types';
import { CheckinGrid } from './CheckinGrid';

const h = vi.hoisted(() => ({ api: null as unknown as Api }));
vi.mock('../../shared/api', () => ({ get api() { return h.api; } }));

beforeEach(() => { h.api = fakeApi(); });

/** Consecutive days from `start`; `done` are the checked-in day numbers; `todayN` is today's cell (null: none). */
function days(start: string, total: number, done: number[], todayN: number | null): CheckinDay[] {
  const base = Date.parse(`${start}T00:00:00Z`);
  return Array.from({ length: total }, (_, i) => {
    const n = i + 1;
    const day = new Date(base + i * 86_400_000).toISOString().slice(0, 10);
    const isDone = done.includes(n);
    let state: CheckinDay['state'];
    if (todayN === null) state = isDone ? 'done' : 'missed';
    else if (n === todayN) state = isDone ? 'today_done' : 'today_open';
    else if (n < todayN) state = isDone ? 'done' : 'missed';
    else state = 'upcoming';
    return { n, day, state };
  });
}

describe('CheckinGrid', () => {
  it('Tapping a past cell checks in nothing', async () => {
    const user = userEvent.setup();
    renderWithQuery(<CheckinGrid days={days('2026-11-13', 23, [13], 14)} />);
    expect(screen.queryByRole('button', { name: /^Ngày 13/ })).toBeNull();
    const cell = screen.queryByRole('listitem', { name: /^Ngày 13,/ });
    expect(cell).not.toBeNull();
    await user.click(cell!);
    for (const fn of Object.values(h.api)) {
      if (vi.isMockFunction(fn)) expect(fn).not.toHaveBeenCalled();
    }
  });
});
