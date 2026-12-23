// spec: workout-assignment. Each requirement, and the tests that cover its scenarios:
//   Assign to a level or a person, Assign many days at once, Planning view, Only the leader assigns: "· planning", "· new workout".
//   The editor opens only for a chosen workout: "Looking at a day", "Tapping a day in the plan", "Everyone rests", "The day's targets".
//   The editor is a screen of its own: "A plan cell opens the editor screen", "A day's edit opens the editor screen",
//     "The day's select opens the editor screen", "A lesson opens the editor screen", "A member opens the editor screen".
//   Assigning goes back to Giao bài: "Assigning goes back to the day", "Saving goes back to the day",
//     "A lesson assigned goes back to Giao bài", "Assigning beyond the plan's week", "A failed assign stays in the editor".
//   Going back from the editor: "Back to the day looked at", "Back to the library", "Back to the member",
//     "Closing a new workout not assigned", "Closing changes not saved", "Closing an untouched workout".
//   Unsaved work survives another screen: "Another screen", "A link from Lịch", "The day looked at stays",
//     "Reloading drops the workout", "Days that passed".
//   Sign-out with unsaved work asks first (membership, change google-sign-in): "Sign-out with an unsaved workout asks first", "Keeping the workout cancels sign-out", "Dropping the workout signs out".
//   Unsaved workout on the iOS app (ios-app, notifications): "Switching tabs on iOS keeps the unsaved workout", "Leaving the iOS app for a moment keeps the unsaved workout",
//     "Sign-out on iOS with an unsaved workout asks first", "Keeping the workout at sign-out keeps notifications".
//   Each workout of the day opens for editing: "Every workout has its edit", "A level's workout", "A personal workout",
//     "Assigned by mistake", "Deleting asks first", "Nothing to delete".
//   A new workout starts empty: "A level's new workout starts empty", "A personal new workout starts empty",
//     "Copying says where it came from", "A lesson chosen in the library", "An empty workout cannot be assigned".
//   The editor says the target rests: "The editor says the target rests", "A resting level is marked before it is picked".
//   Copying asks first when there are hand edits: "Copying over rows changed by hand", "Copying over an earlier copy".
//   Row units: "A row counted in reps", "A timed row", "A combo row", "A wrong number is pointed at".
//   An existing workout is edited, not written over: "picking a target that already has a workout…", "a ✓ cell edits…",
//     "giving the workout to someone else…".
//   Replacing a workout is deliberate: "more days: the quick pick…".
//   Resting members do not receive workouts: "a target that rests on the chosen day…",
//     '"Giao bài riêng" for someone resting today…'.
// Labels and layout are in docs/ui-spec.md (Giao bài).
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { ChakraProvider } from '@chakra-ui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactElement } from 'react';
import { system } from '../../shared/ui/theme';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { dong, fakeApi, phi, TODAY } from '../../test/fakeApi';
import { renderWithQuery } from '../../test/render';
import type { Api, Assignment, Item, Lesson, Level, PlanCell, RosterRow } from '../../shared/api/types';
import { AssignScreen } from './AssignScreen';
import { ProfileScreen } from '../profile/ProfileScreen';
import { iosBridge, resetIosBridge } from '../../test/iosBridgeMock';

const h = vi.hoisted(() => ({ api: null as unknown as Api }));
vi.mock('../../shared/api', () => ({ trial: false, get api() { return h.api; } }));
vi.mock('../../shared/ios/iosBridge', async () => (await import('../../test/iosBridgeMock')).iosBridge);
afterEach(() => { sessionStorage.clear(); });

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
// Trung cấp's workout on Friday 27/11, the day after today.
const FRI_MID: Dated = { ...TODAY_MID, id: 'fri-mid', day: '2026-11-27' };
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
  resetIosBridge(false);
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
const dayCard = () => screen.getByRole('region', { name: 'Bài trong ngày' });
const cell = (group: string, day: string, state: string) => screen.findByRole('button', { name: `Nhóm ${group}, ${day} · ${state}` });
const entry = (name: string) => within(dayCard()).getByText(name, { selector: '.asg-item b' }).closest('.asg-item') as HTMLElement;
const rows = () => within(editor()).getAllByRole('combobox', { name: /^Bài tập \d/ }).map((select) => (select as HTMLSelectElement).value);
const rowOf = (n: number) => within(editor()).getByRole('combobox', { name: `Bài tập ${n}` }).closest('.assign-exercise') as HTMLElement;

async function open() {
  const user = userEvent.setup();
  renderWithQuery(<AssignScreen />);
  await screen.findByText('Nhóm Trung cấp', { selector: '.asg-item b' });
  return user;
}

describe('AssignScreen · planning', () => {
  it('Giao bài without the role says who assigns', async () => {
    h.api = fakeApi();
    renderWithQuery(<AssignScreen />);
    expect(await screen.findByText('Chỉ trưởng nhóm và vice lead giao bài.')).toBeInTheDocument();
    expect(screen.queryByRole('form', { name: 'Soạn bài' })).not.toBeInTheDocument();
  });

  it('Saving after losing the role is rejected and keeps the draft', async () => {
    const seeded = h.api;
    h.api = Object.assign(fakeApi(dong), {
      roster: seeded.roster, planOverview: seeded.planOverview, assignmentOverview: seeded.assignmentOverview,
      lessons: seeded.lessons, combos: seeded.combos, exercises: seeded.exercises, memberSchedules: seeded.memberSchedules,
    });
    vi.mocked(h.api.assignWorkout).mockRejectedValue(new Error('only the leader can do this'));
    const user = await open();
    await user.click(await cell('Trung cấp', 'T6, 27/11', 'chưa giao bài'));
    await user.selectOptions(within(editor()).getByLabelText('Bài tập 1'), 'pullup');
    await user.type(within(editor()).getByLabelText('Ghi chú cho người tập'), 'Bài thử.');
    await user.click(within(editor()).getByRole('button', { name: 'Giao bài' }));
    expect(await within(editor()).findByText('Chỉ trưởng nhóm hoặc vice lead làm được việc này.')).toBeInTheDocument();
    expect(rows()).toEqual(['pullup']);
    expect(within(editor()).getByLabelText('Ghi chú cho người tập')).toHaveValue('Bài thử.');
  });

  it('counts the days that still need a workout and shows rest days as locked', async () => {
    await open();
    expect(await screen.findByText('Còn 5 ngày chưa giao')).toBeInTheDocument();
    expect(await cell('Trung cấp', 'CN, 29/11', 'nghỉ')).toBeDisabled();
    expect(await cell('Nền tảng', 'T5, 26/11', 'nghỉ')).toBeDisabled();
  });

  // spec: Looking at a day (was: opens no editor until the leader starts a workout, whichever day the leader looks at)
  it('Looking at a day', async () => {
    const user = await open();
    expect(screen.queryByRole('form', { name: 'Soạn bài' })).not.toBeInTheDocument();
    expect(within(dayCard()).getByRole('heading', { name: 'Hôm nay' })).toBeInTheDocument();
    expect(entry('Nhóm Trung cấp')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'T6, 27/11' }));
    expect(within(dayCard()).getByRole('heading', { name: 'T6, 27/11' })).toBeInTheDocument();
    expect(within(dayCard()).getByText('Chưa giao bài nào.')).toBeInTheDocument();
    expect(screen.queryByRole('form', { name: 'Soạn bài' })).not.toBeInTheDocument();
  });

  it('Tapping a day in the plan', async () => {
    assigned.push(FRI_MID);
    const user = await open();
    await user.click(screen.getByRole('button', { name: 'T6, 27/11' }));
    expect(within(dayCard()).getByRole('heading', { name: 'T6, 27/11' })).toBeInTheDocument();
    expect(entry('Nhóm Trung cấp')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Bài mới' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Sửa bài' })).not.toBeInTheDocument();
    expect(screen.queryByRole('form', { name: 'Soạn bài' })).not.toBeInTheDocument();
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

  it('a group workout lists results per person; a personal one says "Kết quả" without naming him again', async () => {
    done = ['minh'];
    await open();
    const group = within(entry('Nhóm Trung cấp')).getByText('Kết quả từng người').closest('details') as HTMLElement;
    expect(group).toHaveTextContent('Minh · Đã hoàn thành');
    const own = within(entry('Đông')).getByText('Kết quả', { exact: true }).closest('details') as HTMLElement;
    expect(own).toHaveTextContent(/^Kết quảChưa hoàn thành$/);
  });

  it('a personal workout for someone resting that day says so instead of a count', async () => {
    assigned.push({ id: 'today-quay', day: TODAY, targetLevel: null, targetUser: 'quay', note: null, items: [item(1, 'squat', 'Squat', 2, 10)] });
    await open();
    expect(within(entry('Quậy')).getByText('· bài riêng · nghỉ ngày này')).toBeInTheDocument();
    expect(within(entry('Quậy')).queryByText(/xong$/)).not.toBeInTheDocument();
  });

  it('A resting level is marked before it is picked', async () => {
    const user = await open();
    await user.click(await cell('Nâng cao', 'T7, 28/11', 'chưa giao bài'));
    const form = editor();
    expect(within(form).getByRole('option', { name: 'Nhóm Nền tảng · nghỉ' })).toBeInTheDocument();
    expect(within(form).getByRole('option', { name: 'Nhóm Trung cấp' })).toBeInTheDocument();
  });

  // spec: Everyone rests (was: a day when everyone rests offers nothing to assign)
  it('Everyone rests', async () => {
    const user = await open();
    await user.click(screen.getByRole('button', { name: 'CN, 29/11' }));
    expect(within(dayCard()).getByText('Cả nhóm nghỉ')).toBeInTheDocument();
    expect(within(dayCard()).queryByLabelText('Giao bài cho')).not.toBeInTheDocument();
  });
});

