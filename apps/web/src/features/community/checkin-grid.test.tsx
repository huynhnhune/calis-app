// spec: challenges (Check-in day grid, Check-in grid on the card, Check-in updates the grid, Check-in grid is read-only and personal, Grid on commit and consistency challenges, Consistency challenge target, Vice lead who has not joined sees no grid) — change challenge-checkin-grid
// spec: challenges (Leaving asks first) — change challenge-polish
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { dong, fakeApi, phi } from '../../test/fakeApi';
import { renderWithQuery } from '../../test/render';
import type { Api, Challenge, CheckinDay } from '../../shared/api/types';
import { CheckinGrid } from './CheckinGrid';
import { GroupScreen } from './GroupScreen';

const h = vi.hoisted(() => ({ api: null as unknown as Api }));
vi.mock('../../shared/api', () => ({ get api() { return h.api; } }));

beforeEach(() => { h.api = fakeApi(); });

/** Consecutive days from `start`; `done` are the checked-in day numbers; `todayN` is today's cell (null: none). */
function days(start: string, total: number, done: number[], todayN: number | null): CheckinDay[] {
  const base = Date.parse(`${start}T00:00:00Z`);
  return Array.from({ length: total }, (_, i) => {
    const n = i + 1;
    const day = new Date(base + i * 86_400_000).toISOString().slice(0, 10);
    const isDone = done.includes(n);
    let state: CheckinDay['state'];
    if (todayN === null) state = isDone ? 'done' : 'missed';
    else if (n === todayN) state = isDone ? 'today_done' : 'today_open';
    else if (n < todayN) state = isDone ? 'done' : 'missed';
    else state = 'upcoming';
    return { n, day, state };
  });
}

describe('CheckinGrid', () => {
  it('Tapping a past cell checks in nothing', async () => {
    const user = userEvent.setup();
    renderWithQuery(<CheckinGrid days={days('2026-11-13', 23, [13], 14)} />);
    expect(screen.queryByRole('button', { name: /^Ngày 13/ })).toBeNull();
    const cell = screen.queryByRole('listitem', { name: /^Ngày 13,/ });
    expect(cell).not.toBeNull();
    await user.click(cell!);
    for (const fn of Object.values(h.api)) {
      if (vi.isMockFunction(fn)) expect(fn).not.toHaveBeenCalled();
    }
  });
});

const photo = () => new File(['x'], 'bung.jpg', { type: 'image/jpeg' });
const core = (patch: Partial<Challenge> = {}): Challenge => ({
  id: 'core', name: 'Core 30 ngày', type: 'commit', startDay: '2026-11-20', endDay: '2026-12-19', joined: false,
  penalty: 'Chạy 5 km', progress: null, myRank: null, participants: 3, target: null, minRate: 0.75, checkedToday: false,
  myBeforePhoto: null, myAfterPhoto: null, ...patch,
});
const thu23 = (patch: Partial<Challenge> = {}): Challenge => core({
  id: 'thu23', name: 'Thử thách 23 ngày', startDay: '2026-11-13', endDay: '2026-12-05', minRate: 0.96, ...patch,
});
const progress = { total: 30, need: 23, done: 6, daysLeft: 23, possible: true, passed: false, penalised: false };
const progress23 = { total: 23, need: 23, done: 12, daysLeft: 10, possible: false, passed: false, penalised: false };
const grid = () => screen.findByRole('list', { name: 'Ngày check-in' });

async function open(tab: string) {
  const user = userEvent.setup();
  renderWithQuery(<GroupScreen />);
  await user.click(await screen.findByRole('tab', { name: tab }));
  return user;
}

async function openChallenge(name = /Core 30 ngày/) {
  const user = await open('Challenge');
  await user.click(await screen.findByRole('button', { name }));
  return user;
}

