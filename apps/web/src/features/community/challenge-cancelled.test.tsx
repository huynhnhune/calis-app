// spec: challenges (Cancelled challenge is frozen, Cancelled challenge in the list and on its page, Cancelled challenge keeps its data, New apps never show a penalty for a cancelled challenge, Cancelling while others act, Saving after the challenge changed) — change edit-challenge
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { dong, fakeApi, leo, phi } from '../../test/fakeApi';
import { renderWithQuery } from '../../test/render';
import type { Api, Challenge, CheckinDay } from '../../shared/api/types';
import { Challenges } from './Challenges';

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

const core = (patch: Partial<Challenge> = {}): Challenge => ({
  id: 'core', name: 'Core 30 ngày', type: 'commit', startDay: '2026-11-20', endDay: '2026-12-19', joined: false,
  penalty: 'Chạy 5 km', progress: null, myRank: null, participants: 3, target: null, minRate: 0.75, checkedToday: false,
  myBeforePhoto: null, myAfterPhoto: null, ...patch,
});
const thu23 = (patch: Partial<Challenge> = {}): Challenge => core({
  id: 'thu23', name: 'Thử thách 23 ngày', startDay: '2026-11-13', endDay: '2026-12-05', minRate: 0.96, ...patch,
});
const consistency = (patch: Partial<Challenge> = {}): Challenge => core({
  id: 'cons', name: 'Chăm chỉ 30 ngày', type: 'consistency', minRate: null, penalty: null, progress: null,
  target: 30, myCheckins: 2, joined: true, startDay: '2026-11-20', endDay: '2026-12-19', cancelledOn: '2026-11-23', ...patch,
});
const progress = { total: 30, need: 23, done: 6, daysLeft: 23, possible: true, passed: false, penalised: false };
const cancelledProgress = { total: 23, need: 23, done: 12, daysLeft: 0, possible: false, passed: false, penalised: false };

function openPage(id: string) {
  return renderWithQuery(<Challenges open={id} onOpen={vi.fn()} />);
}

