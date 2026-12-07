// spec: workout-assignment (Assign to a level or a person, Assign many days at once, Resting members do not receive
//       workouts, Planning view, Only the leader assigns). Editing re-assigns the same target and day, which replaces
//       the workout ("Assign many days at once"); how the editor behaves is in docs/ui-spec.md (Giao bài).
import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, phi, TODAY } from '../../test/fakeApi';
import { renderWithQuery } from '../../test/render';
import type { Api, Assignment, Item, Lesson, Level, PlanCell, RosterRow } from '../../shared/api/types';
import { AssignScreen } from './AssignScreen';

const h = vi.hoisted(() => ({ api: null as unknown as Api }));
vi.mock('../../shared/api', () => ({ get api() { return h.api; } }));

// A small group where every name, workout and note is different, so a test can only pass on the right one.
// TODAY is Thursday 26/11. Nền tảng trains Mon/Wed/Fri, Trung cấp Mon/Tue/Thu/Fri/Sat, Leo every day but Sunday.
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
  ]);
  vi.mocked(h.api.memberSchedules).mockResolvedValue(MEMBERS.map((m) => ({
    user_id: m.userId, name: m.name, level: m.level, days: m.days, own_plan: false, self_managed: false, pending_from: null,
  })));
});

const editor = () => screen.getByRole('form', { name: 'Soạn bài' });
const dayCard = () => screen.getByRole('region', { name: 'Bài trong ngày' });
const cell = (group: string, day: string, state: string) => screen.findByRole('button', { name: `Nhóm ${group}, ${day} · ${state}` });
const entry = (name: string) => screen.getByRole('button', { name: `Sửa bài của ${name}` }).closest('.asg-item') as HTMLElement;
const rows = () => within(editor()).getAllByRole('combobox', { name: /^Bài tập \d/ }).map((select) => (select as HTMLSelectElement).value);

async function open() {
  const user = userEvent.setup();
  renderWithQuery(<AssignScreen />);
  await screen.findByRole('button', { name: 'Sửa bài của Nhóm Trung cấp' });
  return user;
}

describe('AssignScreen · planning', () => {
  it('is only for the leader', async () => {
    h.api = fakeApi();
    renderWithQuery(<AssignScreen />);
    expect(await screen.findByText('Chỉ trưởng nhóm giao bài.')).toBeInTheDocument();
  });

  it('counts the days that still need a workout and shows rest days as locked', async () => {
    await open();
    expect(await screen.findByText('Còn 5 ngày chưa giao')).toBeInTheDocument();
    expect(await cell('Trung cấp', 'CN, 29/11', 'nghỉ')).toBeDisabled();
    expect(await cell('Nền tảng', 'T5, 26/11', 'nghỉ')).toBeDisabled();
  });

  it('opens no editor until the leader starts a workout', async () => {
    await open();
    expect(screen.queryByRole('form', { name: 'Soạn bài' })).not.toBeInTheDocument();
    expect(within(dayCard()).getByRole('heading', { name: 'Hôm nay' })).toBeInTheDocument();
  });

  it("shows today's progress per workout and who rests", async () => {
    done = ['minh'];
    await open();
    expect(within(dayCard()).getByText('3 người tập · nghỉ: Như, Quậy')).toBeInTheDocument();
    expect(within(entry('Nhóm Trung cấp')).getByText('1/1 xong')).toBeInTheDocument(); // Minh; Đông has a workout of his own
    expect(within(entry('Đông')).getByText('· bài riêng')).toBeInTheDocument();
    expect(within(entry('Đông')).getByText('0/1 xong')).toBeInTheDocument();
    expect(within(entry('Nhóm Nâng cao')).getByText('0/1 xong')).toBeInTheDocument();
  });

  it('a personal workout for someone resting that day says so instead of a count', async () => {
    assigned.push({ id: 'today-quay', day: TODAY, targetLevel: null, targetUser: 'quay', note: null, items: [item(1, 'squat', 'Squat', 2, 10)] });
    await open();
    expect(within(entry('Quậy')).getByText('· bài riêng · nghỉ ngày này')).toBeInTheDocument();
    expect(within(entry('Quậy')).queryByText(/xong$/)).not.toBeInTheDocument();
  });

  it('a day when everyone rests offers nothing to assign', async () => {
    const user = await open();
    await user.click(screen.getByRole('button', { name: 'CN, 29/11' }));
    expect(within(dayCard()).getByText('Cả nhóm nghỉ')).toBeInTheDocument();
    expect(within(dayCard()).queryByRole('button', { name: '+ Giao bài' })).not.toBeInTheDocument();
  });
});