describe('Check-in grid on the card', () => {
  it('One cell per challenge day', async () => {
    vi.mocked(h.api.challenges).mockResolvedValue([thu23({ joined: true, progress: progress23 })]);
    vi.mocked(h.api.challengeDays).mockResolvedValue(days('2026-11-13', 23, [], 14));
    await openChallenge(/Thử thách 23 ngày/);
    const cells = within(await grid()).getAllByRole('listitem');
    expect(cells).toHaveLength(23);
    expect(cells[0]).toHaveAccessibleName(/^Ngày 1,/);
    expect(cells[22]).toHaveAccessibleName(/^Ngày 23,/);
  });

  it('Checked cells match the day count', async () => {
    vi.mocked(h.api.challenges).mockResolvedValue([core({ joined: true, progress: { ...progress, done: 2, daysLeft: 28 } })]);
    vi.mocked(h.api.challengeDays).mockResolvedValue(days('2026-11-20', 30, [1, 2], 7));
    await openChallenge();
    const list = await grid();
    expect(within(list).getAllByRole('listitem')).toHaveLength(30);
    expect(within(list).queryAllByRole('listitem', { name: /: đã check-in$/ })).toHaveLength(2);
    expect(screen.getByRole('article', { name: 'Core 30 ngày' })).toHaveTextContent('2/23 ngày cần đạt');
  });

  it('Card order is pill, grid, line, button', async () => {
    vi.mocked(h.api.challenges).mockResolvedValue([core({ joined: true, progress: { ...progress, done: 0, daysLeft: 28 } })]);
    vi.mocked(h.api.challengeDays).mockResolvedValue(days('2026-11-20', 30, [], 7));
    await openChallenge();
    const list = await grid();
    const pill = screen.getByText('Đang thực hiện');
    const line = screen.getByText('0/23 ngày').closest('p')!;
    const button = screen.getByRole('button', { name: 'Check-in hôm nay' });
    expect(pill.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(list.compareDocumentPosition(line) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(line.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(line).toHaveTextContent('0/23 ngày cần đạt · còn 28 ngày');
  });

  it('Grid shows a loading text', async () => {
    vi.mocked(h.api.challenges).mockResolvedValue([core({ joined: true, progress })]);
    vi.mocked(h.api.challengeDays).mockReturnValue(new Promise<CheckinDay[]>(() => {}));
    await openChallenge();
    expect(await screen.findByText('Đang tải ngày check-in…')).toBeInTheDocument();
  });

  it('Grid load failure keeps check-in usable', async () => {
    vi.mocked(h.api.challenges).mockResolvedValue([core({ joined: true, progress })]);
    vi.mocked(h.api.challengeDays).mockRejectedValue(new Error('boom'));
    const user = await openChallenge();
    expect(await screen.findByRole('alert')).toHaveTextContent('Có lỗi xảy ra, thử lại sau nhé.');
    expect(screen.queryByRole('list', { name: 'Ngày check-in' })).toBeNull();
    expect(screen.getByRole('article', { name: 'Core 30 ngày' })).toHaveTextContent('6/23 ngày cần đạt');
    const button = screen.getByRole('button', { name: 'Check-in hôm nay' });
    expect(button).toBeEnabled();
    await user.click(button);
    expect(h.api.logChallenge).toHaveBeenCalledWith('core', 1);
  });

  it('Grid appears right after joining', async () => {
    vi.mocked(h.api.challenges).mockResolvedValue([core({ joined: false })]);
    vi.mocked(h.api.joinChallenge).mockImplementation(async () => { vi.mocked(h.api.challenges).mockResolvedValue([core({ joined: true, progress })]); });
    vi.mocked(h.api.challengeDays).mockResolvedValue(days('2026-11-20', 30, [], 7));
    const user = await openChallenge();
    expect(screen.queryByRole('list', { name: 'Ngày check-in' })).toBeNull();
    await user.upload(await screen.findByLabelText(/Ảnh trước/), photo());
    await user.click(screen.getByRole('button', { name: 'Tham gia challenge' }));
    expect(within(await grid()).getAllByRole('listitem')).toHaveLength(30);
  });

  it('Check-in marks today in the grid', async () => {
    vi.mocked(h.api.challenges).mockResolvedValue([core({ joined: true, progress })]);
    vi.mocked(h.api.logChallenge).mockImplementation(async () => {
      vi.mocked(h.api.challenges).mockResolvedValue([core({ joined: true, progress, checkedToday: true })]);
      vi.mocked(h.api.challengeDays).mockResolvedValue(days('2026-11-20', 30, [7], 7));
    });
    vi.mocked(h.api.challengeDays).mockResolvedValue(days('2026-11-20', 30, [], 7));
    const user = await openChallenge();
    await user.click(await screen.findByRole('button', { name: 'Check-in hôm nay' }));
    expect(h.api.logChallenge).toHaveBeenCalledWith('core', 1);
    expect(await screen.findByRole('listitem', { name: 'Ngày 7, 26/11: hôm nay, đã check-in' })).toBeInTheDocument();
    expect(screen.getByText('Hôm nay đã check-in')).toBeInTheDocument();
  });

  it('Failed check-in leaves today unchecked', async () => {
    vi.mocked(h.api.challenges).mockResolvedValue([core({ joined: true, progress })]);
    vi.mocked(h.api.challengeDays).mockResolvedValue(days('2026-11-20', 30, [], 7));
    vi.mocked(h.api.logChallenge).mockRejectedValue(new Error('boom'));
    const user = await openChallenge();
    await user.click(await screen.findByRole('button', { name: 'Check-in hôm nay' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Có lỗi xảy ra, thử lại sau nhé.');
    expect(screen.getByRole('listitem', { name: 'Ngày 7, 26/11: hôm nay, chưa check-in' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Check-in hôm nay' })).toBeEnabled();
  });

  it('Member who has not joined sees no grid', async () => {
    vi.mocked(h.api.challenges).mockResolvedValue([core({ joined: false })]);
    await openChallenge();
    expect(await screen.findByRole('button', { name: 'Tham gia challenge' })).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Ngày check-in' })).toBeNull();
    expect(h.api.challengeDays).not.toHaveBeenCalled();
  });

  it('Leader who has not joined sees no grid', async () => {
    h.api = fakeApi(phi);
    vi.mocked(h.api.challenges).mockResolvedValue([thu23({ joined: false })]);
    await openChallenge(/Thử thách 23 ngày/);
    expect(await screen.findByRole('button', { name: 'Tham gia challenge' })).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Ngày check-in' })).toBeNull();
    expect(h.api.challengeDays).not.toHaveBeenCalled();
  });

  it('Vice lead who has not joined sees no grid', async () => {
    h.api = fakeApi(dong);
    vi.mocked(h.api.challenges).mockResolvedValue([thu23({ joined: false })]);
    await openChallenge(/Thử thách 23 ngày/);
    expect(await screen.findByRole('button', { name: 'Tham gia challenge' })).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Ngày check-in' })).toBeNull();
    expect(h.api.challengeDays).not.toHaveBeenCalled();
  });

  it('Total challenge shows no grid', async () => {
    vi.mocked(h.api.challenges).mockResolvedValue([core({ id: 'push', name: '1000 Push-up', type: 'total', joined: true, target: 1000, penalty: null, minRate: null })]);
    await openChallenge(/1000 Push-up/);
    expect(await screen.findByLabelText('Số hôm nay')).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Ngày check-in' })).toBeNull();
    expect(h.api.challengeDays).not.toHaveBeenCalled();
  });

  it('Progress challenge shows no grid', async () => {
    vi.mocked(h.api.challenges).mockResolvedValue([core({ id: 'plank', name: 'Plank 60s', type: 'progress', joined: true, penalty: null, minRate: null, progress })]);
    await openChallenge(/Plank 60s/);
    expect(await screen.findByLabelText('Kết quả mới')).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Ngày check-in' })).toBeNull();
    expect(h.api.challengeDays).not.toHaveBeenCalled();
  });

  it('Grid replaces the progress bar', async () => {
    vi.mocked(h.api.challenges).mockResolvedValue([thu23({ joined: true, progress: progress23 })]);
    vi.mocked(h.api.challengeDays).mockResolvedValue(days('2026-11-13', 23, Array.from({ length: 12 }, (_, i) => i + 1), 14));
    await openChallenge(/Thử thách 23 ngày/);
    await grid();
    expect(document.querySelector('.commit-progress')).toBeNull();
    expect(document.querySelector('[title^="Mốc"]')).toBeNull();
    expect(screen.getByText('Không thể đạt 96%')).toBeInTheDocument();
    expect(screen.getByRole('article', { name: 'Thử thách 23 ngày' })).toHaveTextContent('12/23 ngày cần đạt · còn 10 ngày');
  });
});

const consistency = (patch: Partial<Challenge> = {}): Challenge => core({
  id: 'cons', name: 'Chăm chỉ 26 ngày', type: 'consistency', minRate: null, penalty: null, progress: null,
  target: 26, myCheckins: 2, joined: true, startDay: '2026-11-22', endDay: '2026-12-21', ...patch,
});

describe('Consistency challenge grid and target', () => {
  it('Consistency challenge shows the grid', async () => {
    vi.mocked(h.api.challenges).mockResolvedValue([consistency()]);
    vi.mocked(h.api.challengeDays).mockResolvedValue(days('2026-11-22', 26, [1, 3], 5));
    await openChallenge(/Chăm chỉ 26 ngày/);
    const cells = within(await grid()).getAllByRole('listitem');
    expect(cells).toHaveLength(26);
    expect(cells[0]).toHaveAccessibleName('Ngày 1, 22/11: đã check-in');
    expect(cells[1]).toHaveAccessibleName('Ngày 2, 23/11: không check-in');
    expect(cells[4]).toHaveAccessibleName('Ngày 5, 26/11: hôm nay, chưa check-in');
  });

  it('Consistency summary line shows the target', async () => {
    vi.mocked(h.api.challenges).mockResolvedValue([consistency()]);
    vi.mocked(h.api.challengeDays).mockResolvedValue(days('2026-11-22', 26, [1, 3], 5));
    await openChallenge(/Chăm chỉ 26 ngày/);
    const list = await grid();
    const line = screen.getByText('2/26 ngày').closest('p')!;
    const button = screen.getByRole('button', { name: 'Check-in hôm nay' });
    expect(screen.getByRole('heading', { name: 'Tiến độ của bạn' })).toBeInTheDocument();
    expect(screen.queryByText('Đang thực hiện')).toBeNull();
    expect(screen.queryByText('Đã đạt yêu cầu')).toBeNull();
    expect(screen.queryByText('Không thể đạt')).toBeNull();
    expect(list.compareDocumentPosition(line) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(line.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('Leaving a consistency challenge hides the grid', async () => {
    let joined = true;
    vi.mocked(h.api.challenges).mockImplementation(async () => [consistency({ joined })]);
    vi.mocked(h.api.leaveChallenge).mockImplementation(async () => { joined = false; });
    vi.mocked(h.api.challengeDays).mockResolvedValue(days('2026-11-22', 26, [1, 3], 5));
    const user = await openChallenge(/Chăm chỉ 26 ngày/);
    await grid();
    await user.click(screen.getByRole('button', { name: 'Rời challenge' }));
    await user.click(screen.getByRole('button', { name: 'Xác nhận rời' }));
    expect(h.api.leaveChallenge).toHaveBeenCalledWith('cons');
    await waitFor(() => expect(screen.queryByRole('list', { name: 'Ngày check-in' })).toBeNull());
    expect(screen.getByRole('button', { name: 'Tham gia challenge' })).toBeInTheDocument();
  });

  it('Old consistency challenge without a target', async () => {
    vi.mocked(h.api.challenges).mockResolvedValue([consistency({ target: null })]);
    vi.mocked(h.api.challengeDays).mockResolvedValue(days('2026-11-22', 26, [1, 3], 5));
    await openChallenge(/Chăm chỉ 26 ngày/);
    await grid();
    expect(screen.getByRole('article', { name: 'Chăm chỉ 26 ngày' })).toHaveTextContent('2 ngày đã check-in');
    expect(screen.queryByText(/\/26 ngày/)).toBeNull();
  });

  it('Create form asks for a consistency target', async () => {
    h.api = fakeApi(phi);
    const user = await open('Challenge');
    await user.click(await screen.findByRole('button', { name: '+ Tạo challenge' }));
    await user.type(screen.getByLabelText('Tên challenge'), 'Chăm chỉ 26 ngày');
    expect(screen.queryByLabelText('Mục tiêu (số ngày)')).toBeNull();
    await user.selectOptions(screen.getByLabelText('Loại'), 'consistency');
    const target = screen.getByLabelText('Mục tiêu (số ngày)');
    const create = screen.getByRole('button', { name: 'Tạo challenge' });
    expect(create).toBeDisabled();
    await user.type(target, '0');
    expect(create).toBeDisabled();
    await user.clear(target);
    await user.type(target, '2.5');
    expect(create).toBeDisabled();
    await user.clear(target);
    await user.type(target, '26');
    expect(create).toBeEnabled();
  });

  it('Create consistency challenge with a target', async () => {
    h.api = fakeApi(phi);
    vi.mocked(h.api.challenges).mockResolvedValue([consistency({ joined: true, myCheckins: 0, target: 26 })]);
    const user = await open('Challenge');
    await user.click(await screen.findByRole('button', { name: '+ Tạo challenge' }));
    await user.type(screen.getByLabelText('Tên challenge'), 'Chăm chỉ 26 ngày');
    await user.selectOptions(screen.getByLabelText('Loại'), 'consistency');
    await user.type(screen.getByLabelText('Mục tiêu (số ngày)'), '26');
    await user.click(screen.getByRole('button', { name: 'Tạo challenge' }));
    expect(h.api.createChallenge).toHaveBeenCalledWith(expect.objectContaining({ type: 'consistency', target: 26 }));
    await user.click(await screen.findByRole('button', { name: /Chăm chỉ 26 ngày/ }));
    expect(await screen.findByText('0/26 ngày')).toBeInTheDocument();
  });
});
