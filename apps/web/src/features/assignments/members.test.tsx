// spec: profile (Leader member view, Body metrics privacy), membership (Levels),
//       training-calendar (Leader override, Default training days per level) — change add-leader-management-ui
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
  vi.mocked(h.api.memberSchedules).mockResolvedValue([{
    user_id: 'dong', name: 'Đông', level: 'mid', days: [1, 2, 4, 5, 6], role: 'member',
    own_plan: false, self_managed: false, pending_from: null,
  }]);
  vi.mocked(h.api.memberDetail).mockResolvedValue({
    attendance: { done: 10, planned: 12 },
    tests: [{ test: 'dips', best: 15, latest: 15, first: 9, measurements: 5 }],
    body: [{ metric: 'weight', firstValue: null, lastValue: null, pctChange: -2.7 }],
    skips: [{ day: '2026-11-24', exerciseName: 'Squat', reason: 'Đau gối' }],
    planDays: [1, 2, 4, 5, 6], ownPlan: false,
  });
});

async function membersTab() {
  const user = userEvent.setup();
  renderWithQuery(<AssignScreen />);
  await user.click(await screen.findByRole('tab', { name: 'Thành viên' }));
  return user;
}

async function openMember() {
  const user = await membersTab();
  await user.click(await screen.findByRole('button', { name: 'Xem hồ sơ Đông' }));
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
    const user = await membersTab();
    await user.selectOptions(await screen.findByLabelText('Level của Đông'), 'adv');
    expect(h.api.setLevel).toHaveBeenCalledWith('dong', 'adv');
  });

  it('creates a personal schedule directly from the member row', async () => {
    const user = await membersTab();
    await user.click(await screen.findByRole('button', { name: 'Đặt lịch riêng' }));
    expect(h.api.leaderSetTrainingDays).toHaveBeenCalledWith('dong', [1, 2, 4, 5, 6]);
  });

  it('updates an existing personal schedule inline and can return to the group schedule', async () => {
    vi.mocked(h.api.memberSchedules).mockResolvedValue([{
      user_id: 'dong', name: 'Đông', level: 'mid', days: [1, 4, 6], role: 'member',
      own_plan: true, self_managed: false, pending_from: null,
    }]);
    const user = await membersTab();
    expect(await screen.findByText('Lịch riêng · Tập T2 · T5 · T7')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Thứ Sáu của Đông' }));
    expect(h.api.leaderSetTrainingDays).toHaveBeenCalledWith('dong', [1, 4, 5, 6]);
    await user.click(screen.getByRole('button', { name: 'Bỏ lịch riêng, theo nhóm' }));
    expect(h.api.leaderSetTrainingDays).toHaveBeenLastCalledWith('dong', null);
  });

  it('sets the default days of a level', async () => {
    const user = userEvent.setup();
    renderWithQuery(<AssignScreen />);
    await user.click(await screen.findByRole('tab', { name: 'Thành viên' }));
    await user.click(await screen.findByRole('button', { name: 'Thứ Sáu của Nền tảng' }));
    expect(h.api.setLevelPlan).toHaveBeenCalledWith('base', [1, 3]);
  });
});