describe('AssignScreen · new workout', () => {
  it('a "+" cell opens that group and day, filled with its last workout, and assigns it in one tap', async () => {
    const user = await open();
    await user.click(await cell('Trung cấp', 'T6, 27/11', 'chưa giao bài'));
    const form = editor();
    expect(within(form).getByRole('heading', { name: 'Bài mới' })).toBeInTheDocument();
    expect(within(form).getByLabelText('Giao cho')).toHaveValue('level:mid');
    expect(within(form).getByText('Đang dùng bài đã giao T5, 26/11, sửa nếu cần.')).toBeInTheDocument();
    expect(rows()).toEqual(['pullup', 'dips']);
    expect(within(form).getByText('T6 27/11')).toBeInTheDocument();
    await user.click(within(form).getByRole('button', { name: 'Giao bài' }));
    expect(h.api.assignWorkout).toHaveBeenCalledWith({ level: 'mid', user: null }, ['2026-11-27'], [
      { section: 'main', exercise: 'pullup', combo: null, sets: 4, reps: 6 },
      { section: 'main', exercise: 'dips', combo: null, sets: 4, reps: 8 },
    ], 'Nghỉ 2 phút giữa các hiệp.');
    expect(await within(dayCard()).findByText('Đã giao bài cho Nhóm Trung cấp · T6, 27/11.')).toBeInTheDocument();
    expect(within(dayCard()).getByRole('heading', { name: 'T6, 27/11' })).toBeInTheDocument();
    expect(screen.queryByRole('form', { name: 'Soạn bài' })).not.toBeInTheDocument();
  });

  it('a group with no earlier workout starts empty and explains why it cannot be assigned yet', async () => {
    const user = await open();
    await user.click(await cell('Nền tảng', 'T6, 27/11', 'chưa giao bài'));
    const form = editor();
    expect(within(form).queryByText(/^Đang dùng/)).not.toBeInTheDocument();
    expect(within(form).getByText('Chọn ít nhất một bài.')).toBeInTheDocument();
    expect(within(form).getByRole('button', { name: 'Giao bài' })).toBeDisabled();
    await user.selectOptions(within(form).getByLabelText('Bài tập 1'), 'squat');
    expect(within(form).queryByText('Chọn ít nhất một bài.')).not.toBeInTheDocument();
    await user.click(within(form).getByRole('button', { name: 'Giao bài' }));
    expect(h.api.assignWorkout).toHaveBeenCalledWith({ level: 'base', user: null }, ['2026-11-27'],
      [{ section: 'main', exercise: 'squat', combo: null, sets: 3, reps: 10 }], '');
  });

  it('"+ Giao bài" suggests a group that trains that day', async () => {
    const user = await open();
    await user.click(within(dayCard()).getByRole('button', { name: '+ Giao bài' }));
    expect(within(editor()).getByLabelText('Giao cho')).toHaveValue('level:mid');
    expect(within(editor()).getByText('Đang dùng bài đã giao T2, 23/11, sửa nếu cần.')).toBeInTheDocument();
  });

  it('a target that rests on the chosen day says why and lets the leader pick another day', async () => {
    const user = await open();
    await user.click(within(dayCard()).getByRole('button', { name: '+ Giao bài' }));
    const form = editor();
    await user.selectOptions(within(form).getByLabelText('Giao cho'), 'level:base');
    expect(within(form).getByText('Nhóm Nền tảng nghỉ vào ngày đã chọn, chọn ngày khác.')).toBeInTheDocument();
    expect(within(form).getByRole('button', { name: 'Giao bài' })).toBeDisabled();
    await user.click(within(form).getByRole('button', { name: 'Chọn ngày' }));
    await user.click(within(form).getByRole('button', { name: 'T6 27/11' }));
    await user.click(within(form).getByRole('button', { name: 'Giao bài' }));
    expect(h.api.assignWorkout).toHaveBeenCalledWith({ level: 'base', user: null }, ['2026-11-27'], expect.any(Array), expect.any(String));
  });

  it('more days: the 7-day chip picks every training day, rest days are locked and replaced days are named', async () => {
    vi.mocked(h.api.assignWorkout).mockResolvedValue(4);
    const user = await open();
    await user.click(await cell('Trung cấp', 'T6, 27/11', 'chưa giao bài'));
    const form = editor();
    await user.click(within(form).getByRole('button', { name: '+ Giao thêm ngày khác' }));
    await user.click(within(form).getByRole('button', { name: 'Mọi ngày tập 7 ngày tới' }));
    expect(within(form).getByRole('button', { name: 'Giao bài cho 5 ngày' })).toBeEnabled();
    expect(within(form).getByRole('button', { name: 'CN 29/11 · nghỉ' })).toBeDisabled();
    expect(within(form).getByText('Nay 26/11 đã có bài, bài mới sẽ thay bài cũ.')).toBeInTheDocument();
    await user.click(within(form).getByRole('button', { name: 'T5 26/11 · có bài' }));
    expect(within(form).queryByText(/đã có bài, bài mới sẽ thay/)).not.toBeInTheDocument();
    await user.click(within(form).getByRole('button', { name: 'Giao bài cho 4 ngày' }));
    expect(h.api.assignWorkout).toHaveBeenCalledWith({ level: 'mid', user: null },
      ['2026-11-27', '2026-11-28', '2026-11-30', '2026-12-01'], expect.any(Array), 'Nghỉ 2 phút giữa các hiệp.');
    expect(await within(dayCard()).findByText('Đã giao bài cho Nhóm Trung cấp · 4 ngày.')).toBeInTheDocument();
  });

  it('sets and reps must be whole numbers above zero, and at least one exercise is needed', async () => {
    const user = await open();
    await user.click(await cell('Trung cấp', 'T6, 27/11', 'chưa giao bài'));
    const form = editor();
    const sets = within(form).getAllByLabelText('Số hiệp')[0]!;
    const blocked = 'Số hiệp, số rep hoặc giây phải là số nguyên lớn hơn 0.';
    await user.clear(sets);
    expect(within(form).getByText(blocked)).toBeInTheDocument();
    fireEvent.change(sets, { target: { value: '2.5' } });
    expect(within(form).getByText(blocked)).toBeInTheDocument();
    expect(within(form).getByRole('button', { name: 'Giao bài' })).toBeDisabled();
    await user.clear(sets);
    await user.type(sets, '3');
    expect(within(form).queryByText(blocked)).not.toBeInTheDocument();
    await user.click(within(form).getByRole('button', { name: 'Xóa dòng 2' }));
    await user.click(within(form).getByRole('button', { name: 'Xóa dòng 1' }));
    expect(within(form).getByText('Chọn ít nhất một bài.')).toBeInTheDocument();
    await user.click(within(form).getByRole('button', { name: '+ Thêm bài' }));
    expect(rows()).toEqual(['']);
    expect(within(form).getByRole('button', { name: 'Giao bài' })).toBeDisabled();
  });

  it('a combo row counts rounds and has no rep field', async () => {
    const user = await open();
    await user.click(await cell('Trung cấp', 'T6, 27/11', 'chưa giao bài'));
    const form = editor();
    await user.selectOptions(within(form).getByLabelText('Bài tập 1'), 'combo:c5md');
    expect(within(form).getByLabelText('Số vòng')).toHaveValue(4);
    expect(within(form).getAllByLabelText('Số rep')).toHaveLength(1);
    await user.click(within(form).getByRole('button', { name: 'Giao bài' }));
    expect(h.api.assignWorkout).toHaveBeenCalledWith({ level: 'mid', user: null }, ['2026-11-27'], [
      expect.objectContaining({ exercise: null, combo: 'c5md', sets: 4 }),
      { section: 'main', exercise: 'dips', combo: null, sets: 4, reps: 8 },
    ], 'Nghỉ 2 phút giữa các hiệp.');
  });

  it('copying a lesson or an earlier workout replaces the rows and says where they came from', async () => {
    const user = await open();
    await user.click(await cell('Trung cấp', 'T6, 27/11', 'chưa giao bài'));
    const form = editor();
    const copy = within(form).getByLabelText('Giáo án hoặc bài đã giao');
    await user.selectOptions(copy, 'ls:l2');
    expect(rows()).toEqual(['squat', 'plank']);
    expect(within(form).getByLabelText('Ghi chú cho người tập')).toHaveValue('Gối hướng theo mũi chân.');
    expect(within(form).getByText('Đang dùng giáo án Leg day, sửa nếu cần.')).toBeInTheDocument();
    await user.selectOptions(copy, 'past-mid');
    expect(rows()).toEqual(['arow', 'pushup']);
    expect(within(form).getByText('Đang dùng bài của Nhóm Trung cấp · T2, 23/11, sửa nếu cần.')).toBeInTheDocument();
  });

  it('lists each earlier workout once, newest first', async () => {
    assigned.push({ ...TODAY_MID, id: 'copy-of-mid', day: '2026-11-24' });
    const user = await open();
    await user.click(await cell('Trung cấp', 'T6, 27/11', 'chưa giao bài'));
    const group = editor().querySelector('optgroup[label="Bài đã giao gần đây"]')!;
    expect([...group.querySelectorAll('option')].map((o) => o.value)).toEqual(['today-mid', 'today-adv', 'today-dong', 'past-mid']);
  });

  it('saving the rows as a lesson needs a name the library does not have yet', async () => {
    const user = await open();
    await user.click(await cell('Trung cấp', 'T6, 27/11', 'chưa giao bài'));
    const form = editor();
    await user.click(within(form).getByRole('button', { name: 'Lưu bài này thành giáo án' }));
    const name = within(form).getByLabelText('Tên giáo án');
    await user.type(name, 'pull DAY a');
    expect(within(form).getByText('Thư viện đã có giáo án tên này.')).toBeInTheDocument();
    expect(within(form).getByRole('button', { name: 'Lưu' })).toBeDisabled();
    await user.clear(name);
    await user.type(name, 'Pull day C');
    await user.click(within(form).getByRole('button', { name: 'Lưu' }));
    expect(h.api.saveLesson).toHaveBeenCalledWith(null, 'Pull day C', 'Nghỉ 2 phút giữa các hiệp.', [
      { section: 'main', exercise: 'pullup', combo: null, sets: 4, reps: 6 },
      { section: 'main', exercise: 'dips', combo: null, sets: 4, reps: 8 },
    ]);
    expect(await within(form).findByText('Đã lưu giáo án Pull day C.')).toBeInTheDocument();
  });

  it('Enter in the lesson name saves the lesson and does not assign the workout', async () => {
    const user = await open();
    await user.click(await cell('Trung cấp', 'T6, 27/11', 'chưa giao bài'));
    const form = editor();
    await user.click(within(form).getByRole('button', { name: 'Lưu bài này thành giáo án' }));
    await user.type(within(form).getByLabelText('Tên giáo án'), 'Pull day B{Enter}');
    expect(h.api.saveLesson).toHaveBeenCalledWith(null, 'Pull day B', 'Nghỉ 2 phút giữa các hiệp.', expect.any(Array));
    expect(h.api.assignWorkout).not.toHaveBeenCalled();
    expect(await within(form).findByText('Đã lưu giáo án Pull day B.')).toBeInTheDocument();
  });

  it('shows server errors in the editor', async () => {
    vi.mocked(h.api.assignWorkout).mockRejectedValue(new Error('nobody trains on the selected days'));
    const user = await open();
    await user.click(await cell('Trung cấp', 'T6, 27/11', 'chưa giao bài'));
    await user.click(within(editor()).getByRole('button', { name: 'Giao bài' }));
    expect(await within(editor()).findByText('Không ai tập vào ngày đã chọn.')).toBeInTheDocument();
  });
});

