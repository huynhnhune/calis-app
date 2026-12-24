// spec: profile (Leader member view, Body metrics privacy, Leader and vice lead member view), membership (Levels,
//       Appointing in Từng thành viên), training-calendar (Leader override, Default training days per level) — change add-leader-management-ui, vice-lead
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { dong, fakeApi, phi } from '../../test/fakeApi';
import { renderWithQuery } from '../../test/render';
import type { Api, MemberSchedule, Role } from '../../shared/api/types';
import { AssignScreen } from './AssignScreen';

const h = vi.hoisted(() => ({ api: null as unknown as Api }));
vi.mock('../../shared/api', () => ({ get api() { return h.api; } }));

const dongRow: MemberSchedule = {
  user_id: 'dong', name: 'Đông', level: 'mid', days: [1, 2, 4, 5, 6], role: 'member',
  own_plan: false, self_managed: false, pending_from: null,
};

function roster(role: Role): MemberSchedule[] {
  return [
    { user_id: 'phi', name: 'Phi Le', level: 'adv', days: [0, 1, 2, 3, 4, 5, 6], role: 'leader', own_plan: false, self_managed: false, pending_from: null },
    { ...dongRow, role },
    { user_id: 'leo', name: 'Leo', level: 'adv', days: [0, 1, 2, 3, 4, 5, 6], role, own_plan: false, self_managed: false, pending_from: null },
    { user_id: 'becky', name: 'Becky', level: 'base', days: [1, 3, 5], role: 'member', own_plan: false, self_managed: false, pending_from: null },
  ];
}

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

  it('Leader appoints from the member detail', async () => {
    vi.mocked(h.api.memberSchedules)
      .mockResolvedValueOnce([{ ...dongRow, role: 'member' }])
      .mockResolvedValue([{ ...dongRow, role: 'vice_lead' }]);
    const user = await openMember();
    await user.click(await screen.findByRole('button', { name: 'Đặt làm vice lead' }));
    expect(h.api.setViceLead).toHaveBeenCalledWith('dong', true);
    expect(await screen.findByRole('button', { name: 'Thôi vice lead' })).toBeInTheDocument();
  });

  it('Leader returns the vice lead from the member detail', async () => {
    vi.mocked(h.api.memberSchedules)
      .mockResolvedValueOnce([{ ...dongRow, role: 'vice_lead' }])
      .mockResolvedValue([{ ...dongRow, role: 'member' }]);
    const user = await openMember();
    await user.click(await screen.findByRole('button', { name: 'Thôi vice lead' }));
    expect(h.api.setViceLead).toHaveBeenCalledWith('dong', false);
    expect(await screen.findByRole('button', { name: 'Đặt làm vice lead' })).toBeInTheDocument();
  });

  it('The appoint button is disabled while it saves', async () => {
    vi.mocked(h.api.setViceLead).mockReturnValue(new Promise(() => {}));
    const user = await openMember();
    const button = await screen.findByRole('button', { name: 'Đặt làm vice lead' });
    await user.click(button);
    expect(screen.getByRole('button', { name: 'Đặt làm vice lead' })).toBeDisabled();
  });

  it('Leader sees who the vice leads are', async () => {
    vi.mocked(h.api.memberSchedules).mockResolvedValue(roster('vice_lead'));
    await membersTab();
    expect(await screen.findByText('Leo')).toBeInTheDocument();
    expect(screen.getAllByText('· Vice lead')).toHaveLength(2);
  });

  it('Vice lead mark does not hide the schedule summary', async () => {
    vi.mocked(h.api.memberSchedules).mockResolvedValue([{
      ...dongRow, role: 'vice_lead', own_plan: true, days: [1, 4, 6],
    }]);
    await membersTab();
    const button = await screen.findByRole('button', { name: 'Xem hồ sơ Đông' });
    const row = button.closest('li') as HTMLElement;
    const line = button.closest('.mem-name-line') as HTMLElement;
    expect(line).not.toBeNull();
    expect(line.parentElement).toBe(row);
    expect(line).toHaveTextContent('Đông');
    expect(line).toHaveTextContent('· Vice lead');
    const summary = row.querySelector('.mem-plan-summary') as HTMLElement;
    expect(line.compareDocumentPosition(summary) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(summary).toHaveTextContent('Lịch riêng');
    expect(summary).toHaveTextContent('Tập');
    expect(line.contains(summary)).toBe(false);
  });

  it('No appoint button on the leader\'s own detail', async () => {
    vi.mocked(h.api.memberSchedules).mockResolvedValue(roster('member'));
    const user = await membersTab();
    await user.click(await screen.findByRole('button', { name: 'Xem hồ sơ Phi Le' }));
    expect(await screen.findByRole('heading', { name: 'Phi Le' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /vice lead$/ })).not.toBeInTheDocument();
  });

  it('Vice lead sees no appoint button', async () => {
    h.api = fakeApi(dong);
    vi.mocked(h.api.memberSchedules).mockResolvedValue([{ ...dongRow, role: 'member' }]);
    await openMember();
    expect(await screen.findByRole('heading', { name: 'Đông' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Đặt làm vice lead' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Thôi vice lead' })).not.toBeInTheDocument();
  });

  it('Appointing refused by the database shows the leader-only message', async () => {
    vi.mocked(h.api.setViceLead).mockRejectedValue(new Error('only the group leader can do this'));
    const user = await openMember();
    await user.click(await screen.findByRole('button', { name: 'Đặt làm vice lead' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Chỉ trưởng nhóm làm được việc này.');
  });

  it('Vice lead sees no hidden body metrics', async () => {
    h.api = fakeApi(dong);
    vi.mocked(h.api.memberSchedules).mockResolvedValue(roster('member'));
    vi.mocked(h.api.memberDetail).mockResolvedValue({
      attendance: { done: 10, planned: 12 }, tests: [], body: [], skips: [],
      planDays: [1, 2, 4, 5, 6], ownPlan: false,
    });
    const user = await membersTab();
    await user.click(await screen.findByRole('button', { name: 'Xem hồ sơ Leo' }));
    expect(await screen.findByText('10/12 ngày · 83%')).toBeInTheDocument();
    expect(screen.queryByText('Chỉ số cơ thể')).not.toBeInTheDocument();
  });

  it('Refused level change on the leader shows the Q10 text', async () => {
    h.api = fakeApi(dong);
    vi.mocked(h.api.memberSchedules).mockResolvedValue(roster('member'));
    vi.mocked(h.api.setLevel).mockRejectedValue(new Error("the vice lead cannot change the leader's level or days"));
    const user = await membersTab();
    await user.selectOptions(await screen.findByLabelText('Level của Phi Le'), 'mid');
    expect(await screen.findByRole('alert')).toHaveTextContent('Chỉ trưởng nhóm đổi được level và lịch của trưởng nhóm.');
  });
});