describe('AssignScreen · new workout', () => {
  // spec: A level's new workout starts empty
  it('a "+" cell opens that group and day, filled with its last workout, and assigns it in one tap', async () => {
    const user = await open();
    await user.click(await cell('Trung cấp', 'T6, 27/11', 'chưa giao bài'));
    const form = editor();
    expect(within(form).getByRole('heading', { name: 'Bài mới' })).toBeInTheDocument();
    expect(within(form).getByLabelText('Giao cho')).toHaveValue('level:mid');
    expect(within(form).queryByText(/^Đang dùng/)).not.toBeInTheDocument();
    expect(within(form).getByLabelText('Ghi chú cho người tập')).toHaveValue('');
    expect(rows()).toEqual(['']);
    expect(within(form).getByText('Chọn ít nhất một bài.')).toBeInTheDocument();
    expect(within(form).getByRole('button', { name: 'Giao bài' })).toBeDisabled();
    expect(within(form).getByText('T6 27/11')).toBeInTheDocument();
    await user.selectOptions(within(form).getByLabelText('Bài tập 1'), 'pullup');
    await user.click(within(form).getByRole('button', { name: 'Giao bài' }));
    expect(h.api.assignWorkout).toHaveBeenCalledWith({ level: 'mid', user: null }, ['2026-11-27'], [
      { section: 'main', exercise: 'pullup', combo: null, sets: 3, reps: 10 },
    ], '');
    expect(await within(dayCard()).findByText('Đã giao bài cho Nhóm Trung cấp · T6, 27/11.')).toBeInTheDocument();
    expect(within(dayCard()).getByRole('heading', { name: 'T6, 27/11' })).toBeInTheDocument();
    expect(screen.queryByRole('form', { name: 'Soạn bài' })).not.toBeInTheDocument();
  });

  it('A plan cell opens the editor screen', async () => {
    const user = await open();
    await user.click(await cell('Trung cấp', 'T6, 27/11', 'chưa giao bài'));
    const form = editor();
    expect(within(form).getByRole('heading', { name: 'Bài mới' })).toBeInTheDocument();
    expect(within(form).getByLabelText('Giao cho')).toHaveValue('level:mid');
    expect(within(form).getByText('T6 27/11')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Bài trong ngày' })).not.toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Kế hoạch' })).not.toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: 'Thư viện' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Giao bài' })).not.toBeInTheDocument();
  });

  // spec: The editor is a screen of its own
  it("The day's select opens the editor screen", async () => {
    const user = await open();
    await user.selectOptions(within(dayCard()).getByLabelText('Giao bài cho'), 'member:minh');
    const form = editor();
    expect(within(form).getByRole('heading', { name: 'Bài mới' })).toBeInTheDocument();
    expect(within(form).getByLabelText('Giao cho')).toHaveValue('member:minh');
    expect(within(form).getByText('Nay 26/11')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Bài trong ngày' })).not.toBeInTheDocument();
  });

  // spec: An empty workout cannot be assigned
  it('a group with no earlier workout starts empty and explains why it cannot be assigned yet', async () => {
    const user = await open();
    await user.click(await cell('Nền tảng', 'T6, 27/11', 'chưa giao bài'));
    const form = editor();
    expect(within(form).queryByText(/^Đang dùng/)).not.toBeInTheDocument();
    expect(rows()).toEqual(['']);
    expect(within(form).getByText('Chọn ít nhất một bài.')).toBeInTheDocument();
    expect(within(form).getByRole('button', { name: 'Giao bài' })).toBeDisabled();
    await user.selectOptions(within(form).getByLabelText('Bài tập 1'), 'squat');
    expect(within(form).queryByText('Chọn ít nhất một bài.')).not.toBeInTheDocument();
    await user.click(within(form).getByRole('button', { name: 'Giao bài' }));
    expect(h.api.assignWorkout).toHaveBeenCalledWith({ level: 'base', user: null }, ['2026-11-27'],
      [{ section: 'main', exercise: 'squat', combo: null, sets: 3, reps: 10 }], '');
  });

  // spec: The day's targets (was: the day card has one way to assign: every group and person training that day, the same every day)
  it("The day's targets", async () => {
    const user = await open();
    const options = () => within(within(dayCard()).getByLabelText('Giao bài cho')).getAllByRole('option').map((o) => o.textContent);
    // Today: groups that train (Nền tảng rests), then people who train; who already has a workout is marked.
    expect(options()).toEqual(['+ Giao bài cho…', 'Nhóm Trung cấp · đã có bài', 'Nhóm Nâng cao · đã có bài',
      'Minh · Trung cấp', 'Đông · Trung cấp · đã có bài', 'Leo · Nâng cao']);
    await user.click(screen.getByRole('button', { name: 'T6, 27/11' }));
    expect(options()).toEqual(['+ Giao bài cho…', 'Nhóm Nền tảng', 'Nhóm Trung cấp', 'Nhóm Nâng cao',
      'Như · Nền tảng', 'Quậy · Nền tảng', 'Minh · Trung cấp', 'Đông · Trung cấp', 'Leo · Nâng cao']);
    await user.selectOptions(within(dayCard()).getByLabelText('Giao bài cho'), 'level:base');
    expect(within(editor()).getByRole('heading', { name: 'Bài mới' })).toBeInTheDocument();
    expect(within(editor()).getByLabelText('Giao cho')).toHaveValue('level:base');
    expect(within(editor()).getByText('T6 27/11')).toBeInTheDocument();
  });

  it('a group that already has a workout that day opens it for editing from the day card', async () => {
    const user = await open();
    await user.selectOptions(within(dayCard()).getByLabelText('Giao bài cho'), 'level:mid');
    expect(within(editor()).getByRole('heading', { name: 'Sửa bài' })).toBeInTheDocument();
    expect(within(editor()).getByLabelText('Ghi chú cho người tập')).toHaveValue('Nghỉ 2 phút giữa các hiệp.');
    expect(rows()).toEqual(['pullup', 'dips']);
  });

  // spec: A personal new workout starts empty
  it('a personal workout is for the person the leader picks, starting from their group’s workout that day', async () => {
    const user = await open();
    await user.selectOptions(within(dayCard()).getByLabelText('Giao bài cho'), 'member:minh');
    const form = editor();
    expect(within(form).getByRole('heading', { name: 'Bài mới' })).toBeInTheDocument();
    expect(within(form).getByLabelText('Giao cho')).toHaveValue('member:minh');
    expect(within(form).queryByText(/^Đang dùng/)).not.toBeInTheDocument();
    expect(rows()).toEqual(['']);
    expect(within(form).getByRole('button', { name: 'Giao bài' })).toBeDisabled();
    expect(within(form).queryByText(/bài mới sẽ thay bài cũ/)).not.toBeInTheDocument();
    await user.click(within(form).getByRole('button', { name: '← Giao bài' }));
    await user.selectOptions(within(dayCard()).getByLabelText('Giao bài cho'), 'member:dong');
    expect(within(editor()).getByRole('heading', { name: 'Sửa bài' })).toBeInTheDocument();
    expect(within(editor()).getByLabelText('Ghi chú cho người tập')).toHaveValue('Vai trái còn đau, bỏ dips.');
  });

  it('picking a target that already has a workout that day opens it for editing instead of replacing it', async () => {
    const user = await open();
    await user.selectOptions(within(dayCard()).getByLabelText('Giao bài cho'), 'member:minh');
    const form = editor();
    expect(within(form).getByRole('option', { name: 'Nhóm Trung cấp · đã có bài' })).toBeInTheDocument();
    expect(within(form).getByRole('option', { name: 'Đông · Trung cấp · đã có bài' })).toBeInTheDocument();
    expect(within(form).getByRole('option', { name: 'Minh · Trung cấp' })).toBeInTheDocument();
    await user.selectOptions(within(form).getByLabelText('Giao cho'), 'level:mid');
    expect(within(editor()).getByRole('heading', { name: 'Sửa bài' })).toBeInTheDocument();
    expect(within(editor()).getByLabelText('Ghi chú cho người tập')).toHaveValue('Nghỉ 2 phút giữa các hiệp.');
    expect(rows()).toEqual(['pullup', 'dips']);
    await user.click(within(editor()).getByRole('button', { name: 'Lưu thay đổi' }));
    expect(h.api.assignWorkout).toHaveBeenCalledWith({ level: 'mid', user: null }, [TODAY], expect.any(Array), 'Nghỉ 2 phút giữa các hiệp.');
  });

  it('picking a target that already has a workout asks before dropping what was written', async () => {
    const user = await open();
    await user.selectOptions(within(dayCard()).getByLabelText('Giao bài cho'), 'member:minh');
    await user.type(within(editor()).getByLabelText('Ghi chú cho người tập'), 'Bài thử.');
    await user.selectOptions(within(editor()).getByLabelText('Giao cho'), 'level:adv');
    const dialog = await screen.findByRole('dialog', { name: 'Bỏ bài đang soạn?' });
    await user.click(within(dialog).getByRole('button', { name: 'Tiếp tục soạn' }));
    expect(within(editor()).getByLabelText('Giao cho')).toHaveValue('member:minh');
    expect(within(editor()).getByLabelText('Ghi chú cho người tập')).toHaveValue('Bài thử.');
    await user.selectOptions(within(editor()).getByLabelText('Giao cho'), 'level:adv');
    await user.click(within(await screen.findByRole('dialog', { name: 'Bỏ bài đang soạn?' })).getByRole('button', { name: 'Bỏ bài này' }));
    expect(within(editor()).getByRole('heading', { name: 'Sửa bài' })).toBeInTheDocument();
    expect(within(editor()).getByLabelText('Ghi chú cho người tập')).toHaveValue('Giữ L-sit thẳng gối.');
  });

  // spec: The editor says the target rests
  it('a target that rests on the chosen day says why and lets the leader pick another day', async () => {
    const user = await open();
    await user.selectOptions(within(dayCard()).getByLabelText('Giao bài cho'), 'member:minh');
    const form = editor();
    await user.selectOptions(within(form).getByLabelText('Giao cho'), 'level:base');
    expect(within(form).getByText('Nhóm Nền tảng nghỉ vào ngày đã chọn, chọn ngày khác.')).toBeInTheDocument();
    expect(within(form).getByRole('button', { name: 'Giao bài' })).toBeDisabled();
    await user.click(within(form).getByRole('button', { name: 'Chọn ngày' }));
    await user.click(within(form).getByRole('button', { name: 'T6 27/11' }));
    await user.selectOptions(within(form).getByLabelText('Bài tập 1'), 'squat');
    await user.click(within(form).getByRole('button', { name: 'Giao bài' }));
    expect(h.api.assignWorkout).toHaveBeenCalledWith({ level: 'base', user: null }, ['2026-11-27'], expect.any(Array), expect.any(String));
  });

  it('more days: the quick pick adds only days without a workout; a day that has one is replaced only when tapped', async () => {
    vi.mocked(h.api.assignWorkout).mockResolvedValue(4);
    const user = await open();
    await user.click(await cell('Trung cấp', 'T6, 27/11', 'chưa giao bài'));
    const form = editor();
    await user.selectOptions(within(form).getByLabelText('Giáo án hoặc bài đã giao'), 'today-mid');
    await user.click(within(form).getByRole('button', { name: '+ Giao thêm ngày khác' }));
    await user.click(within(form).getByRole('button', { name: 'Ngày chưa giao · 7 ngày tới' }));
    expect(within(form).getByRole('button', { name: 'Giao bài cho 4 ngày' })).toBeEnabled();
    expect(within(form).getByRole('button', { name: 'Ngày chưa giao · 7 ngày tới' })).toBeDisabled(); // nothing left to add
    expect(within(form).getByRole('button', { name: 'CN 29/11 · nghỉ' })).toBeDisabled();
    expect(within(form).queryByText(/bài mới sẽ thay bài cũ/)).not.toBeInTheDocument();
    await user.click(within(form).getByRole('button', { name: 'T5 26/11 · có bài' }));
    expect(within(form).getByText('Nay 26/11 đã có bài, bài mới sẽ thay bài cũ.')).toBeInTheDocument();
    await user.click(within(form).getByRole('button', { name: 'T5 26/11 · có bài' }));
    expect(within(form).queryByText(/bài mới sẽ thay bài cũ/)).not.toBeInTheDocument();
    await user.click(within(form).getByRole('button', { name: 'Giao bài cho 4 ngày' }));
    expect(h.api.assignWorkout).toHaveBeenCalledWith({ level: 'mid', user: null },
      ['2026-11-27', '2026-11-28', '2026-11-30', '2026-12-01'], expect.any(Array), 'Nghỉ 2 phút giữa các hiệp.');
    expect(await within(dayCard()).findByText('Đã giao bài cho Nhóm Trung cấp · 4 ngày.')).toBeInTheDocument();
  });

  // spec: A wrong number is pointed at
  it('sets and reps must be whole numbers above zero, and at least one exercise is needed', async () => {
    const user = await open();
    await user.click(await cell('Trung cấp', 'T6, 27/11', 'chưa giao bài'));
    const form = editor();
    await user.selectOptions(within(form).getByLabelText('Bài tập 1'), 'pullup');
    await user.click(within(form).getByRole('button', { name: '+ Thêm bài' }));
    await user.selectOptions(within(form).getByLabelText('Bài tập 2'), 'plank');
    const sets = within(form).getAllByLabelText('Số hiệp')[0]!;
    const seconds = within(form).getByLabelText('Số giây');
    await user.clear(seconds);
    expect(within(form).getByText('Plank ở dòng 2: số giây phải là số nguyên lớn hơn 0.')).toBeInTheDocument();
    expect(seconds).toHaveAttribute('aria-invalid', 'true');
    expect(sets).not.toHaveAttribute('aria-invalid', 'true');
    expect(rowOf(2)).toHaveClass('invalid');
    expect(rowOf(1)).not.toHaveClass('invalid');
    expect(within(form).getByRole('button', { name: 'Giao bài' })).toBeDisabled();
    await user.type(seconds, '45');
    expect(within(form).queryByText(/phải là số nguyên lớn hơn 0/)).not.toBeInTheDocument();
    fireEvent.change(sets, { target: { value: '2.5' } });
    expect(within(form).getByText('Pull-up ở dòng 1: số hiệp phải là số nguyên lớn hơn 0.')).toBeInTheDocument();
    expect(within(form).getByRole('button', { name: 'Giao bài' })).toBeDisabled();
    await user.clear(sets);
    await user.type(sets, '3');
    expect(within(form).queryByText(/phải là số nguyên lớn hơn 0/)).not.toBeInTheDocument();
    await user.click(within(form).getByRole('button', { name: 'Xóa dòng 2' }));
    await user.click(within(form).getByRole('button', { name: 'Xóa dòng 1' }));
    expect(within(form).getByText('Chọn ít nhất một bài.')).toBeInTheDocument();
    await user.click(within(form).getByRole('button', { name: '+ Thêm bài' }));
    expect(rows()).toEqual(['']);
    expect(within(form).getByRole('button', { name: 'Giao bài' })).toBeDisabled();
  });

  // spec: A combo row
  it('a combo row counts rounds and has no rep field', async () => {
    const user = await open();
    await user.click(await cell('Trung cấp', 'T6, 27/11', 'chưa giao bài'));
    const form = editor();
    await user.selectOptions(within(form).getByLabelText('Bài tập 1'), 'combo:c5md');
    expect(within(form).getByLabelText('Số vòng')).toHaveValue(3);
    expect(within(form).queryAllByLabelText('Số rep')).toHaveLength(0);
    expect(within(rowOf(1)).getByText('vòng')).toBeInTheDocument();
    await user.click(within(form).getByRole('button', { name: '+ Thêm bài' }));
    await user.selectOptions(within(form).getByLabelText('Bài tập 2'), 'dips');
    await user.click(within(form).getByRole('button', { name: 'Giao bài' }));
    expect(h.api.assignWorkout).toHaveBeenCalledWith({ level: 'mid', user: null }, ['2026-11-27'], [
      expect.objectContaining({ exercise: null, combo: 'c5md', sets: 3 }),
      { section: 'main', exercise: 'dips', combo: null, sets: 3, reps: 10 },
    ], '');
  });

  // spec: A row counted in reps
  it('A row counted in reps', async () => {
    const user = await open();
    await user.click(await cell('Trung cấp', 'T6, 27/11', 'chưa giao bài'));
    const form = editor();
    await user.selectOptions(within(form).getByLabelText('Bài tập 1'), 'pullup');
    expect(within(rowOf(1)).getByText('hiệp')).toBeInTheDocument();
    expect(within(rowOf(1)).getByText('rep')).toBeInTheDocument();
    expect(within(rowOf(1)).getByLabelText('Số rep')).toHaveValue(10);
  });

  // spec: A timed row
  it('A timed row', async () => {
    const user = await open();
    await user.click(await cell('Trung cấp', 'T6, 27/11', 'chưa giao bài'));
    const form = editor();
    await user.selectOptions(within(form).getByLabelText('Bài tập 1'), 'plank');
    expect(within(rowOf(1)).getByText('hiệp')).toBeInTheDocument();
    expect(within(rowOf(1)).getByText('giây')).toBeInTheDocument();
    expect(within(rowOf(1)).getByLabelText('Số giây')).toHaveValue(10);
  });

  // spec: Copying says where it came from
  it('copying a lesson or an earlier workout replaces the rows and says where they came from', async () => {
    const user = await open();
    await user.click(await cell('Trung cấp', 'T6, 27/11', 'chưa giao bài'));
    const form = editor();
    const copy = within(form).getByLabelText('Giáo án hoặc bài đã giao');
    await user.selectOptions(copy, 'ls:l2');
    expect(rows()).toEqual(['squat', 'plank']);
    expect(within(form).getByLabelText('Ghi chú cho người tập')).toHaveValue('Gối hướng theo mũi chân.');
    expect(within(form).getByText('Đang dùng giáo án Leg day, sửa nếu cần.')).toBeInTheDocument();
    await user.selectOptions(copy, 'today-mid');
    expect(rows()).toEqual(['pullup', 'dips']);
    expect(within(form).getByText('Đang dùng bài của Nhóm Trung cấp · T5, 26/11, sửa nếu cần.')).toBeInTheDocument();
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
    await user.selectOptions(within(form).getByLabelText('Giáo án hoặc bài đã giao'), 'today-mid');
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
    await user.selectOptions(within(form).getByLabelText('Giáo án hoặc bài đã giao'), 'today-mid');
    await user.click(within(form).getByRole('button', { name: 'Lưu bài này thành giáo án' }));
    await user.type(within(form).getByLabelText('Tên giáo án'), 'Pull day B{Enter}');
    expect(h.api.saveLesson).toHaveBeenCalledWith(null, 'Pull day B', 'Nghỉ 2 phút giữa các hiệp.', expect.any(Array));
    expect(h.api.assignWorkout).not.toHaveBeenCalled();
    expect(await within(form).findByText('Đã lưu giáo án Pull day B.')).toBeInTheDocument();
  });

  // spec: Assigning goes back to Giao bài
  it('A failed assign stays in the editor', async () => {
    vi.mocked(h.api.assignWorkout).mockRejectedValue(new Error('nobody trains on the selected days'));
    const user = await open();
    await user.click(await cell('Trung cấp', 'T6, 27/11', 'chưa giao bài'));
    await user.selectOptions(within(editor()).getByLabelText('Bài tập 1'), 'pullup');
    await user.type(within(editor()).getByLabelText('Ghi chú cho người tập'), 'Bài thử.');
    await user.click(within(editor()).getByRole('button', { name: 'Giao bài' }));
    expect(await within(editor()).findByText('Không ai tập vào ngày đã chọn.')).toBeInTheDocument();
    expect(rows()).toEqual(['pullup']);
    expect(within(editor()).getByLabelText('Ghi chú cho người tập')).toHaveValue('Bài thử.');
    expect(screen.queryByRole('region', { name: 'Bài trong ngày' })).not.toBeInTheDocument();
  });
});

