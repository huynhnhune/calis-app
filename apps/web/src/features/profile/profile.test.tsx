// spec: training-calendar (Self-chosen training days, Streak, Weekly count), profile (Fitness tests)
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, leo } from '../../test/fakeApi';
import { renderWithQuery } from '../../test/render';
import type { Api } from '../../shared/api/types';
import { ProfileScreen } from './ProfileScreen';

const h = vi.hoisted(() => ({ api: null as unknown as Api }));
vi.mock('../../shared/api', () => ({ trial: false, get api() { return h.api; } }));

beforeEach(() => { h.api = fakeApi(); });

describe('ProfileScreen', () => {
  it('a daily trainer sees their streak', async () => {
    vi.mocked(h.api.streak).mockResolvedValue(23);
    renderWithQuery(<ProfileScreen />);
    expect(await screen.findByText('23')).toBeInTheDocument();
    expect(screen.getByText('Chuỗi tập mỗi ngày')).toBeInTheDocument();
  });

  it('others see this week instead of a streak', async () => {
    h.api = fakeApi({ ...leo, planDays: [1, 3, 5, 6] });
    vi.mocked(h.api.weekCount).mockResolvedValue({ done: 2, planned: 4 });
    renderWithQuery(<ProfileScreen />);
    expect(await screen.findByText('2/4')).toBeInTheDocument();
    expect(screen.queryByText('Chuỗi tập mỗi ngày')).not.toBeInTheDocument();
  });

  it('training days need at least one day and apply from tomorrow', async () => {
    const user = userEvent.setup();
    h.api = fakeApi({ ...leo, planDays: [1] });
    renderWithQuery(<ProfileScreen />);
    await user.click(await screen.findByRole('button', { name: 'Ngày tập' }));
    await user.click(screen.getByRole('button', { name: 'Thứ Hai' }));
    expect(screen.getByText('Chọn ít nhất một ngày tập.')).toBeInTheDocument();
    for (const d of ['Thứ Hai', 'Thứ Tư', 'Thứ Sáu']) await user.click(screen.getByRole('button', { name: d }));
    await user.click(screen.getByRole('button', { name: 'Lưu, áp dụng từ T6, 27/11' }));
    expect(h.api.setMyTrainingDays).toHaveBeenCalledWith([1, 3, 5]);
  });

  it('shows metric names in English', async () => {
    vi.mocked(h.api.testSummary).mockResolvedValue([{ test: 'pullup', best: 16, latest: 16, first: 13, measurements: 5 }]);
    renderWithQuery(<ProfileScreen />);
    expect(await screen.findByText('Max Pull-ups')).toBeInTheDocument();
  });
});