describe('AssignScreen · editing', () => {
  it('a ✓ cell edits that workout and saves it for the same day', async () => {
    const user = await open();
    await user.click(await cell('Trung cấp', 'T5, 26/11', 'đã giao bài'));
    const form = editor();
    expect(within(form).getByRole('heading', { name: 'Sửa bài' })).toBeInTheDocument();
    expect(within(form).getByLabelText('Ghi chú cho người tập')).toHaveValue('Nghỉ 2 phút giữa các hiệp.');
    const sets = within(form).getAllByLabelText('Số hiệp')[0]!;
    await user.clear(sets);
    await user.type(sets, '5');
    await user.click(within(form).getByRole('button', { name: 'Lưu thay đổi' }));
    expect(h.api.assignWorkout).toHaveBeenCalledWith({ level: 'mid', user: null }, [TODAY], [
      { section: 'main', exercise: 'pullup', combo: null, sets: 5, reps: 6 },
      { section: 'main', exercise: 'dips', combo: null, sets: 4, reps: 8 },
    ], 'Nghỉ 2 phút giữa các hiệp.');
    expect(await within(dayCard()).findByText('Đã lưu bài của Nhóm Trung cấp.')).toBeInTheDocument();
  });

  it('"Sửa" opens a personal workout with its own note', async () => {
    const user = await open();
    await user.click(screen.getByRole('button', { name: 'Sửa bài của Đông' }));
    const form = editor();
    expect(within(form).getByLabelText('Giao cho')).toHaveValue('member:dong');
    expect(within(form).getByText('Bài riêng thay bài của nhóm level người này trong ngày.')).toBeInTheDocument();
    expect(within(form).getByLabelText('Ghi chú cho người tập')).toHaveValue('Vai trái còn đau, bỏ dips.');
    expect(within(form).getByRole('button', { name: 'Lưu thay đổi' })).toBeEnabled();
  });

  it('giving the workout to someone else makes a new one and keeps the original', async () => {
    const user = await open();
    await user.click(screen.getByRole('button', { name: 'Sửa bài của Nhóm Trung cấp' }));
    const form = editor();
    await user.selectOptions(within(form).getByLabelText('Giao cho'), 'level:adv');
    expect(within(form).getByRole('heading', { name: 'Bài mới' })).toBeInTheDocument();
    expect(within(form).getByText('Bài của Nhóm Trung cấp vẫn giữ nguyên; đây sẽ là bài mới cho Nhóm Nâng cao.')).toBeInTheDocument();
    expect(within(form).getByText('Nay 26/11 đã có bài, bài mới sẽ thay bài cũ.')).toBeInTheDocument();
    expect(within(form).getByRole('button', { name: 'Giao bài' })).toBeEnabled();
  });

  it('deleting asks first, and deleting the workout being edited closes the editor', async () => {
    const user = await open();
    await user.click(screen.getByRole('button', { name: 'Sửa bài của Nhóm Trung cấp' }));
    await user.click(screen.getByRole('button', { name: 'Xóa bài của Nhóm Trung cấp' }));
    expect(h.api.deleteAssignment).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Xác nhận xóa' }));
    expect(h.api.deleteAssignment).toHaveBeenCalledWith('today-mid');
    expect(await within(dayCard()).findByText('Đã xóa bài.')).toBeInTheDocument();
    expect(screen.queryByRole('form', { name: 'Soạn bài' })).not.toBeInTheDocument();
  });

  it('deleting another workout while writing one confirms it in the day card and keeps the editor', async () => {
    const user = await open();
    await user.click(screen.getByRole('button', { name: 'Sửa bài của Nhóm Trung cấp' }));
    await user.click(screen.getByRole('button', { name: 'Xóa bài của Nhóm Nâng cao' }));
    await user.click(screen.getByRole('button', { name: 'Xác nhận xóa' }));
    expect(h.api.deleteAssignment).toHaveBeenCalledWith('today-adv');
    expect(await within(dayCard()).findByText('Đã xóa bài.')).toBeInTheDocument();
    expect(within(editor()).getByRole('heading', { name: 'Sửa bài' })).toBeInTheDocument();
    expect(within(editor()).queryByRole('status')).not.toBeInTheDocument();
  });

  it('opening another workout over unsaved changes asks before dropping them', async () => {
    const user = await open();
    await user.click(screen.getByRole('button', { name: 'Sửa bài của Nhóm Trung cấp' }));
    await user.type(within(editor()).getByLabelText('Ghi chú cho người tập'), ' Thêm 1 hiệp.');
    await user.click(await cell('Nền tảng', 'T6, 27/11', 'chưa giao bài'));
    const dialog = await screen.findByRole('dialog', { name: 'Bỏ bài đang soạn?' });
    await user.click(within(dialog).getByRole('button', { name: 'Hủy' }));
    expect(within(editor()).getByLabelText('Ghi chú cho người tập')).toHaveValue('Nghỉ 2 phút giữa các hiệp. Thêm 1 hiệp.');
    await user.click(await cell('Nền tảng', 'T6, 27/11', 'chưa giao bài'));
    await user.click(within(await screen.findByRole('dialog', { name: 'Bỏ bài đang soạn?' })).getByRole('button', { name: 'Bỏ bài này' }));
    expect(within(editor()).getByLabelText('Giao cho')).toHaveValue('level:base');
  });

  it('switching between untouched workouts does not ask', async () => {
    const user = await open();
    await user.click(await cell('Trung cấp', 'T6, 27/11', 'chưa giao bài'));
    await user.click(await cell('Nâng cao', 'T7, 28/11', 'chưa giao bài'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(within(editor()).getByLabelText('Giao cho')).toHaveValue('level:adv');
  });

  it('looking at another day keeps the workout being written and its day', async () => {
    const user = await open();
    await user.click(await cell('Trung cấp', 'T6, 27/11', 'chưa giao bài'));
    await user.click(screen.getByRole('button', { name: 'T7, 28/11' }));
    expect(within(dayCard()).getByRole('heading', { name: 'T7, 28/11' })).toBeInTheDocument();
    expect(within(editor()).getByText('T6 27/11')).toBeInTheDocument();
    await user.click(within(editor()).getByRole('button', { name: 'Giao bài' }));
    expect(h.api.assignWorkout).toHaveBeenCalledWith({ level: 'mid', user: null }, ['2026-11-27'], expect.any(Array), expect.any(String));
  });
});

describe('AssignScreen · from the other tabs', () => {
  it('"Giao bài riêng" starts from what the member’s group does that day', async () => {
    const user = await open();
    await user.click(screen.getByRole('tab', { name: 'Thành viên' }));
    await user.click(await screen.findByRole('button', { name: 'Xem hồ sơ Minh' }));
    await user.click(await screen.findByRole('button', { name: 'Giao bài riêng' }));
    const form = await screen.findByRole('form', { name: 'Soạn bài' });
    expect(within(form).getByLabelText('Giao cho')).toHaveValue('member:minh');
    expect(within(form).getByText('Đang dùng bài của Nhóm Trung cấp hôm nay, sửa nếu cần.')).toBeInTheDocument();
    expect(rows()).toEqual(['pullup', 'dips']);
  });

  it('"Giao bài riêng" for someone who already has one opens it for editing', async () => {
    const user = await open();
    await user.click(screen.getByRole('tab', { name: 'Thành viên' }));
    await user.click(await screen.findByRole('button', { name: 'Xem hồ sơ Đông' }));
    await user.click(await screen.findByRole('button', { name: 'Giao bài riêng' }));
    const form = await screen.findByRole('form', { name: 'Soạn bài' });
    expect(within(form).getByRole('heading', { name: 'Sửa bài' })).toBeInTheDocument();
    expect(rows()).toEqual(['pullup', 'band_pull']);
  });

  it('"Giao bài riêng" for someone resting today moves to their next training day', async () => {
    const user = await open();
    await user.click(screen.getByRole('tab', { name: 'Thành viên' }));
    await user.click(await screen.findByRole('button', { name: 'Xem hồ sơ Như' }));
    await user.click(await screen.findByRole('button', { name: 'Giao bài riêng' }));
    const form = await screen.findByRole('form', { name: 'Soạn bài' });
    expect(within(form).getByText('T6 27/11')).toBeInTheDocument();
    expect(within(form).getByRole('button', { name: 'Giao bài' })).toBeDisabled(); // nothing to copy yet
  });

  it('"Giao bài này" in the library fills the first group and day that still need a workout', async () => {
    const user = await open();
    await user.click(screen.getByRole('tab', { name: 'Thư viện' }));
    await user.click(await screen.findByRole('button', { name: 'Mở thư viện giáo án' }));
    await user.click((await screen.findAllByRole('button', { name: 'Giao bài này' }))[1]!);
    const form = await screen.findByRole('form', { name: 'Soạn bài' });
    expect(within(form).getByText('Đang dùng giáo án Leg day, sửa nếu cần.')).toBeInTheDocument();
    expect(within(form).getByLabelText('Giao cho')).toHaveValue('level:base');
    expect(within(form).getByText('T6 27/11')).toBeInTheDocument();
    expect(rows()).toEqual(['squat', 'plank']);
  });
});

/** The app's bottom navigation, cut down to Giao bài and one other screen. */
function Screens() {
  const [away, setAway] = useState(false);
  return <>
    <button type="button" onClick={() => setAway(!away)}>{away ? 'Về Giao bài' : 'Sang Lịch'}</button>
    {!away && <AssignScreen />}
  </>;
}

describe('AssignScreen · coming back', () => {
  const note = () => within(editor()).getByLabelText('Ghi chú cho người tập');
  afterEach(() => { location.hash = ''; });

  it('after another screen, the workout being written, its unsaved changes and the day looked at are all still there', async () => {
    const user = userEvent.setup();
    renderWithQuery(<Screens />);
    await user.click(await cell('Trung cấp', 'T6, 27/11', 'chưa giao bài'));
    await user.type(note(), ' Mang dây kháng lực.');
    await user.click(screen.getByRole('button', { name: 'T7, 28/11' }));
    await user.click(screen.getByRole('button', { name: 'Sang Lịch' }));
    expect(screen.queryByRole('form', { name: 'Soạn bài' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Về Giao bài' }));
    expect(note()).toHaveValue('Nghỉ 2 phút giữa các hiệp. Mang dây kháng lực.');
    expect(within(editor()).getByText('T6 27/11')).toBeInTheDocument();
    expect(within(dayCard()).getByRole('heading', { name: 'T7, 28/11' })).toBeInTheDocument();
    // Still unsaved, so opening another workout asks first.
    await user.click(await cell('Nền tảng', 'T6, 27/11', 'chưa giao bài'));
    expect(await screen.findByRole('dialog', { name: 'Bỏ bài đang soạn?' })).toBeInTheDocument();
  });

  it('a link from Lịch shows its own day and keeps the workout being written', async () => {
    const user = userEvent.setup();
    renderWithQuery(<Screens />);
    await user.click(await cell('Trung cấp', 'T6, 27/11', 'chưa giao bài'));
    await user.type(note(), ' Mang dây kháng lực.');
    await user.click(screen.getByRole('button', { name: 'Sang Lịch' }));
    location.hash = '#assign/2026-11-30';
    await user.click(screen.getByRole('button', { name: 'Về Giao bài' }));
    expect(within(dayCard()).getByRole('heading', { name: 'T2, 30/11' })).toBeInTheDocument();
    expect(note()).toHaveValue('Nghỉ 2 phút giữa các hiệp. Mang dây kháng lực.');
  });

  it('Thư viện and back keeps the day the leader picked, not the day in the link the screen was opened with', async () => {
    location.hash = '#assign/2026-11-30';
    const user = userEvent.setup();
    renderWithQuery(<AssignScreen />);
    expect(await screen.findByText('Chưa giao bài nào.')).toBeInTheDocument();
    expect(within(dayCard()).getByRole('heading', { name: 'T2, 30/11' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'T7, 28/11' }));
    await user.click(screen.getByRole('tab', { name: 'Thư viện' }));
    await user.click(screen.getByRole('tab', { name: 'Giao bài' }));
    expect(within(dayCard()).getByRole('heading', { name: 'T7, 28/11' })).toBeInTheDocument();
  });

  it('a lesson from Thư viện over unsaved work asks first, and the work stays until the leader agrees', async () => {
    const user = await open();
    await user.click(await cell('Trung cấp', 'T6, 27/11', 'chưa giao bài'));
    await user.type(note(), ' Mang dây kháng lực.');
    await user.click(screen.getByRole('tab', { name: 'Thư viện' }));
    await user.click(screen.getByRole('tab', { name: 'Giao bài' }));
    expect(note()).toHaveValue('Nghỉ 2 phút giữa các hiệp. Mang dây kháng lực.');
    const giveLegDay = async () => {
      await user.click(screen.getByRole('tab', { name: 'Thư viện' }));
      await user.click(await screen.findByRole('button', { name: 'Mở thư viện giáo án' }));
      await user.click((await screen.findAllByRole('button', { name: 'Giao bài này' }))[1]!);
      return screen.findByRole('dialog', { name: 'Bỏ bài đang soạn?' });
    };
    await user.click(within(await giveLegDay()).getByRole('button', { name: 'Hủy' }));
    expect(note()).toHaveValue('Nghỉ 2 phút giữa các hiệp. Mang dây kháng lực.');
    expect(within(editor()).getByLabelText('Giao cho')).toHaveValue('level:mid');
    await user.click(within(await giveLegDay()).getByRole('button', { name: 'Bỏ bài này' }));
    expect(within(editor()).getByText('Đang dùng giáo án Leg day, sửa nếu cần.')).toBeInTheDocument();
    expect(rows()).toEqual(['squat', 'plank']);
  });

  it('"Giao bài riêng" for the member being written keeps the changes; for someone else it asks first', async () => {
    const user = await open();
    await user.click(screen.getByRole('button', { name: 'Sửa bài của Đông' }));
    await user.type(note(), ' Thêm band pull-apart.');
    const personal = async (name: string) => {
      await user.click(screen.getByRole('tab', { name: 'Thành viên' }));
      await user.click(await screen.findByRole('button', { name: `Xem hồ sơ ${name}` }));
      await user.click(await screen.findByRole('button', { name: 'Giao bài riêng' }));
      return screen.findByRole('form', { name: 'Soạn bài' });
    };
    await personal('Đông');
    expect(note()).toHaveValue('Vai trái còn đau, bỏ dips. Thêm band pull-apart.');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await personal('Minh');
    const dialog = await screen.findByRole('dialog', { name: 'Bỏ bài đang soạn?' });
    expect(dialog).toHaveTextContent('Bài cho Đông · Nay 26/11 chưa được lưu.');
    await user.click(within(dialog).getByRole('button', { name: 'Bỏ bài này' }));
    expect(within(editor()).getByLabelText('Giao cho')).toHaveValue('member:minh');
  });

  it('days that passed while the leader was away drop out of the workout being written', async () => {
    const user = userEvent.setup();
    renderWithQuery(<Screens />);
    await user.click(await cell('Trung cấp', 'T6, 27/11', 'chưa giao bài'));
    await user.click(within(editor()).getByRole('button', { name: '+ Giao thêm ngày khác' }));
    await user.click(within(editor()).getByRole('button', { name: 'T7 28/11' }));
    expect(within(editor()).getByText('T6 27/11, T7 28/11')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Sang Lịch' }));
    vi.mocked(h.api.today).mockReturnValue('2026-11-28');
    await user.click(screen.getByRole('button', { name: 'Về Giao bài' }));
    expect(within(editor()).getByText('Nay 28/11')).toBeInTheDocument();
    await user.click(within(editor()).getByRole('button', { name: 'Giao bài' }));
    expect(h.api.assignWorkout).toHaveBeenCalledWith({ level: 'mid', user: null }, ['2026-11-28'], expect.any(Array), expect.any(String));
  });
});

// spec: membership (Invite codes)
describe('Invite code', () => {
  it('the leader creates a seven-day code', async () => {
    const user = userEvent.setup();
    vi.mocked(h.api.createInvite).mockResolvedValue('LVT-7Q2K');
    renderWithQuery(<AssignScreen />);
    await user.click(await screen.findByRole('tab', { name: 'Thành viên' }));
    await user.click(await screen.findByRole('button', { name: 'Tạo mã mời' }));
    expect(await screen.findByText('LVT-7Q2K')).toBeInTheDocument();
    expect(screen.getByText(/dùng được 7 ngày/)).toBeInTheDocument();
  });
});