describe('AssignScreen · editing', () => {
  // spec: Assigning goes back to Giao bài
  it('Assigning goes back to the day', async () => {
    const user = await open();
    await user.click(await cell('Trung cấp', 'T6, 27/11', 'chưa giao bài'));
    await user.selectOptions(within(editor()).getByLabelText('Bài tập 1'), 'pullup');
    await user.click(within(editor()).getByRole('button', { name: 'Giao bài' }));
    expect(within(dayCard()).getByRole('heading', { name: 'T6, 27/11' })).toBeInTheDocument();
    expect(await within(dayCard()).findByText('Đã giao bài cho Nhóm Trung cấp · T6, 27/11.')).toBeInTheDocument();
    expect(screen.queryByRole('form', { name: 'Soạn bài' })).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Giao bài' })).toBeInTheDocument();
  });

  // spec: Assigning goes back to Giao bài
  it("Assigning beyond the plan's week", async () => {
    const user = await open();
    await user.click(await cell('Trung cấp', 'T6, 27/11', 'chưa giao bài'));
    await user.selectOptions(within(editor()).getByLabelText('Bài tập 1'), 'pullup');
    await user.click(within(editor()).getByRole('button', { name: '+ Giao thêm ngày khác' }));
    await user.click(within(editor()).getByRole('button', { name: 'T6 27/11' }));
    await user.click(within(editor()).getByRole('button', { name: 'T2 7/12' }));
    await user.click(within(editor()).getByRole('button', { name: 'Giao bài' }));
    expect(h.api.assignWorkout).toHaveBeenCalledWith({ level: 'mid', user: null }, ['2026-12-07'], expect.any(Array), '');
    expect(await within(dayCard()).findByText('Đã giao bài cho Nhóm Trung cấp · T2, 07/12.')).toBeInTheDocument();
    expect(within(dayCard()).getByRole('heading', { name: 'Hôm nay' })).toBeInTheDocument();
  });

  // spec: Assigning goes back to Giao bài
  it('Saving goes back to the day', async () => {
    vi.mocked(h.api.assignWorkout).mockImplementation(async () => {
      assigned = assigned.map((a) => a.id === 'today-mid' ? { ...a, items: [item(1, 'pullup', 'Pull-up', 5, 6), ...a.items.slice(1)] } : a);
      return 1;
    });
    const user = await open();
    await user.click(within(dayCard()).getByRole('button', { name: 'Sửa bài của Nhóm Trung cấp' }));
    const sets = within(editor()).getAllByLabelText('Số hiệp')[0]!;
    await user.clear(sets);
    await user.type(sets, '5');
    await user.click(within(editor()).getByRole('button', { name: 'Lưu thay đổi' }));
    expect(within(dayCard()).getByRole('heading', { name: 'Hôm nay' })).toBeInTheDocument();
    expect(await within(dayCard()).findByText('Đã lưu bài của Nhóm Trung cấp.')).toBeInTheDocument();
    await waitFor(() => expect(entry('Nhóm Trung cấp')).toHaveTextContent('Pull-up 5 × 6'));
    expect(screen.queryByRole('form', { name: 'Soạn bài' })).not.toBeInTheDocument();
  });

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

  it('a personal workout opens from the day card’s select with its own note', async () => {
    const user = await open();
    await user.selectOptions(within(dayCard()).getByLabelText('Giao bài cho'), 'member:dong');
    const form = editor();
    expect(within(form).getByLabelText('Giao cho')).toHaveValue('member:dong');
    expect(within(form).getByText('Bài riêng thay bài của nhóm level người này trong ngày.')).toBeInTheDocument();
    expect(within(form).getByLabelText('Ghi chú cho người tập')).toHaveValue('Vai trái còn đau, bỏ dips.');
    expect(within(form).getByRole('button', { name: 'Lưu thay đổi' })).toBeEnabled();
  });

  it('giving the workout to someone else makes a new one and keeps the original', async () => {
    const user = await open();
    await user.click(await cell('Trung cấp', 'T5, 26/11', 'đã giao bài'));
    const form = editor();
    await user.selectOptions(within(form).getByLabelText('Giao cho'), 'member:minh');
    expect(within(form).getByRole('heading', { name: 'Bài mới' })).toBeInTheDocument();
    expect(within(form).getByText('Bài của Nhóm Trung cấp vẫn giữ nguyên; đây sẽ là bài mới cho Minh.')).toBeInTheDocument();
    expect(within(form).queryByText(/bài mới sẽ thay bài cũ/)).not.toBeInTheDocument();
    await user.click(within(form).getByRole('button', { name: 'Giao bài' }));
    expect(h.api.assignWorkout).toHaveBeenCalledWith({ level: null, user: 'minh' }, [TODAY], [
      { section: 'main', exercise: 'pullup', combo: null, sets: 4, reps: 6 },
      { section: 'main', exercise: 'dips', combo: null, sets: 4, reps: 8 },
    ], 'Nghỉ 2 phút giữa các hiệp.');
  });

  // spec: Each workout of the day opens for editing (was: deleting asks in the editor)
  it('Deleting asks first', async () => {
    const user = await open();
    await user.click(await cell('Trung cấp', 'T5, 26/11', 'đã giao bài'));
    expect(within(editor()).getByRole('heading', { name: 'Sửa bài' })).toBeInTheDocument();
    await user.click(within(editor()).getByRole('button', { name: 'Xóa bài của Nhóm Trung cấp' }));
    expect(h.api.deleteAssignment).not.toHaveBeenCalled();
    await user.click(within(editor()).getByRole('button', { name: 'Thôi' }));
    await user.click(within(editor()).getByRole('button', { name: 'Xóa bài của Nhóm Trung cấp' }));
    await user.click(within(editor()).getByRole('button', { name: 'Xác nhận xóa' }));
    expect(h.api.deleteAssignment).toHaveBeenCalledWith('today-mid');
    expect(await within(dayCard()).findByText('Đã xóa bài.')).toBeInTheDocument();
    expect(within(dayCard()).getByRole('heading', { name: 'Hôm nay' })).toBeInTheDocument();
    expect(screen.queryByRole('form', { name: 'Soạn bài' })).not.toBeInTheDocument();
  });

  // spec: Each workout of the day opens for editing (was: only an assigned workout open as itself can be deleted)
  it('Nothing to delete', async () => {
    const user = await open();
    await user.click(await cell('Trung cấp', 'T6, 27/11', 'chưa giao bài'));
    expect(within(editor()).queryByRole('button', { name: /^Xóa bài/ })).not.toBeInTheDocument();
    await user.click(within(editor()).getByRole('button', { name: '← Giao bài' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await user.click(await cell('Trung cấp', 'T5, 26/11', 'đã giao bài'));
    await user.selectOptions(within(editor()).getByLabelText('Giao cho'), 'member:minh');
    expect(within(editor()).getByRole('heading', { name: 'Bài mới' })).toBeInTheDocument();
    expect(within(editor()).queryByRole('button', { name: /^Xóa bài/ })).not.toBeInTheDocument();
  });
});

describe('AssignScreen · going back and copying', () => {
  // spec: Going back from the editor (was: closing a new workout not assigned asks first)
  it('Closing a new workout not assigned', async () => {
    const user = await open();
    await user.click(await cell('Trung cấp', 'T6, 27/11', 'chưa giao bài'));
    await user.click(within(editor()).getByRole('button', { name: '+ Giao thêm ngày khác' }));
    await user.click(within(editor()).getByRole('button', { name: 'Ngày chưa giao · 7 ngày tới' }));
    await user.click(within(editor()).getByRole('button', { name: '← Giao bài' }));
    const dialog = await screen.findByRole('dialog', { name: 'Bỏ bài đang soạn?' });
    expect(dialog).toHaveTextContent('Bài cho Nhóm Trung cấp · 4 ngày, từ T6 27/11 chưa giao.');
    await user.click(within(dialog).getByRole('button', { name: 'Tiếp tục soạn' }));
    expect(within(editor()).getByRole('button', { name: 'Giao bài cho 4 ngày' })).toBeInTheDocument();
  });

  // spec: Going back from the editor (was: closing changes not saved asks first)
  it('Closing changes not saved', async () => {
    const user = await open();
    await user.click(await cell('Trung cấp', 'T5, 26/11', 'đã giao bài'));
    const sets = within(editor()).getAllByLabelText('Số hiệp')[0]!;
    await user.clear(sets);
    await user.type(sets, '5');
    await user.click(within(editor()).getByRole('button', { name: '← Giao bài' }));
    const dialog = await screen.findByRole('dialog', { name: 'Bỏ thay đổi?' });
    await user.click(within(dialog).getByRole('button', { name: 'Bỏ thay đổi' }));
    expect(screen.queryByRole('form', { name: 'Soạn bài' })).not.toBeInTheDocument();
    expect(within(dayCard()).getByRole('heading', { name: 'Hôm nay' })).toBeInTheDocument();
    expect(entry('Nhóm Trung cấp')).toHaveTextContent('Pull-up 4 × 6');
    expect(h.api.assignWorkout).not.toHaveBeenCalled();
  });

  // spec: Going back from the editor (was: closing an untouched workout asks nothing)
  it('Closing an untouched workout', async () => {
    const user = await open();
    await user.click(await cell('Trung cấp', 'T6, 27/11', 'chưa giao bài'));
    await user.click(within(editor()).getByRole('button', { name: '← Giao bài' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByRole('form', { name: 'Soạn bài' })).not.toBeInTheDocument();
    expect(dayCard()).toBeInTheDocument();
  });

  // spec: Going back from the editor
  it('Back to the day looked at', async () => {
    assigned.push(FRI_MID);
    const user = await open();
    await user.click(screen.getByRole('button', { name: 'T6, 27/11' }));
    await user.click(within(dayCard()).getByRole('button', { name: 'Sửa bài của Nhóm Trung cấp' }));
    await user.click(within(editor()).getByRole('button', { name: '← Giao bài' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(within(dayCard()).getByRole('heading', { name: 'T6, 27/11' })).toBeInTheDocument();
    expect(entry('Nhóm Trung cấp')).toBeInTheDocument();
    expect(h.api.assignWorkout).not.toHaveBeenCalled();
  });

  // spec: Going back from the editor
  it('Back to the library', async () => {
    const user = await open();
    await user.click(screen.getByRole('tab', { name: 'Thư viện' }));
    await user.click(await screen.findByRole('button', { name: 'Mở thư viện giáo án' }));
    await user.click((await screen.findAllByRole('button', { name: 'Giao bài này' }))[1]!);
    await user.click(await screen.findByRole('button', { name: '← Giáo án' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Giáo án' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Giao bài này' }).length).toBeGreaterThan(0);
    expect(h.api.assignWorkout).not.toHaveBeenCalled();
    // The library's own back returns to the tabs; the Giao bài tab then shows the plan, not the dropped draft.
    await user.click(screen.getByRole('button', { name: '← Giao bài' }));
    await user.click(screen.getByRole('tab', { name: 'Giao bài' }));
    expect(screen.queryByRole('form', { name: 'Soạn bài' })).not.toBeInTheDocument();
    expect(dayCard()).toBeInTheDocument();
  });

  // spec: Going back from the editor
  it('Back to the member', async () => {
    const user = await open();
    await user.click(screen.getByRole('tab', { name: 'Thành viên' }));
    await user.click(await screen.findByRole('button', { name: 'Xem hồ sơ Đông' }));
    await user.click(await screen.findByRole('button', { name: 'Giao bài riêng' }));
    await user.click(await screen.findByRole('button', { name: '← Đông' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Đông' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Giao bài riêng' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '← Thành viên' })).toBeInTheDocument();
    expect(h.api.assignWorkout).not.toHaveBeenCalled();
  });

  // spec: Copying over rows changed by hand
  it('Copying over rows changed by hand', async () => {
    const user = await open();
    await user.click(await cell('Trung cấp', 'T6, 27/11', 'chưa giao bài'));
    const form = editor();
    await user.selectOptions(within(form).getByLabelText('Bài tập 1'), 'pullup');
    await user.selectOptions(within(form).getByLabelText('Giáo án hoặc bài đã giao'), 'ls:l2');
    const dialog = await screen.findByRole('dialog', { name: 'Chép đè bài đang soạn?' });
    expect(dialog).toHaveTextContent('Bài tập và ghi chú đã sửa sẽ được thay bằng giáo án Leg day.');
    await user.click(within(dialog).getByRole('button', { name: 'Tiếp tục soạn' }));
    expect(rows()).toEqual(['pullup']);
    await user.selectOptions(within(form).getByLabelText('Giáo án hoặc bài đã giao'), 'ls:l2');
    await user.click(within(await screen.findByRole('dialog', { name: 'Chép đè bài đang soạn?' })).getByRole('button', { name: 'Chép đè' }));
    expect(rows()).toEqual(['squat', 'plank']);
  });

  // spec: Copying over an earlier copy
  it('Copying over an earlier copy', async () => {
    const user = await open();
    await user.click(await cell('Trung cấp', 'T6, 27/11', 'chưa giao bài'));
    const form = editor();
    await user.selectOptions(within(form).getByLabelText('Giáo án hoặc bài đã giao'), 'ls:l2');
    await user.selectOptions(within(form).getByLabelText('Giáo án hoặc bài đã giao'), 'past-mid');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(rows()).toEqual(['arow', 'pushup']);
    expect(within(form).getByText('Đang dùng bài của Nhóm Trung cấp · T2, 23/11, sửa nếu cần.')).toBeInTheDocument();
  });
});

describe('AssignScreen · "Sửa" on the day', () => {
  const edit = (name: string) => within(dayCard()).getByRole('button', { name: `Sửa bài của ${name}` });

  // spec: Each workout of the day opens for editing
  it('Every workout has its edit', async () => {
    await open();
    for (const name of ['Nhóm Trung cấp', 'Nhóm Nâng cao', 'Đông']) {
      expect(within(entry(name)).getByRole('button', { name: `Sửa bài của ${name}` })).toHaveTextContent('Sửa');
    }
    expect(within(dayCard()).queryByRole('button', { name: /^Xóa/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('form', { name: 'Soạn bài' })).not.toBeInTheDocument();
  });

  // spec: Each workout of the day opens for editing
  it("A day's edit opens the editor screen", async () => {
    const user = await open();
    await user.click(edit('Nhóm Trung cấp'));
    const form = editor();
    expect(within(form).getByRole('heading', { name: 'Sửa bài' })).toBeInTheDocument();
    expect(within(form).getByText('Nay 26/11')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Bài trong ngày' })).not.toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Kế hoạch' })).not.toBeInTheDocument();
  });

  // spec: Each workout of the day opens for editing
  it("A level's workout", async () => {
    const user = await open();
    await user.click(edit('Nhóm Trung cấp'));
    const form = editor();
    expect(within(form).getByRole('heading', { name: 'Sửa bài' })).toBeInTheDocument();
    expect(within(form).getByLabelText('Giao cho')).toHaveValue('level:mid');
    expect(within(form).getByLabelText('Ghi chú cho người tập')).toHaveValue('Nghỉ 2 phút giữa các hiệp.');
    expect(rows()).toEqual(['pullup', 'dips']);
    expect(within(form).getByRole('button', { name: 'Lưu thay đổi' })).toBeEnabled();
    expect(screen.queryByRole('region', { name: 'Bài trong ngày' })).not.toBeInTheDocument();
  });

  // spec: Each workout of the day opens for editing
  it('A personal workout', async () => {
    const user = await open();
    await user.click(edit('Đông'));
    const form = editor();
    expect(within(form).getByRole('heading', { name: 'Sửa bài' })).toBeInTheDocument();
    expect(within(form).getByLabelText('Ghi chú cho người tập')).toHaveValue('Vai trái còn đau, bỏ dips.');
    const sets = within(form).getAllByLabelText('Số hiệp')[0]!;
    await user.clear(sets);
    await user.type(sets, '4');
    await user.click(within(form).getByRole('button', { name: 'Lưu thay đổi' }));
    expect(h.api.assignWorkout).toHaveBeenCalledTimes(1);
    expect(h.api.assignWorkout).toHaveBeenCalledWith({ level: null, user: 'dong' }, [TODAY], [
      { section: 'main', exercise: 'pullup', combo: null, sets: 4, reps: 5 },
      { section: 'main', exercise: 'band_pull', combo: null, sets: 3, reps: 15 },
    ], 'Vai trái còn đau, bỏ dips.');
    expect(await within(dayCard()).findByText('Đã lưu bài của Đông.')).toBeInTheDocument();
  });

  // spec: Each workout of the day opens for editing
  it('Assigned by mistake', async () => {
    const mistake: Dated = { id: 'today-minh', day: TODAY, targetLevel: null, targetUser: 'minh', note: '',
      items: [item(1, 'squat', 'Squat', 3, 20)] };
    assigned.push(mistake);
    vi.mocked(h.api.deleteAssignment).mockImplementation(async (id) => { assigned = assigned.filter((a) => a.id !== id); });
    const user = await open();
    await user.click(edit('Minh'));
    await user.click(within(editor()).getByRole('button', { name: 'Xóa bài của Minh' }));
    await user.click(within(editor()).getByRole('button', { name: 'Xác nhận xóa' }));
    expect(h.api.deleteAssignment).toHaveBeenCalledWith('today-minh');
    expect(await within(dayCard()).findByText('Đã xóa bài.')).toBeInTheDocument();
    expect(screen.queryByRole('form', { name: 'Soạn bài' })).not.toBeInTheDocument();
    // Đông keeps a personal workout, so the group's workout today is Minh's alone.
    expect(await within(entry('Nhóm Trung cấp')).findByText('0/1 xong')).toBeInTheDocument();
    expect(within(dayCard()).queryByRole('button', { name: 'Sửa bài của Minh' })).not.toBeInTheDocument();
  });
});

describe('AssignScreen · from the other tabs', () => {
  // spec: A personal new workout starts empty
  it('"Giao bài riêng" starts from what the member’s group does that day', async () => {
    const user = await open();
    await user.click(screen.getByRole('tab', { name: 'Thành viên' }));
    await user.click(await screen.findByRole('button', { name: 'Xem hồ sơ Minh' }));
    await user.click(await screen.findByRole('button', { name: 'Giao bài riêng' }));
    const form = await screen.findByRole('form', { name: 'Soạn bài' });
    expect(within(form).getByLabelText('Giao cho')).toHaveValue('member:minh');
    expect(within(form).queryByText(/^Đang dùng/)).not.toBeInTheDocument();
    expect(rows()).toEqual(['']);
    expect(within(form).getByRole('button', { name: 'Giao bài' })).toBeDisabled();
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

  // spec: Personal workout for a member who rests today
  it('"Giao bài riêng" for someone resting today moves to their next training day', async () => {
    const user = await open();
    await user.click(screen.getByRole('tab', { name: 'Thành viên' }));
    await user.click(await screen.findByRole('button', { name: 'Xem hồ sơ Như' }));
    await user.click(await screen.findByRole('button', { name: 'Giao bài riêng' }));
    const form = await screen.findByRole('form', { name: 'Soạn bài' });
    expect(within(form).getByText('T6 27/11')).toBeInTheDocument();
    expect(within(form).getByRole('button', { name: 'Giao bài' })).toBeDisabled(); // empty start: nothing picked yet
  });

  // spec: A lesson chosen in the library
  it('A lesson chosen in the library', async () => {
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

  // spec: The editor is a screen of its own
  it('A lesson opens the editor screen', async () => {
    const user = await open();
    await user.click(screen.getByRole('tab', { name: 'Thư viện' }));
    await user.click(await screen.findByRole('button', { name: 'Mở thư viện giáo án' }));
    await user.click((await screen.findAllByRole('button', { name: 'Giao bài này' }))[1]!);
    const form = await screen.findByRole('form', { name: 'Soạn bài' });
    expect(within(form).getByText('Đang dùng giáo án Leg day, sửa nếu cần.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Giao bài này' })).not.toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: 'Thư viện' })).not.toBeInTheDocument();
  });

  // spec: Assigning goes back to Giao bài
  it('A lesson assigned goes back to Giao bài', async () => {
    const user = await open();
    await user.click(screen.getByRole('tab', { name: 'Thư viện' }));
    await user.click(await screen.findByRole('button', { name: 'Mở thư viện giáo án' }));
    await user.click((await screen.findAllByRole('button', { name: 'Giao bài này' }))[1]!);
    const form = await screen.findByRole('form', { name: 'Soạn bài' });
    await user.click(within(form).getByRole('button', { name: 'Giao bài' }));
    expect(await within(dayCard()).findByText('Đã giao bài cho Nhóm Nền tảng · T6, 27/11.')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Giao bài' })).toHaveAttribute('aria-selected', 'true');
    expect(within(dayCard()).getByRole('heading', { name: 'T6, 27/11' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Mở thư viện giáo án' })).not.toBeInTheDocument();
  });

  // spec: The editor is a screen of its own
  it('A member opens the editor screen', async () => {
    assigned = assigned.filter((a) => a.id !== 'today-dong');
    const user = await open();
    await user.click(screen.getByRole('tab', { name: 'Thành viên' }));
    await user.click(await screen.findByRole('button', { name: 'Xem hồ sơ Đông' }));
    await user.click(await screen.findByRole('button', { name: 'Giao bài riêng' }));
    const form = await screen.findByRole('form', { name: 'Soạn bài' });
    expect(within(form).getByRole('heading', { name: 'Bài mới' })).toBeInTheDocument();
    expect(within(form).getByLabelText('Giao cho')).toHaveValue('member:dong');
    expect(screen.queryByRole('button', { name: 'Giao bài riêng' })).not.toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: 'Thành viên' })).not.toBeInTheDocument();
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

  // spec: Unsaved work survives another screen
  it('Another screen', async () => {
    const user = userEvent.setup();
    renderWithQuery(<Screens />);
    await user.click(await cell('Trung cấp', 'T6, 27/11', 'chưa giao bài'));
    await user.type(note(), ' Mang dây kháng lực.');
    await user.click(screen.getByRole('button', { name: 'Sang Lịch' }));
    expect(screen.queryByRole('form', { name: 'Soạn bài' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Về Giao bài' }));
    expect(note()).toHaveValue(' Mang dây kháng lực.');
    expect(within(editor()).getByText('T6 27/11')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Bài trong ngày' })).not.toBeInTheDocument();
    // Still unsaved, so going back asks first.
    await user.click(within(editor()).getByRole('button', { name: '← Giao bài' }));
    expect(await screen.findByRole('dialog', { name: 'Bỏ bài đang soạn?' })).toBeInTheDocument();
  });

  // spec: Unsaved work survives another screen
  it('A link from Lịch', async () => {
    const user = userEvent.setup();
    renderWithQuery(<Screens />);
    await user.click(await cell('Trung cấp', 'T6, 27/11', 'chưa giao bài'));
    await user.type(note(), ' Mang dây kháng lực.');
    await user.click(screen.getByRole('button', { name: 'Sang Lịch' }));
    location.hash = '#assign/2026-11-30';
    await user.click(screen.getByRole('button', { name: 'Về Giao bài' }));
    expect(note()).toHaveValue(' Mang dây kháng lực.');
    await user.click(within(editor()).getByRole('button', { name: '← Giao bài' }));
    await user.click(within(await screen.findByRole('dialog', { name: 'Bỏ bài đang soạn?' })).getByRole('button', { name: 'Bỏ bài này' }));
    expect(within(dayCard()).getByRole('heading', { name: 'T2, 30/11' })).toBeInTheDocument();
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

  // spec: Unsaved work survives another screen
  it('The day looked at stays', async () => {
    const user = userEvent.setup();
    renderWithQuery(<Screens />);
    await user.click(await screen.findByRole('button', { name: 'T7, 28/11' }));
    await user.click(screen.getByRole('button', { name: 'Sang Lịch' }));
    await user.click(screen.getByRole('button', { name: 'Về Giao bài' }));
    expect(within(dayCard()).getByRole('heading', { name: 'T7, 28/11' })).toBeInTheDocument();
    expect(screen.queryByRole('form', { name: 'Soạn bài' })).not.toBeInTheDocument();
  });

  // spec: Unsaved work survives another screen
  it('Reloading drops the workout', async () => {
    const user = userEvent.setup();
    const first = renderWithQuery(<AssignScreen />);
    await user.click(await cell('Trung cấp', 'T6, 27/11', 'chưa giao bài'));
    await user.type(note(), ' Mang dây kháng lực.');
    first.unmount();
    renderWithQuery(<AssignScreen />);
    expect(await screen.findByText('Nhóm Trung cấp', { selector: '.asg-item b' })).toBeInTheDocument();
    expect(screen.queryByRole('form', { name: 'Soạn bài' })).not.toBeInTheDocument();
  });

  // spec: Unsaved work survives another screen
  it('Days that passed', async () => {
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
    await user.selectOptions(within(editor()).getByLabelText('Bài tập 1'), 'pullup');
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

function WithProfile() {
  const [away, setAway] = useState(false);
  return <>
    <button type="button" onClick={() => setAway(!away)}>{away ? 'Về Giao bài' : 'Sang Tôi'}</button>
    {away ? <ProfileScreen /> : <AssignScreen />}
  </>;
}

describe('AssignScreen · sign-out', () => {
  const note = () => within(editor()).getByLabelText('Ghi chú cho người tập');

  it('Vice lead keeps a draft across tabs', async () => {
    vi.mocked(h.api.me).mockResolvedValue({ ...phi, role: 'vice_lead' });
    const user = userEvent.setup();
    renderWithQuery(<WithProfile />);
    await user.click(await cell('Trung cấp', 'T5, 26/11', 'đã giao bài'));
    await user.type(note(), ' Thêm 2 hiệp.');
    await user.click(screen.getByRole('button', { name: 'Sang Tôi' }));
    await user.click(screen.getByRole('button', { name: 'Về Giao bài' }));
    expect(note()).toHaveValue('Nghỉ 2 phút giữa các hiệp. Thêm 2 hiệp.');
  });

  it('Sign-out with an unsaved workout asks first', async () => {
    const user = userEvent.setup();
    renderWithQuery(<WithProfile />);
    await user.click(await cell('Trung cấp', 'T5, 26/11', 'đã giao bài'));
    await user.type(note(), ' Thêm 2 hiệp.');
    await user.click(screen.getByRole('button', { name: 'Sang Tôi' }));
    await user.click(await screen.findByRole('button', { name: 'Đăng xuất' }));
    const dialog = await screen.findByRole('dialog', { name: 'Bỏ thay đổi?' });
    expect(within(dialog).getByText(/Thay đổi ở bài của Nhóm Trung cấp/)).toBeInTheDocument();
    expect(h.api.signOut).not.toHaveBeenCalled();
  });

  it('Keeping the workout cancels sign-out', async () => {
    const user = userEvent.setup();
    renderWithQuery(<WithProfile />);
    await user.click(await cell('Trung cấp', 'T5, 26/11', 'đã giao bài'));
    await user.type(note(), ' Thêm 2 hiệp.');
    await user.click(screen.getByRole('button', { name: 'Sang Tôi' }));
    await user.click(await screen.findByRole('button', { name: 'Đăng xuất' }));
    await user.click(within(await screen.findByRole('dialog', { name: 'Bỏ thay đổi?' })).getByRole('button', { name: 'Tiếp tục sửa' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(h.api.signOut).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Đăng xuất' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Về Giao bài' }));
    expect(note()).toHaveValue('Nghỉ 2 phút giữa các hiệp. Thêm 2 hiệp.');
  });

  it('Dropping the workout signs out', async () => {
    const user = userEvent.setup();
    const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    const wrap = (ui: ReactElement) => <ChakraProvider value={system}><QueryClientProvider client={client}>{ui}</QueryClientProvider></ChakraProvider>;
    const first = render(wrap(<WithProfile />));
    await user.click(await cell('Trung cấp', 'T5, 26/11', 'đã giao bài'));
    await user.type(note(), ' Thêm 2 hiệp.');
    await user.click(screen.getByRole('button', { name: 'Sang Tôi' }));
    await user.click(await screen.findByRole('button', { name: 'Đăng xuất' }));
    await user.click(within(await screen.findByRole('dialog', { name: 'Bỏ thay đổi?' })).getByRole('button', { name: 'Bỏ thay đổi' }));
    await waitFor(() => expect(h.api.signOut).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(client.isMutating()).toBe(0));
    first.unmount();
    render(wrap(<AssignScreen />));
    await cell('Trung cấp', 'T5, 26/11', 'đã giao bài');
    expect(screen.queryByRole('form', { name: 'Soạn bài' })).not.toBeInTheDocument();
  });
});

describe('iOS app', () => {
  const note = () => within(editor()).getByLabelText('Ghi chú cho người tập');

  // spec: Unsaved workout on the iOS app
  it('Switching tabs on iOS keeps the unsaved workout', async () => {
    iosBridge.isIosApp = true;
    const user = userEvent.setup();
    renderWithQuery(<Screens />);
    await user.click(await cell('Trung cấp', 'T6, 27/11', 'chưa giao bài'));
    await user.type(note(), ' Mang dây kháng lực.');
    await user.click(screen.getByRole('button', { name: 'Sang Lịch' }));
    await user.click(screen.getByRole('button', { name: 'Về Giao bài' }));
    expect(note()).toHaveValue(' Mang dây kháng lực.');
  });

  // spec: Unsaved workout on the iOS app
  it('Leaving the iOS app for a moment keeps the unsaved workout', async () => {
    iosBridge.isIosApp = true;
    const user = userEvent.setup();
    const first = renderWithQuery(<AssignScreen />);
    await screen.findByText('Nhóm Trung cấp', { selector: '.asg-item b' });
    await user.click(within(dayCard()).getByRole('button', { name: 'Sửa bài của Nhóm Trung cấp' }));
    await user.type(note(), ' Thêm 2 hiệp.');
    first.unmount();
    const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<ChakraProvider value={system}><QueryClientProvider client={client}><AssignScreen /></QueryClientProvider></ChakraProvider>);
    expect(await screen.findByRole('form', { name: 'Soạn bài' })).toBeInTheDocument();
    expect(note()).toHaveValue('Nghỉ 2 phút giữa các hiệp. Thêm 2 hiệp.');
    await user.click(within(editor()).getByRole('button', { name: '+ Thêm bài' }));
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });

  // spec: Unsaved workout on the iOS app
  it('Sign-out on iOS with an unsaved workout asks first', async () => {
    iosBridge.isIosApp = true;
    const user = userEvent.setup();
    renderWithQuery(<WithProfile />);
    await user.click(await cell('Trung cấp', 'T5, 26/11', 'đã giao bài'));
    await user.type(note(), ' Thêm 2 hiệp.');
    await user.click(screen.getByRole('button', { name: 'Sang Tôi' }));
    await user.click(await screen.findByRole('button', { name: 'Đăng xuất' }));
    const dialog = await screen.findByRole('dialog', { name: 'Bỏ thay đổi?' });
    expect(within(dialog).getByText(/Thay đổi ở bài của Nhóm Trung cấp/)).toBeInTheDocument();
    expect(h.api.signOut).not.toHaveBeenCalled();
    expect(h.api.unsubscribePush).not.toHaveBeenCalled();
    expect(iosBridge.iosForgetPushToken).not.toHaveBeenCalled();
  });

  // spec: Unsaved workout on the iOS app
  it('Keeping the workout at sign-out keeps notifications', async () => {
    iosBridge.isIosApp = true;
    iosBridge.iosPushToken.mockResolvedValue('ab…');
    const user = userEvent.setup();
    renderWithQuery(<WithProfile />);
    await user.click(await cell('Trung cấp', 'T5, 26/11', 'đã giao bài'));
    await user.type(note(), ' Thêm 2 hiệp.');
    await user.click(screen.getByRole('button', { name: 'Sang Tôi' }));
    await user.click(await screen.findByRole('button', { name: 'Đăng xuất' }));
    await user.click(within(await screen.findByRole('dialog', { name: 'Bỏ thay đổi?' })).getByRole('button', { name: 'Tiếp tục sửa' }));
    expect(h.api.unsubscribePush).not.toHaveBeenCalled();
    expect(iosBridge.iosForgetPushToken).not.toHaveBeenCalled();
    expect(h.api.signOut).not.toHaveBeenCalled();
  });
});
