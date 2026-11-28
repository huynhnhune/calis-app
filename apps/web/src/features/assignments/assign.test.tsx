// spec: workout-assignment (Planning view, Assign many days at once, Only the leader assigns)
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, phi } from '../../test/fakeApi';
import { renderWithQuery } from '../../test/render';
import type { Api } from '../../shared/api/types';
import { AssignScreen } from './AssignScreen';

const h = vi.hoisted(() => ({ api: null as unknown as Api }));
vi.mock('../../shared/api', () => ({ get api() { return h.api; } }));

beforeEach(() => {
  h.api = fakeApi(phi);
  vi.mocked(h.api.planOverview).mockResolvedValue([
    { day: '2026-11-26', level: 'mid', state: 'assigned' },
    { day: '2026-11-27', level: 'mid', state: 'missing' },
    { day: '2026-11-28', level: 'mid', state: 'missing' },
    { day: '2026-11-29', level: 'mid', state: 'rest' },
  ]);
  vi.mocked(h.api.lessons).mockResolvedValue([{
    id: 'l1', name: 'Pull day A', note: null,
    items: [{ position: 1, section: 'main', exercise: 'pullup', combo: null, sets: 4, reps: 6, name: 'Pull-up', unit: 'rep', parts: null }],
  }]);
});

describe('AssignScreen', () => {
  it('is only for the leader', async () => {
    h.api = fakeApi();
    renderWithQuery(<AssignScreen />);
    expect(await screen.findByText('Chỉ trưởng nhóm giao bài.')).toBeInTheDocument();
  });

  it('counts days that still need a workout', async () => {
    renderWithQuery(<AssignScreen />);
    expect(await screen.findByText('Còn 2 ngày chưa giao')).toBeInTheDocument();
  });

  it('assigns a lesson to a level for several days', async () => {
    const user = userEvent.setup();
    renderWithQuery(<AssignScreen />);
    await user.selectOptions(await screen.findByLabelText('Giao cho'), 'level:mid');
    await user.selectOptions(screen.getByLabelText('Giáo án'), 'l1');
    await user.click(screen.getByRole('button', { name: /^T6 27/ }));
    await user.click(screen.getByRole('button', { name: /^T7 28/ }));
    await user.click(screen.getByRole('button', { name: 'Giao bài cho 2 ngày' }));
    expect(h.api.assignWorkout).toHaveBeenCalledWith(
      { level: 'mid', user: null }, ['2026-11-27', '2026-11-28'],
      [{ section: 'main', exercise: 'pullup', combo: null, sets: 4, reps: 6 }], '');
  });
});

// spec: membership (Invite codes)
describe('Invite code', () => {
  it('the leader creates a seven-day code', async () => {
    const user = userEvent.setup();
    vi.mocked(h.api.createInvite).mockResolvedValue('LVT-7Q2K');
    renderWithQuery(<AssignScreen />);
    await user.click(await screen.findByRole('button', { name: 'Thành viên' }));
    await user.click(await screen.findByRole('button', { name: 'Tạo mã mời' }));
    expect(await screen.findByText('LVT-7Q2K')).toBeInTheDocument();
    expect(screen.getByText(/dùng được 7 ngày/)).toBeInTheDocument();
  });
});
