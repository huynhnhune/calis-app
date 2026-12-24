// spec: training-calendar (Daily confirmation), daily-log (Tick and skip, Completing a day), park-sessions (Location),
//       workout-assignment (Planning view)
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { dong, fakeApi, leo, phi, TODAY } from '../../test/fakeApi';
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

  it('spells out a combo with the exercise names', async () => {
    vi.mocked(h.api.myAssignment).mockResolvedValue({ ...workout, items: [{
      position: 1, section: 'main', exercise: null, combo: 'c5md', sets: 10, reps: 1, name: '5md', unit: 'round',
      parts: [{ exercise: 'pullup', reps: 5 }, { exercise: 'pushup', reps: 10 }],
    }] });
    vi.mocked(h.api.dayEntry).mockResolvedValue({ day: TODAY, mode: 'self', completedAt: null, progress: [] });
    renderWithQuery(<CalendarScreen />);
    expect(await screen.findByText('5 Pull-up + 10 Push-up')).toBeInTheDocument();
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

describe('CalendarScreen · leader shortcut', () => {
  beforeEach(() => {
    h.api = fakeApi(phi);
    vi.mocked(h.api.sessions).mockResolvedValue([park]);
    vi.mocked(h.api.myAssignment).mockResolvedValue(workout);
    vi.mocked(h.api.planOverview).mockResolvedValue([
      { day: TODAY, level: 'base', state: 'rest' }, { day: TODAY, level: 'mid', state: 'missing' }, { day: TODAY, level: 'adv', state: 'assigned' },
      { day: '2026-11-27', level: 'base', state: 'assigned' }, { day: '2026-11-27', level: 'mid', state: 'assigned' },
      { day: '2026-11-27', level: 'adv', state: 'assigned' },
    ]);
  });

  it('says which groups still need a workout that day and opens it in Giao bài', async () => {
    const user = userEvent.setup();
    renderWithQuery(<CalendarScreen />);
    const link = await screen.findByRole('link', { name: /Giao bài · hôm nay/ });
    expect(link).toHaveAttribute('href', `#assign/${TODAY}`);
    expect(await within(link).findByText('Chưa giao: Trung cấp')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^T6, 27\/11/ }));
    expect(await screen.findByRole('link', { name: /Giao bài · T6, 27\/11.*Đã giao đủ/ })).toHaveAttribute('href', '#assign/2026-11-27');
  });

  it('is only offered for the two weeks the leader can plan', async () => {
    const user = userEvent.setup();
    renderWithQuery(<CalendarScreen />);
    await screen.findByRole('link', { name: /Giao bài · hôm nay/ });
    await user.click(screen.getByRole('button', { name: 'Tuần trước' }));
    await user.click(await screen.findByRole('button', { name: /^T2, 16\/11/ }));
    expect(screen.queryByRole('link', { name: /Giao bài/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Tuần sau' }));
    await user.click(screen.getByRole('button', { name: 'Tuần sau' }));
    await user.click(screen.getByRole('button', { name: 'Tuần sau' }));
    await user.click(await screen.findByRole('button', { name: /^T2, 07\/12/ }));
    expect(await screen.findByRole('link', { name: /Giao bài · T2, 07\/12/ })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^T5, 10\/12/ }));
    expect(screen.queryByRole('link', { name: /Giao bài/ })).not.toBeInTheDocument();
  });
});

// spec: change fix-app-feedback — training-calendar (Who trains on a day, Daily confirmation, Rest-day self-training)
describe('CalendarScreen · fix-app-feedback', () => {
  const restDay = { ...leo, planDays: [2, 4] }; // TODAY is a Thursday (4); Friday (5) is a rest day

  it('Everyone resting', async () => {
    vi.mocked(h.api.roster).mockResolvedValue([
      { userId: 'leo', name: 'Leo', level: 'adv', status: 'rest', done: false },
      { userId: 'phi', name: 'Phi Le', level: 'adv', status: 'rest', done: false },
    ]);
    renderWithQuery(<CalendarScreen />);
    expect(await screen.findByText('2 nghỉ')).toBeInTheDocument();
    expect(screen.queryByText('Chưa ai xác nhận')).not.toBeInTheDocument();
  });

  it('A choice shows at once', async () => {
    const user = userEvent.setup();
    let reply = () => {};
    vi.mocked(h.api.confirmDay).mockImplementation(() => new Promise<void>((resolve) => { reply = resolve; }));
    renderWithQuery(<CalendarScreen />);
    await user.click(await screen.findByRole('button', { name: 'Nghỉ' }));
    expect(await screen.findByText('Nghỉ', { selector: 'b' })).toBeInTheDocument();
    reply();
  });

  it('Self-training on a rest day', async () => {
    const user = userEvent.setup();
    h.api = fakeApi(restDay);
    vi.mocked(h.api.today).mockReturnValue('2026-11-27');
    renderWithQuery(<CalendarScreen />);
    expect(await screen.findByRole('button', { name: 'Tự tập' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Hoàn thành buổi tự tập' })).not.toBeInTheDocument();
    expect(screen.queryByText('Ngày nghỉ theo lịch')).not.toBeInTheDocument();
    vi.mocked(h.api.dayEntry).mockResolvedValue({ day: '2026-11-27', mode: 'self', progress: [], completedAt: null });
    await user.click(screen.getByRole('button', { name: 'Tự tập' }));
    await user.click(await screen.findByRole('button', { name: 'Hoàn thành buổi tự tập' }));
    expect(h.api.completeExtraDay).toHaveBeenCalled();
    expect(screen.queryByText(/chưa giao bài/)).not.toBeInTheDocument();
  });
});

describe('CalendarScreen · vice lead shortcut', () => {
  beforeEach(() => {
    h.api = fakeApi(dong);
    vi.mocked(h.api.sessions).mockResolvedValue([park]);
    vi.mocked(h.api.myAssignment).mockResolvedValue(workout);
    vi.mocked(h.api.planOverview).mockResolvedValue([
      { day: TODAY, level: 'base', state: 'rest' }, { day: TODAY, level: 'mid', state: 'missing' }, { day: TODAY, level: 'adv', state: 'assigned' },
    ]);
  });

  it('Vice lead sees the Lịch shortcut to Giao bài', async () => {
    renderWithQuery(<CalendarScreen />);
    const link = await screen.findByRole('link', { name: /Giao bài · hôm nay/ });
    expect(link).toHaveAttribute('href', `#assign/${TODAY}`);
  });

  it('Vice lead\'s Lịch shortcut says Vice lead', async () => {
    renderWithQuery(<CalendarScreen />);
    const link = await screen.findByRole('link', { name: /Giao bài · hôm nay/ });
    expect(within(link).getByText('Vice lead')).toBeInTheDocument();
  });
});