describe('Cancelled challenge page', () => {
  it('Cancelled challenge page has no actions', async () => {
    h.api = fakeApi(dong);
    vi.mocked(h.api.challenges).mockResolvedValue([consistency()]);
    vi.mocked(h.api.challengeDays).mockResolvedValue(days('2026-11-20', 30, [1, 2], null));
    openPage('cons');
    expect(await screen.findByRole('article', { name: 'Chăm chỉ 30 ngày' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Check-in hôm nay' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Rời challenge' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Sửa challenge' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Xóa challenge' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Hủy challenge' })).toBeNull();
  });

  it('Member who had not joined cannot join a cancelled challenge', async () => {
    vi.mocked(h.api.challenges).mockResolvedValue([core({ cancelledOn: '2026-11-23', joined: false })]);
    openPage('core');
    expect(await screen.findByRole('article', { name: 'Core 30 ngày' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Tham gia challenge' })).toBeNull();
    expect(screen.queryByText('Tham gia challenge')).toBeNull();
    expect(screen.queryByLabelText(/Ảnh trước/)).toBeNull();
  });

  it('Participant page of a cancelled commit challenge', async () => {
    h.api = fakeApi(dong);
    vi.mocked(h.api.challenges).mockResolvedValue([thu23({ cancelledOn: '2026-11-20', joined: true, progress: cancelledProgress })]);
    vi.mocked(h.api.challengeDays).mockResolvedValue(days('2026-11-13', 23, Array.from({ length: 12 }, (_, i) => i + 1), null));
    openPage('thu23');
    const article = await screen.findByRole('article', { name: 'Thử thách 23 ngày' });
    expect(within(article).getAllByText('Đã hủy')).toHaveLength(1);
    expect(article).toHaveTextContent('12/23 ngày cần đạt · còn 0 ngày');
    expect(article).toHaveTextContent('Dữ liệu được giữ lại, không ai bị phạt.');
    expect(document.body).not.toHaveTextContent('Không thể đạt');
    expect(document.body).not.toHaveTextContent('Chưa đạt');
    expect(document.body).not.toHaveTextContent('Hình phạt');
  });

  it('Participant who had reached the minimum before the cancel', async () => {
    vi.mocked(h.api.challenges).mockResolvedValue([core({
      cancelledOn: '2026-11-23', joined: true, progress: { total: 30, need: 23, done: 23, daysLeft: 0, possible: true, passed: true, penalised: false },
    })]);
    vi.mocked(h.api.challengeDays).mockResolvedValue(days('2026-11-20', 30, [], null));
    openPage('core');
    const article = await screen.findByRole('article', { name: 'Core 30 ngày' });
    expect(within(article).getByText('Đã hủy')).toBeInTheDocument();
    expect(screen.queryByText('Đã đạt yêu cầu')).toBeNull();
  });

  it('Non-participant page of a cancelled challenge', async () => {
    vi.mocked(h.api.challenges).mockResolvedValue([consistency({ joined: false, myCheckins: 0 })]);
    openPage('cons');
    const article = await screen.findByRole('article', { name: 'Chăm chỉ 30 ngày' });
    expect(screen.getByText('Đã hủy')).toBeInTheDocument();
    expect(article).toHaveTextContent('Dữ liệu được giữ lại, không ai bị phạt.');
  });

  it('Commitment photos stay visible to the leader', async () => {
    h.api = fakeApi(phi);
    vi.mocked(h.api.challenges).mockResolvedValue([core({ cancelledOn: '2026-11-23', joined: true, myBeforePhoto: 'before-leo', progress })]);
    vi.mocked(h.api.challengeParticipantPhotos).mockResolvedValue([{ userId: leo.id, name: 'Leo', before: 'before-leo', after: null }]);
    vi.mocked(h.api.challengeDays).mockResolvedValue(days('2026-11-20', 30, [], null));
    openPage('core');
    expect(await screen.findByRole('heading', { name: 'Ảnh cam kết của thành viên' })).toBeInTheDocument();
    expect(await screen.findByAltText('Ảnh trước của Leo')).toBeInTheDocument();
  });

  it('New app shows no penalty for a cancelled challenge', async () => {
    h.api = fakeApi(dong);
    vi.mocked(h.api.challenges).mockResolvedValue([thu23({
      endDay: '2026-11-25', cancelledOn: '2026-11-20', joined: true, progress: cancelledProgress, penalty: 'Chạy 5 km',
    })]);
    vi.mocked(h.api.challengeDays).mockResolvedValue(days('2026-11-13', 23, [], null));
    openPage('thu23');
    expect(await screen.findByRole('article', { name: 'Thử thách 23 ngày' })).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent('Chạy 5 km');
    expect(document.body).not.toHaveTextContent('Dưới 96%');
    expect(document.body).not.toHaveTextContent('Hình phạt');
    expect(document.body).not.toHaveTextContent('Chưa đạt');
    expect(document.body).not.toHaveTextContent('Không thể đạt');
  });

  it('Check-in after the cancel is refused', async () => {
    const user = userEvent.setup();
    vi.mocked(h.api.challenges).mockResolvedValue([core({ joined: true, progress })]);
    vi.mocked(h.api.challengeDays).mockResolvedValue(days('2026-11-20', 30, [], 7));
    vi.mocked(h.api.logChallenge).mockRejectedValue(new Error('this challenge was cancelled and is not running'));
    openPage('core');
    await user.click(await screen.findByRole('button', { name: 'Check-in hôm nay' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Challenge đã hủy nên không thay đổi được nữa.');
    expect(screen.getByRole('listitem', { name: 'Ngày 7, 26/11: hôm nay, chưa check-in' })).toBeInTheDocument();
  });

  it('Open page of a deleted challenge shows the list', async () => {
    vi.mocked(h.api.challenges).mockResolvedValue([core({ id: 'other', name: 'Core 30 ngày' })]);
    openPage('deleted-id');
    expect(await screen.findByRole('button', { name: /Core 30 ngày/ })).toBeInTheDocument();
    expect(screen.queryByText(/Không bỏ buổi/)).toBeNull();
  });
});

describe('Cancelled challenge in the list', () => {
  it('Cancelled challenge sits in the ended fold with the pill Đã hủy', async () => {
    vi.mocked(h.api.challenges).mockResolvedValue([
      core({ id: 'live', name: 'Core 30 ngày', joined: true, progress }),
      core({ id: 'old', name: 'Thử thách cũ', startDay: '2026-10-01', endDay: '2026-10-30', penalty: null, minRate: null }),
      consistency({ cancelledOn: '2026-11-23' }),
    ]);
    const { container } = openPage('');
    expect(await screen.findByText('Đã kết thúc (2)')).toBeInTheDocument();
    const row = screen.getByRole('button', { name: /Chăm chỉ 30 ngày/ });
    expect(row).toHaveTextContent('Đã hủy');
    expect(row.querySelector('.bar')).toBeNull();
    expect(container.querySelectorAll('.bar')).toHaveLength(1);
  });

  it('Cancelled challenge past its end day keeps Đã hủy', async () => {
    vi.mocked(h.api.challenges).mockResolvedValue([
      consistency({ startDay: '2026-11-01', endDay: '2026-11-20', cancelledOn: '2026-11-10' }),
    ]);
    openPage('');
    const row = await screen.findByRole('button', { name: /Chăm chỉ 30 ngày/ });
    expect(row).toHaveTextContent('Đã hủy');
    expect(row).not.toHaveTextContent('Đã kết thúc');
  });
});
