// spec: app-shell (A button that writes sends one request per tap) — change single-tap-save
import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, phi, TODAY } from '../../test/fakeApi';
import { renderWithQuery } from '../../test/render';
import type { Api, Assignment, Item, Lesson, Level, PlanCell, RosterRow } from '../../shared/api/types';
import { AssignScreen } from './AssignScreen';

const h = vi.hoisted(() => ({ api: null as unknown as Api }));
vi.mock('../../shared/api', () => ({ trial: false, get api() { return h.api; } }));

const MEMBERS: Array<Omit<RosterRow, 'status' | 'done'> & { days: number[] }> = [
  { userId: 'nhu', name: 'Như', level: 'base', days: [1, 3, 5] },
  { userId: 'quay', name: 'Quậy', level: 'base', days: [1, 3, 5] },
  { userId: 'minh', name: 'Minh', level: 'mid', days: [1, 2, 4, 5, 6] },
  { userId: 'dong', name: 'Đông', level: 'mid', days: [1, 2, 4, 5, 6] },
  { userId: 'leo', name: 'Leo', level: 'adv', days: [1, 2, 3, 4, 5, 6] },
];
const weekdayOf = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay();
const plus = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const NEXT7 = Array.from({ length: 7 }, (_, i) => plus(TODAY, i));

const item = (position: number, exercise: string, name: string, sets: number, reps: number, unit: Item['unit'] = 'rep'): Item =>
  ({ position, section: 'main', exercise, combo: null, sets, reps, name, unit, parts: null });
type Dated = Assignment & { day: string };
const PAST_MID: Dated = { id: 'past-mid', day: '2026-11-23', targetLevel: 'mid', targetUser: null, note: 'Tuần trước: xuống chậm 3 giây.',
  items: [item(1, 'arow', 'Australian row', 4, 8), item(2, 'pushup', 'Push-up', 4, 12)] };
const TODAY_MID: Dated = { id: 'today-mid', day: TODAY, targetLevel: 'mid', targetUser: null, note: 'Nghỉ 2 phút giữa các hiệp.',
  items: [item(1, 'pullup', 'Pull-up', 4, 6), item(2, 'dips', 'Dips', 4, 8)] };
const TODAY_ADV: Dated = { id: 'today-adv', day: TODAY, targetLevel: 'adv', targetUser: null, note: 'Giữ L-sit thẳng gối.',
  items: [{ position: 1, section: 'main', exercise: null, combo: 'c5md', sets: 10, reps: 1, name: '5md', unit: 'round',
    parts: [{ exercise: 'pullup', reps: 5 }, { exercise: 'pushup', reps: 10 }] }, item(2, 'lsit', 'L-sit', 4, 15, 's')] };
const TODAY_DONG: Dated = { id: 'today-dong', day: TODAY, targetLevel: null, targetUser: 'dong', note: 'Vai trái còn đau, bỏ dips.',
  items: [item(1, 'pullup', 'Pull-up', 3, 5), item(2, 'band_pull', 'Band pull-apart', 3, 15)] };
const LESSONS: Lesson[] = [
  { id: 'l1', name: 'Pull day A', note: 'Giữ lưng thẳng.', items: [item(1, 'pullup', 'Pull-up', 3, 8), item(2, 'pushup', 'Push-up', 3, 12)] },
  { id: 'l2', name: 'Leg day', note: 'Gối hướng theo mũi chân.', items: [item(1, 'squat', 'Squat', 4, 15), item(2, 'plank', 'Plank', 3, 45, 's')] },
];

let assigned: Dated[];
let done: string[];
const roster = (day: string): RosterRow[] => MEMBERS.map(({ days, ...m }) =>
  ({ ...m, status: days.includes(weekdayOf(day)) ? 'none' : 'rest', done: day === TODAY && done.includes(m.userId) }));
