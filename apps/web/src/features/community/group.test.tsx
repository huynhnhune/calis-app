// spec: community (Automatic feed events, Reactions and comments), challenges (Commitment progress, Joining a commit challenge needs a before photo), app-shell (Vice lead role)
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { dong, fakeApi, leo, phi } from '../../test/fakeApi';
import { renderWithQuery } from '../../test/render';
import type { Api } from '../../shared/api/types';
import { GroupScreen } from './GroupScreen';

const h = vi.hoisted(() => ({ api: null as unknown as Api }));
vi.mock('../../shared/api', () => ({ get api() { return h.api; } }));

beforeEach(() => {
  h.api = fakeApi();
  vi.mocked(h.api.feed).mockResolvedValue([{
    id: 'e1', actorId: 'dong', actorName: 'Đông', kind: 'pr', payload: { test: 'dips', value: 15, previous: 13 },
    createdAt: '2026-11-26T10:00:00Z', reactions: { fire: ['phi'] }, comments: [],
  }]);
});

describe('GroupScreen', () => {
  it('shows the group cover, member count, and leader cover picker', async () => {
    h.api = fakeApi(phi);
    vi.mocked(h.api.roster).mockResolvedValue([
      { userId: 'leo', name: 'Leo Nguyen', level: 'adv', status: 'none', done: false },
    ]);
    const user = userEvent.setup();
    renderWithQuery(<GroupScreen />);
    expect(await screen.findByText('1 thành viên')).toBeInTheDocument();

    const file = new File(['cover'], 'cover.jpg', { type: 'image/jpeg' });
    await user.upload(screen.getByLabelText('Thêm ảnh'), file);
    expect(h.api.uploadPhoto).toHaveBeenCalledWith('cover', file, '', null);
  });

  it('writes feed events as Vietnamese sentences with the actor in bold, without repeating the kind', async () => {
    renderWithQuery(<GroupScreen />);
    const post = await screen.findByRole('article');
    expect(post).toHaveTextContent('Đông phá kỷ lục Max Dips: 15 (cũ 13)');
    expect(within(post).getByText('Đông').tagName).toBe('B');
    expect(within(post).queryByText(/^Kỷ lục/)).not.toBeInTheDocument();
  });

  it('toggles a reaction and marks the ones I gave', async () => {
    const user = userEvent.setup();
    vi.mocked(h.api.feed).mockResolvedValue([{
      id: 'e1', actorId: 'dong', actorName: 'Đông', kind: 'pr', payload: { test: 'dips', value: 15, previous: 13 },
      createdAt: '2026-11-26T10:00:00Z', reactions: { fire: ['phi'], muscle: ['leo'] }, comments: [],
    }]);
    renderWithQuery(<GroupScreen />);
    await user.click(await screen.findByRole('button', { name: '🔥 1' }));
    expect(h.api.toggleReaction).toHaveBeenCalledWith('e1', 'fire');
    expect(screen.getByRole('button', { name: '💪 1' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: '🔥 1' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('opens comments and adds one (community / Reactions and comments)', async () => {
    const user = userEvent.setup();
    renderWithQuery(<GroupScreen />);
    await user.click(await screen.findByRole('button', { name: 'Bình luận' }));
    await user.type(screen.getByLabelText('Bình luận'), 'Đỉnh quá');
    await user.click(screen.getByRole('button', { name: 'Gửi' }));
    expect(h.api.addComment).toHaveBeenCalledWith('e1', 'Đỉnh quá');
  });

  it('shows commitment progress against days needed', async () => {
    const user = userEvent.setup();
    vi.mocked(h.api.challenges).mockResolvedValue([{
      id: 'c1', name: 'Core 30 ngày', type: 'commit', startDay: '2026-11-26', endDay: '2026-12-25', joined: true,
      penalty: 'Bao nước', progress: { total: 30, need: 23, done: 0, daysLeft: 30, possible: true, passed: false, penalised: false },
      myRank: null, participants: 4, target: null, minRate: 0.75, checkedToday: false, myBeforePhoto: null, myAfterPhoto: null,
    }]);
    renderWithQuery(<GroupScreen />);
    await user.click(await screen.findByRole('tab', { name: 'Challenge' }));
    const row = await screen.findByRole('button', { name: /Core 30 ngày/ });
    expect(row).toHaveTextContent('Còn 29 ngày');
    expect(row).toHaveTextContent('4 tham gia · cần ≥ 75% số ngày');
    await user.click(row);
    expect(await screen.findByText('0/23 ngày')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '← Tất cả challenge' }));
    expect(await screen.findByRole('button', { name: /Core 30 ngày/ })).toBeInTheDocument();
  });

  it('labels upcoming challenges and folds ended ones', async () => {
    const user = userEvent.setup();
    const base = { type: 'total' as const, joined: false, penalty: null, progress: null, myRank: null, participants: 2, target: 3000,
      minRate: null, checkedToday: false, myBeforePhoto: null, myAfterPhoto: null };
    vi.mocked(h.api.challenges).mockResolvedValue([
      { ...base, id: 'c2', name: 'Tháng 1', startDay: '2027-01-01', endDay: '2027-01-31' },
      { ...base, id: 'c3', name: 'Tháng 10', startDay: '2026-10-01', endDay: '2026-10-31' },
    ]);
    renderWithQuery(<GroupScreen />);
    await user.click(await screen.findByRole('tab', { name: 'Challenge' }));
    expect(await screen.findByRole('heading', { name: 'Sắp tới' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Tháng 1(?!0)/ })).toHaveTextContent('Bắt đầu 01/01');
    expect(screen.getByText('Đã kết thúc (1)')).toBeInTheDocument();
  });

  it('adds an album photo from a full-width button', async () => {
    const user = userEvent.setup();
    renderWithQuery(<GroupScreen />);
    await user.click(await screen.findByRole('tab', { name: 'Album' }));
    expect(await screen.findByText(/Chưa có ảnh nào/)).toBeInTheDocument();
    const file = new File(['x'], 'sang.jpg', { type: 'image/jpeg' });
    await user.upload(screen.getByLabelText('+ Thêm ảnh'), file);
    await user.click(screen.getByRole('button', { name: 'Đăng ảnh' }));
    expect(h.api.uploadPhoto).toHaveBeenCalledWith('album', file, '', null);
  });

  it('Vice lead sees challenge creation and the cover control', async () => {
    h.api = fakeApi(dong);
    vi.mocked(h.api.groupCover).mockResolvedValue({ id: 'cv', kind: 'cover', path: 'g/cover.jpg', caption: '', ownerName: 'Phi Le', createdAt: '2026-11-26T01:00:00Z', sessionId: null });
    const user = userEvent.setup();
    renderWithQuery(<GroupScreen />);
    expect(await screen.findByText('Đổi ảnh')).toBeInTheDocument();
    await user.click(await screen.findByRole('tab', { name: 'Challenge' }));
    expect(await screen.findByRole('button', { name: '+ Tạo challenge' })).toBeInTheDocument();
  });

  it('A member still sees no leader controls', async () => {
    h.api = fakeApi(leo);
    vi.mocked(h.api.groupCover).mockResolvedValue({ id: 'cv', kind: 'cover', path: 'g/cover.jpg', caption: '', ownerName: 'Phi Le', createdAt: '2026-11-26T01:00:00Z', sessionId: null });
    const user = userEvent.setup();
    renderWithQuery(<GroupScreen />);
    expect(await screen.findByRole('button', { name: 'Xem ảnh bìa nhóm' })).toBeInTheDocument();
    expect(screen.queryByText('Đổi ảnh')).not.toBeInTheDocument();
    expect(screen.queryByText('Thêm ảnh')).not.toBeInTheDocument();
    await user.click(await screen.findByRole('tab', { name: 'Challenge' }));
    expect(await screen.findByText('Chưa có challenge nào.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '+ Tạo challenge' })).not.toBeInTheDocument();
  });

  it('Join section names who sees the photos', async () => {
    vi.mocked(h.api.challenges).mockResolvedValue([{
      id: 'c1', name: 'Core 30 ngày', type: 'commit', startDay: '2026-12-01', endDay: '2026-12-30', joined: false,
      penalty: 'Bao nước', progress: null, myRank: null, participants: 4, target: null, minRate: 0.75, checkedToday: false,
      myBeforePhoto: null, myAfterPhoto: null,
    }]);
    const user = userEvent.setup();
    renderWithQuery(<GroupScreen />);
    await user.click(await screen.findByRole('tab', { name: 'Challenge' }));
    await user.click(await screen.findByRole('button', { name: /Core 30 ngày/ }));
    expect(await screen.findByText('Nộp ảnh trước khi bắt đầu. Ảnh chỉ bạn, trưởng nhóm và vice lead xem được.')).toBeInTheDocument();
    expect(screen.getByText('Ảnh trước · chỉ bạn, trưởng nhóm và vice lead xem')).toBeInTheDocument();
  });
});

// spec: change fix-app-feedback — community (Automatic feed events)
describe('GroupScreen · fix-app-feedback', () => {
  it('A feed that fails to load says so', async () => {
    vi.mocked(h.api.feed).mockRejectedValue(new Error('more than one relationship was found'));
    renderWithQuery(<GroupScreen />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Không tải được bảng tin.');
  });
});
