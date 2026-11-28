// spec: profile (Leader member view, Body metrics privacy), membership (Levels),
//       training-calendar (Leader override, Default training days per level) — change add-leader-management-ui
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, phi, TODAY } from '../../test/fakeApi';
import { renderWithQuery } from '../../test/render';
import type { Api } from '../../shared/api/types';
import { AssignScreen } from './AssignScreen';

const h = vi.hoisted(() => ({ api: null as unknown as Api }));
vi.mock('../../shared/api', () => ({ get api() { return h.api; } }));

beforeEach(() => {
  h.api = fakeApi(phi);
  vi.mocked(h.api.roster).mockResolvedValue([{ userId: 'dong', name: 'Đông', level: 'mid', status: 'none', done: false }]);
  vi.mocked(h.api.memberDetail).mockResolvedValue({
    attendance: { done: 10, planned: 12 },
    tests: [{ test: 'dips', best: 15, latest: 15, first: 9, measurements: 5 }],
    body: [{ metric: 'weight', firstValue: null, lastValue: null, pctChange: -2.7 }],
    skips: [{ day: '2026-11-24', exerciseName: 'Squat', reason: 'Đau gối' }],
    planDays: [1, 2, 4, 5, 6], ownPlan: false,
  });
});

async function openMember() {
  const user = userEvent.setup();
  renderWithQuery(<AssignScreen />);
  await user.click(await screen.findByRole('button', { name: 'Thành viên' }));
  await user.click(await screen.findByRole('button', { name: /Đông/ }));
  return user;
}

describe('Members', () => {
  it('shows attendance, records and skips with reasons', async () => {
    await openMember();
    expect(await screen.findByText('10/12 ngày · 83%')).toBeInTheDocument();
    expect(screen.getByText('Max Dips')).toBeInTheDocument();
    expect(screen.getByText(/Squat: Đau gối/)).toBeInTheDocument();
  });

  it('shows body metrics only as the member shares them', async () => {
    await openMember();
    expect(await screen.findByText('Body Weight')).toBeInTheDocument();
    expect(screen.getByText('-2,7%')).toBeInTheDocument();
    expect(screen.queryByText(/kg/)).not.toBeInTheDocument();
  });

  it('changes the level', async () => {
    const user = await openMember();
    await user.selectOptions(await screen.findByLabelText('Level'), 'adv');
    expect(h.api.setLevel).toHaveBeenCalledWith('dong', 'adv');
  });

  it('overrides training days from today', async () => {
    const user = await openMember();
    await user.click(await screen.findByRole('button', { name: 'Đặt lịch riêng' }));
    for (const d of ['Thứ Ba', 'Thứ Sáu']) await user.click(screen.getByRole('button', { name: d }));
    await user.click(screen.getByRole('button', { name: 'Thứ Bảy' }));
    await user.click(screen.getByRole('button', { name: 'Thứ Bảy' }));
    await user.click(screen.getByRole('button', { name: 'Lưu, áp dụng từ hôm nay' }));
    expect(h.api.leaderSetTrainingDays).toHaveBeenCalledWith('dong', [1, 4, 6]);
    expect(TODAY).toBe('2026-11-26');
  });

  it('sets the default days of a level', async () => {
    const user = userEvent.setup();
    renderWithQuery(<AssignScreen />);
    await user.click(await screen.findByRole('button', { name: 'Thành viên' }));
    await user.click(await screen.findByRole('button', { name: 'Thứ Sáu của Nền tảng' }));
    expect(h.api.setLevelPlan).toHaveBeenCalledWith('base', [1, 3]);
  });
});