const plan = (): PlanCell[] => NEXT7.flatMap((day) => (['base', 'mid', 'adv'] as Level[]).map((level) => ({
  day, level, state: roster(day).every((r) => r.level !== level || r.status === 'rest') ? 'rest' as const
    : assigned.some((a) => a.day === day && a.targetLevel === level) ? 'assigned' as const : 'missing' as const,
})));

beforeEach(() => {
  assigned = [PAST_MID, TODAY_MID, TODAY_ADV, TODAY_DONG];
  done = [];
  h.api = fakeApi(phi);
  vi.mocked(h.api.roster).mockImplementation(async (day) => roster(day));
  vi.mocked(h.api.planOverview).mockImplementation(async () => plan());
  vi.mocked(h.api.assignmentOverview).mockImplementation(async () => assigned);
  vi.mocked(h.api.lessons).mockResolvedValue(LESSONS);
  vi.mocked(h.api.combos).mockResolvedValue([{ id: 'c5md', code: '5md', parts: [{ exercise: 'pullup', reps: 5 }, { exercise: 'pushup', reps: 10 }] }]);
  vi.mocked(h.api.exercises).mockResolvedValue([
    { id: 'pullup', name: 'Pull-up', unit: 'rep' }, { id: 'pushup', name: 'Push-up', unit: 'rep' }, { id: 'dips', name: 'Dips', unit: 'rep' },
    { id: 'arow', name: 'Australian row', unit: 'rep' }, { id: 'squat', name: 'Squat', unit: 'rep' },
    { id: 'band_pull', name: 'Band pull-apart', unit: 'rep' }, { id: 'lsit', name: 'L-sit', unit: 's' }, { id: 'plank', name: 'Plank', unit: 's' },
    { id: 'wrist', name: 'Khởi động cổ tay', unit: 'rep' },
  ]);
  vi.mocked(h.api.memberSchedules).mockResolvedValue(MEMBERS.map((m) => ({
    user_id: m.userId, name: m.name, level: m.level, days: m.days, role: 'member', own_plan: false, self_managed: false, pending_from: null,
  })));
});

const editor = () => screen.getByRole('form', { name: 'Soạn bài' });
const cell = (group: string, day: string, state: string) => screen.findByRole('button', { name: `Nhóm ${group}, ${day} · ${state}` });

async function open() {
  const user = userEvent.setup();
  renderWithQuery(<AssignScreen />);
  await screen.findByText('Nhóm Trung cấp', { selector: '.asg-item b' });
  return user;
}

describe('Double tap on Giao bài assigns once', () => {
  it('Double tap on Giao bài assigns once', async () => {
    const user = await open();
    await user.click(await cell('Trung cấp', 'T6, 27/11', 'chưa giao bài'));
    const form = editor();
    await user.selectOptions(within(form).getByLabelText('Bài tập 1'), 'pullup');
    let finish!: (id: number) => void;
    vi.mocked(h.api.assignWorkout).mockImplementation(() => new Promise<number>((r) => { finish = r; }));
    const b = within(form).getByRole('button', { name: 'Giao bài' });
    act(() => { b.click(); b.click(); });
    await act(async () => {});
    expect(h.api.assignWorkout).toHaveBeenCalledTimes(1);
    finish(1);
    await act(async () => {});
    expect(h.api.assignWorkout).toHaveBeenCalledTimes(1);
  });
});

describe('Double tap on Lưu saves the lesson once', () => {
  it('Double tap on Lưu saves the lesson once', async () => {
    const user = await open();
    await user.click(await cell('Trung cấp', 'T6, 27/11', 'chưa giao bài'));
    const form = editor();
    await user.selectOptions(within(form).getByLabelText('Giáo án hoặc bài đã giao'), 'today-mid');
    await user.click(within(form).getByRole('button', { name: 'Lưu bài này thành giáo án' }));
    await user.type(within(form).getByLabelText('Tên giáo án'), 'Pull day B');
    let finish!: (id: string) => void;
    vi.mocked(h.api.saveLesson).mockImplementation(() => new Promise<string>((r) => { finish = r; }));
    const b = within(form).getByRole('button', { name: 'Lưu' });
    act(() => { b.click(); b.click(); });
    await act(async () => {});
    expect(h.api.saveLesson).toHaveBeenCalledTimes(1);
    finish('l-new');
    await act(async () => {});
    expect(h.api.saveLesson).toHaveBeenCalledTimes(1);
  });
});

