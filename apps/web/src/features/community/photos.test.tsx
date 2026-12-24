// spec: community (Album and sharing / Post to the album), challenges (Joining a commit challenge needs a before photo,
//       One check-in per day, Creating challenges) — change add-photo-and-challenge-flows; app-shell (Vice lead role, cover removal)
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { dong, fakeApi, leo, phi } from '../../test/fakeApi';
import { renderWithQuery } from '../../test/render';
import type { Api, Challenge } from '../../shared/api/types';
import { GroupScreen } from './GroupScreen';

const h = vi.hoisted(() => ({ api: null as unknown as Api }));
vi.mock('../../shared/api', () => ({ get api() { return h.api; } }));

const photo = () => new File(['x'], 'bung.jpg', { type: 'image/jpeg' });
const core = (patch: Partial<Challenge> = {}): Challenge => ({
  id: 'core', name: 'Core 30 ngày', type: 'commit', startDay: '2026-11-20', endDay: '2026-12-19', joined: false,
  penalty: 'Chạy 5 km', progress: null, myRank: null, participants: 3, target: null, minRate: 0.75, checkedToday: false,
  myBeforePhoto: null, myAfterPhoto: null, ...patch,
});
const progress = { total: 30, need: 23, done: 6, daysLeft: 23, possible: true, passed: false, penalised: false };

beforeEach(() => { h.api = fakeApi(); });

async function open(tab: string) {
  const user = userEvent.setup();
  renderWithQuery(<GroupScreen />);
  await user.click(await screen.findByRole('tab', { name: tab }));
  return user;
}

/** Challenge tab, then the challenge's row (the list opens one challenge at a time). */
async function openChallenge(name = /Core 30 ngày/) {
  const user = await open('Challenge');
  await user.click(await screen.findByRole('button', { name }));
  return user;
}

describe('Album', () => {
  it('Post to the album', async () => {
    const user = await open('Album');
    await user.upload(await screen.findByLabelText('+ Thêm ảnh'), photo());
    await user.type(screen.getByLabelText('Chú thích'), 'Sáng nay');
    await user.click(screen.getByRole('button', { name: 'Đăng ảnh' }));
    expect(h.api.uploadPhoto).toHaveBeenCalledWith('album', expect.any(File), 'Sáng nay', null);
  });

  it('shows group photos through signed links', async () => {
    vi.mocked(h.api.album).mockResolvedValue([
      { id: 'p1', kind: 'album', path: 'g/leo/a.jpg', caption: 'Sáng nay', ownerName: 'Leo', createdAt: '2026-11-26T01:00:00Z', sessionId: null },
    ]);
    await open('Album');
    const img = await screen.findByRole('img', { name: 'Sáng nay · Leo' });
    await waitFor(() => expect(img).toHaveAttribute('src', 'https://signed.example/g/leo/a.jpg'));
  });
});

