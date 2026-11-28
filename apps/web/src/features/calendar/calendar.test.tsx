// spec: training-calendar (Daily confirmation), daily-log (Tick and skip, Completing a day), park-sessions (Location)
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, TODAY } from '../../test/fakeApi';
import { renderWithQuery } from '../../test/render';
import type { Api, Assignment, Session } from '../../shared/api/types';
import { CalendarScreen } from './CalendarScreen';

const h = vi.hoisted(() => ({ api: null as unknown as Api }));
vi.mock('../../shared/api', () => ({ get api() { return h.api; } }));

const park: Session = {
  id: 's1', day: TODAY, startTime: '18:00', title: 'Buổi tập chung', plan: null, place: null, kind: 'fixed',
  cancelledReason: null, going: [{ userId: 'phi', name: 'Phi Le' }], myAnswer: null, checkedIn: false,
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

describe('CalendarScreen', () => {
  it('asks how you train when today is not confirmed', async () => {
    renderWithQuery(<CalendarScreen />);
    expect(await screen.findByText('18:00 · Tập chung')).toBeInTheDocument();
    for (const name of ['Tập ở công viên', 'Tự tập', 'Nghỉ']) expect(screen.getByRole('button', { name })).toBeInTheDocument();
    expect(screen.queryByText(/Lê Văn Tám/)).not.toBeInTheDocument();
  });

  it('confirming self-training shows the workout', async () => {
    const user = userEvent.setup();
    renderWithQuery(<CalendarScreen />);
    vi.mocked(h.api.dayEntry).mockResolvedValue({ day: TODAY, mode: 'self', progress: [], completedAt: null });
    await user.click(await screen.findByRole('button', { name: 'Tự tập' }));
    expect(h.api.confirmDay).toHaveBeenCalledWith(TODAY, 'self');
    expect(await screen.findByText('Pull-up')).toBeInTheDocument();
    expect(screen.getByText('3 × 45s')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Hoàn thành · 0/2' })).toBeDisabled();
  });

  it('skipping an exercise needs a reason', async () => {
    const user = userEvent.setup();
    vi.mocked(h.api.dayEntry).mockResolvedValue({ day: TODAY, mode: 'self', progress: [], completedAt: null });
    renderWithQuery(<CalendarScreen />);
    await user.click((await screen.findAllByRole('button', { name: /Bỏ qua/ }))[1]!);
    const save = screen.getByRole('button', { name: 'Lưu lý do' });
    expect(save).toBeDisabled();
    await user.type(screen.getByLabelText('Lý do bỏ qua'), 'Đau gối');
    await user.click(save);
    expect(h.api.skip).toHaveBeenCalledWith(1, 'Đau gối');
  });

  it('completes the day once every exercise is handled', async () => {
    const user = userEvent.setup();
    vi.mocked(h.api.dayEntry).mockResolvedValue({
      day: TODAY, mode: 'self', completedAt: null,
      progress: [{ done: true, skip: null }, { done: false, skip: 'Đau vai' }],
    });
    renderWithQuery(<CalendarScreen />);
    await user.click(await screen.findByRole('button', { name: 'Hoàn thành (bỏ qua 1 bài)' }));
    await waitFor(() => expect(h.api.completeDay).toHaveBeenCalled());
  });
});