describe('Double tap on Nhân bản copies the lesson once', () => {
  it('Double tap on Nhân bản copies the lesson once', async () => {
    const user = userEvent.setup();
    renderWithQuery(<AssignScreen />);
    await user.click(await screen.findByRole('tab', { name: 'Thư viện' }));
    await user.click(await screen.findByRole('button', { name: 'Mở thư viện giáo án' }));
    const b = (await screen.findAllByRole('button', { name: 'Nhân bản' }))[0]!;
    let finish!: (id: string) => void;
    vi.mocked(h.api.duplicateLesson).mockImplementation(() => new Promise<string>((r) => { finish = r; }));
    act(() => { b.click(); b.click(); });
    await act(async () => {});
    expect(h.api.duplicateLesson).toHaveBeenCalledTimes(1);
    finish('l-copy');
    await act(async () => {});
    expect(h.api.duplicateLesson).toHaveBeenCalledTimes(1);
  });
});

describe('Double tap on Lưu giáo án saves once', () => {
  it('Double tap on Lưu giáo án saves once', async () => {
    const user = userEvent.setup();
    renderWithQuery(<AssignScreen />);
    await user.click(await screen.findByRole('tab', { name: 'Thư viện' }));
    await user.click(await screen.findByRole('button', { name: 'Mở thư viện giáo án' }));
    await user.click(await screen.findByRole('button', { name: '+ Soạn giáo án' }));
    await user.type(screen.getByLabelText('Tên giáo án'), 'Pull day B');
    await screen.findAllByRole('option', { name: 'Pull-up' });
    await user.selectOptions(screen.getByLabelText('Bài 1'), 'pullup');
    let finish!: (id: string) => void;
    vi.mocked(h.api.saveLesson).mockImplementation(() => new Promise<string>((r) => { finish = r; }));
    const b = screen.getByRole('button', { name: 'Lưu giáo án' });
    act(() => { b.click(); b.click(); });
    await act(async () => {});
    expect(h.api.saveLesson).toHaveBeenCalledTimes(1);
    finish('l-new');
    await act(async () => {});
    expect(h.api.saveLesson).toHaveBeenCalledTimes(1);
  });
});

describe('Double tap on Lưu combo saves once', () => {
  it('Double tap on Lưu combo saves once', async () => {
    const user = userEvent.setup();
    renderWithQuery(<AssignScreen />);
    await user.click(await screen.findByRole('tab', { name: 'Thư viện' }));
    await user.click(await screen.findByRole('button', { name: '+ Tạo combo' }));
    await user.type(screen.getByLabelText('Mã combo'), '5md');
    await screen.findAllByRole('option', { name: 'Pull-up' });
    await user.selectOptions(screen.getByLabelText('Bài trong vòng 1'), 'pullup');
    await user.clear(screen.getByLabelText('Số rep 1'));
    await user.type(screen.getByLabelText('Số rep 1'), '5');
    await user.click(screen.getByRole('button', { name: '+ Thêm bài vào vòng' }));
    await user.selectOptions(screen.getByLabelText('Bài trong vòng 2'), 'pushup');
    await user.clear(screen.getByLabelText('Số rep 2'));
    await user.type(screen.getByLabelText('Số rep 2'), '10');
    let finish!: (id: string) => void;
    vi.mocked(h.api.saveCombo).mockImplementation(() => new Promise<string>((r) => { finish = r; }));
    const b = screen.getByRole('button', { name: 'Lưu combo' });
    act(() => { b.click(); b.click(); });
    await act(async () => {});
    expect(h.api.saveCombo).toHaveBeenCalledTimes(1);
    finish('c-new');
    await act(async () => {});
    expect(h.api.saveCombo).toHaveBeenCalledTimes(1);
  });
});