describe('Challenges', () => {
  it('Join with a before photo', async () => {
    vi.mocked(h.api.challenges).mockResolvedValue([core()]);
    const user = await openChallenge();
    expect(await screen.findByRole('button', { name: 'Tham gia challenge' })).toBeDisabled();
    await user.upload(await screen.findByLabelText(/Ảnh trước/), photo());
    await user.click(screen.getByRole('button', { name: 'Tham gia challenge' }));
    expect(h.api.uploadPhoto).toHaveBeenCalledWith('challenge_before', expect.any(File), '', null);
    await waitFor(() => expect(h.api.joinChallenge).toHaveBeenCalledWith('core', 'photo-1'));
  });

  it('Check in from the challenge card', async () => {
    vi.mocked(h.api.challenges).mockResolvedValue([core({ joined: true, progress, myBeforePhoto: 'g/leo/b.jpg' })]);
    const user = await openChallenge();
    await user.click(await screen.findByRole('button', { name: 'Check-in hôm nay' }));
    expect(h.api.logChallenge).toHaveBeenCalledWith('core', 1);
  });

  it('shows that today is done', async () => {
    vi.mocked(h.api.challenges).mockResolvedValue([core({ joined: true, progress, checkedToday: true })]);
    await openChallenge();
    expect(await screen.findByText('Hôm nay đã check-in')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Check-in hôm nay' })).not.toBeInTheDocument();
  });

  it('After photo in the last three days', async () => {
    vi.mocked(h.api.challenges).mockResolvedValue([core({ endDay: '2026-11-28', joined: true, progress: { ...progress, daysLeft: 2 } })]);
    const user = await openChallenge();
    await user.upload(await screen.findByLabelText(/Ảnh sau/), photo());
    expect(h.api.uploadPhoto).toHaveBeenCalledWith('challenge_after', expect.any(File), '', null);
    await waitFor(() => expect(h.api.setAfterPhoto).toHaveBeenCalledWith('core', 'photo-1'));
  });

  it('hides the after photo before the last three days', async () => {
    vi.mocked(h.api.challenges).mockResolvedValue([core({ joined: true, progress })]);
    await openChallenge();
    await screen.findByRole('button', { name: 'Check-in hôm nay' });
    expect(screen.queryByLabelText(/Ảnh sau/)).not.toBeInTheDocument();
  });

  it('logs a value in a total challenge', async () => {
    vi.mocked(h.api.challenges).mockResolvedValue([core({ id: 'push', name: '1000 Push-up', type: 'total', joined: true, target: 1000, penalty: null })]);
    const user = await openChallenge(/1000 Push-up/);
    await user.type(await screen.findByLabelText('Số hôm nay'), '50');
    await user.click(screen.getByRole('button', { name: 'Ghi' }));
    expect(h.api.logChallenge).toHaveBeenCalledWith('push', 50);
  });

  it('Create Core 30 ngày', async () => {
    h.api = fakeApi(phi);
    const user = await open('Challenge');
    await user.click(await screen.findByRole('button', { name: '+ Tạo challenge' }));
    await user.type(screen.getByLabelText('Tên challenge'), 'Core 30 ngày');
    await user.selectOptions(screen.getByLabelText('Loại'), 'commit');
    await user.clear(screen.getByLabelText('Bắt đầu'));
    await user.type(screen.getByLabelText('Bắt đầu'), '2026-12-01');
    await user.clear(screen.getByLabelText('Kết thúc'));
    await user.type(screen.getByLabelText('Kết thúc'), '2026-12-30');
    expect(screen.getByLabelText('Tỉ lệ tối thiểu (%)')).toHaveValue(75);
    await user.type(screen.getByLabelText('Hình phạt'), 'Chạy 5 km');
    await user.click(screen.getByRole('button', { name: 'Tạo challenge' }));
    expect(h.api.createChallenge).toHaveBeenCalledWith({
      name: 'Core 30 ngày', type: 'commit', startDay: '2026-12-01', endDay: '2026-12-30', minRate: 0.75, penalty: 'Chạy 5 km', target: null, exerciseId: null, lessonId: null, description: '', reward: '',
    });
  });

  it('members cannot create challenges', async () => {
    await open('Challenge');
    expect(screen.queryByRole('button', { name: '+ Tạo challenge' })).not.toBeInTheDocument();
  });
});

describe('Group cover photo view', () => {
  const cover = { id: 'cv', kind: 'cover' as const, path: 'g/cover.jpg', caption: '', ownerName: 'Phi Le', createdAt: '2026-11-26T01:00:00Z', sessionId: null };

  it('Vice lead sees the cover removal in the photo view', async () => {
    h.api = fakeApi(dong);
    vi.mocked(h.api.groupCover).mockResolvedValue(cover);
    const user = userEvent.setup();
    renderWithQuery(<GroupScreen />);
    await user.click(await screen.findByRole('button', { name: 'Xem ảnh bìa nhóm' }));
    await user.click(await screen.findByRole('button', { name: 'Gỡ ảnh bìa' }));
    expect(await screen.findByRole('button', { name: 'Xác nhận xóa' })).toBeInTheDocument();
  });

  it('A member still sees no leader controls', async () => {
    h.api = fakeApi(leo);
    vi.mocked(h.api.groupCover).mockResolvedValue(cover);
    const user = userEvent.setup();
    renderWithQuery(<GroupScreen />);
    await user.click(await screen.findByRole('button', { name: 'Xem ảnh bìa nhóm' }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Gỡ ảnh bìa' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Xác nhận xóa' })).not.toBeInTheDocument();
  });
});
