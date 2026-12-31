// spec: app-shell (A button that writes sends one request per tap) — change single-tap-save
import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, leo, TODAY } from '../../test/fakeApi';
import { renderWithQuery } from '../../test/render';
import type { Api, Assignment, Session } from '../../shared/api/types';
import { CalendarScreen } from './CalendarScreen';

const h = vi.hoisted(() => ({ api: null as unknown as Api }));
vi.mock('../../shared/api', () => ({ get api() { return h.api; } }));

const park: Session = {
  id: 's1', day: TODAY, startTime: '18:00', title: 'Buổi tập chung', plan: null, place: null, kind: 'fixed',
  cancelledReason: null, going: [{ userId: 'phi', name: 'Phi Le' }], myAnswer: true, checkedIn: false,
};
const workout: Assignment = {
  id: 'a1', targetLevel: 'adv', targetUser: null, note: 'Xuống chậm 3 giây',
  items: [
    { position: 1, section: 'main', exercise: 'pullup', combo: null, sets: 4, reps: 6, name: 'Pull-up', unit: 'rep', parts: null },
    { position: 2, section: 'main', exercise: 'plank', combo: null, sets: 3, reps: 45, name: 'Plank', unit: 's', parts: null },
  ],
};

beforeEach(() => {
  h.api = fakeApi();
  vi.mocked(h.api.sessions).mockResolvedValue([park]);
  vi.mocked(h.api.myAssignment).mockResolvedValue(workout);
});

describe('CalendarScreen · single tap', () => {
  it('Double tap on Hoàn thành buổi tự tập completes once', async () => {
    const user = userEvent.setup();
    h.api = fakeApi({ ...leo, planDays: [2, 4] });
    vi.mocked(h.api.today).mockReturnValue('2026-11-27');
    vi.mocked(h.api.sessions).mockResolvedValue([]);
    vi.mocked(h.api.dayEntry).mockResolvedValue({ day: '2026-11-27', mode: 'self', progress: [], completedAt: null });
    renderWithQuery(<CalendarScreen />);
    await user.click(await screen.findByRole('button', { name: 'Tự tập' }));
    const b = await screen.findByRole('button', { name: 'Hoàn thành buổi tự tập' });
    let finish!: () => void;
    vi.mocked(h.api.completeExtraDay).mockImplementation(() => new Promise<void>((r) => { finish = r; }));
    act(() => { b.click(); b.click(); });
    await act(async () => {});
    expect(h.api.completeExtraDay).toHaveBeenCalledTimes(1);
    finish();
    await act(async () => {});
    expect(h.api.completeExtraDay).toHaveBeenCalledTimes(1);
  });

  it('Double tap on Check-in khi đến công viên checks in once', async () => {
    vi.mocked(h.api.dayEntry).mockResolvedValue({ day: TODAY, mode: 'park', progress: [], completedAt: null });
    renderWithQuery(<CalendarScreen />);
    const b = await screen.findByRole('button', { name: 'Check-in khi đến công viên' });
    let finish!: () => void;
    vi.mocked(h.api.checkIn).mockImplementation(() => new Promise<void>((r) => { finish = r; }));
    act(() => { b.click(); b.click(); });
    await act(async () => {});
    expect(h.api.checkIn).toHaveBeenCalledTimes(1);
    finish();
    await act(async () => {});
    expect(h.api.checkIn).toHaveBeenCalledTimes(1);
  });

  it('Ticking two different exercises sends both', async () => {
    vi.mocked(h.api.dayEntry).mockResolvedValue({ day: TODAY, mode: 'self', progress: [], completedAt: null });
    renderWithQuery(<CalendarScreen />);
    await screen.findByText('Pull-up');
    const first = screen.getByLabelText('Đã tập Pull-up');
    const second = screen.getByLabelText('Đã tập Plank');
    act(() => { first.click(); second.click(); });
    await act(async () => {});
    expect(h.api.tick).toHaveBeenCalledTimes(2);
    expect(vi.mocked(h.api.tick).mock.calls).toEqual([[0, true], [1, true]]);
  });

  it('Ticking, unticking and ticking again sends all three', async () => {
    vi.mocked(h.api.dayEntry).mockResolvedValue({ day: TODAY, mode: 'self', progress: [], completedAt: null });
    renderWithQuery(<CalendarScreen />);
    await screen.findByText('Pull-up');
    const box = screen.getByLabelText('Đã tập Pull-up');
    vi.mocked(h.api.tick).mockImplementation(() => new Promise<void>(() => {}));
    act(() => { box.click(); });
    await act(async () => {});
    act(() => { box.click(); });
    await act(async () => {});
    act(() => { box.click(); });
    await act(async () => {});
    expect(h.api.tick).toHaveBeenCalledTimes(3);
    expect(vi.mocked(h.api.tick).mock.calls).toEqual([[0, true], [0, false], [0, true]]);
  });
});
