// spec: community (Download a group photo, Download stays apart from delete, A failed download keeps the enlarged view usable, No download for challenge photos or the group cover) — change photo-download
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, leo, phi } from '../../test/fakeApi';
import { renderWithQuery } from '../../test/render';
import type { Api, Challenge, Photo } from '../../shared/api/types';
import { GroupScreen } from './GroupScreen';

const h = vi.hoisted(() => ({ api: null as unknown as Api }));
vi.mock('../../shared/api', () => ({ get api() { return h.api; } }));

const core = (patch: Partial<Challenge> = {}): Challenge => ({
  id: 'core', name: 'Core 30 ngày', type: 'commit', startDay: '2026-11-20', endDay: '2026-12-19', joined: false,
  penalty: 'Chạy 5 km', progress: null, myRank: null, participants: 3, target: null, minRate: 0.75, checkedToday: false,
  myBeforePhoto: null, myAfterPhoto: null, ...patch,
});
const progress = { total: 30, need: 23, done: 6, daysLeft: 23, possible: true, passed: false, penalised: false };

const vyPhoto: Photo = { id: 'p1', ownerId: 'vy', kind: 'album', path: 'g/leo/a.jpg', caption: 'Sáng nay', ownerName: 'Vy', createdAt: '2026-11-26T01:00:00Z', sessionId: null };
const leoPhoto: Photo = { id: 'p2', kind: 'album', path: 'g/leo/a.jpg', caption: 'Của tôi', ownerName: 'Leo', createdAt: '2026-11-26T01:00:00Z', sessionId: null };

const clicked: string[] = [];
let clickSpy: ReturnType<typeof vi.spyOn> | null = null;

beforeEach(() => {
  h.api = fakeApi();
  URL.createObjectURL = vi.fn(() => 'blob:x');
  URL.revokeObjectURL = vi.fn();
  clicked.length = 0;
  clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { clicked.push(this.download); });
});

afterEach(() => {
  clickSpy?.mockRestore();
  clickSpy = null;
});

async function openAlbum(photo: Photo, me = leo) {
  h.api = fakeApi(me);
  vi.mocked(h.api.album).mockResolvedValue([photo]);
  const user = userEvent.setup();
  renderWithQuery(<GroupScreen />);
  await user.click(await screen.findByRole('tab', { name: 'Album' }));
  await user.click(await screen.findByRole('button', { name: `Xem ảnh của ${photo.ownerName}` }));
  return user;
}

describe('Download a group photo', () => {
  it('Member downloads another member\'s album photo', async () => {
    const user = await openAlbum(vyPhoto);
    await user.click(await screen.findByRole('button', { name: 'Tải về' }));
    await waitFor(() => expect(clicked).toHaveLength(1));
    expect(clicked[0]).toMatch(/^calis-lvt-[a-z0-9]+\.jpg$/);
    expect(h.api.downloadPhoto).toHaveBeenCalledWith('album', 'g/leo/a.jpg');
    expect(screen.getByRole('dialog', { name: 'Ảnh phóng to' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Xóa ảnh' })).not.toBeInTheDocument();
  });

  it('Member downloads a session photo from Bảng tin', async () => {
    h.api = fakeApi(leo);
    const session: Photo = { id: 's1', kind: 'session', path: 'g/vy/s.jpg', caption: '', ownerName: 'Vy', createdAt: '2026-11-26T01:00:00Z', sessionId: 'sess1' };
    vi.mocked(h.api.album).mockResolvedValue([session]);
    vi.mocked(h.api.feed).mockResolvedValue([{
      id: 'e1', actorId: 'vy', actorName: 'Vy', kind: 'photo', payload: { photo_id: 's1' },
      createdAt: '2026-11-26T10:00:00Z', reactions: {}, comments: [],
    }]);
    const user = userEvent.setup();
    renderWithQuery(<GroupScreen />);
    await user.click(await screen.findByRole('button', { name: 'Xem ảnh lớn' }));
    await user.click(await screen.findByRole('button', { name: 'Tải về' }));
    await waitFor(() => expect(clicked).toHaveLength(1));
    expect(h.api.downloadPhoto).toHaveBeenCalledWith('session', 'g/vy/s.jpg');
  });

  it('Enlarged view says the download is resized', async () => {
    await openAlbum(vyPhoto);
    const note = await screen.findByText('Ảnh tải về là bản đã thu nhỏ, cạnh dài tối đa 1600 px.');
    expect(note.tagName).toBe('P');
    expect(screen.getAllByText('Ảnh tải về là bản đã thu nhỏ, cạnh dài tối đa 1600 px.')).toHaveLength(1);
  });

  it('Download after the photo link expired', async () => {
    const user = await openAlbum(vyPhoto);
    const urlCallsBefore = vi.mocked(h.api.photoUrl).mock.calls.length;
    await user.click(await screen.findByRole('button', { name: 'Tải về' }));
    await waitFor(() => expect(h.api.downloadPhoto).toHaveBeenCalledTimes(1));
    expect(vi.mocked(h.api.photoUrl).mock.calls.length).toBe(urlCallsBefore);
  });

  it('Owner sees download and delete as separate buttons', async () => {
    await openAlbum(leoPhoto);
    const download = await screen.findByRole('button', { name: 'Tải về' });
    const remove = screen.getByRole('button', { name: 'Xóa ảnh' });
    expect(download).not.toBe(remove);
    expect(download).not.toHaveClass('danger');
  });

  it('Downloading never deletes', async () => {
    const user = await openAlbum(leoPhoto);
    await user.click(await screen.findByRole('button', { name: 'Tải về' }));
    await waitFor(() => expect(clicked).toHaveLength(1));
    expect(screen.queryByText('Ảnh sẽ bị gỡ khỏi nhóm.')).not.toBeInTheDocument();
    expect(h.api.deleteGroupPhoto).not.toHaveBeenCalled();
  });

  it('Download without network shows a message', async () => {
    const user = await openAlbum(vyPhoto);
    vi.mocked(h.api.downloadPhoto).mockRejectedValue(new TypeError('Failed to fetch'));
    await user.click(await screen.findByRole('button', { name: 'Tải về' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Chưa tải được ảnh. Kiểm tra mạng rồi thử lại.');
    expect(clicked).toHaveLength(0);
    expect(screen.getByRole('button', { name: 'Tải về' })).toBeEnabled();
    await user.click(screen.getByRole('button', { name: 'Đóng' }));
    expect(screen.queryByRole('dialog', { name: 'Ảnh phóng to' })).not.toBeInTheDocument();
  });

  it('Download of a photo deleted meanwhile', async () => {
    const user = await openAlbum(vyPhoto);
    vi.mocked(h.api.downloadPhoto).mockRejectedValue(new Error('photo not found'));
    await user.click(await screen.findByRole('button', { name: 'Tải về' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Ảnh này đã bị xóa.');
    await user.click(screen.getByRole('button', { name: 'Đóng' }));
    expect(screen.queryByRole('dialog', { name: 'Ảnh phóng to' })).not.toBeInTheDocument();
  });

  it('Download cannot be started twice at once', async () => {
    let finish: (b: Blob) => void = () => undefined;
    const user = await openAlbum(vyPhoto);
    vi.mocked(h.api.downloadPhoto).mockImplementation(() => new Promise<Blob>((resolve) => { finish = resolve; }));
    await user.click(await screen.findByRole('button', { name: 'Tải về' }));
    const busy = await screen.findByRole('button', { name: 'Đang tải…' });
    expect(busy).toBeDisabled();
    await user.click(busy);
    finish(new Blob(['x'], { type: 'image/jpeg' }));
    await waitFor(() => expect(clicked).toHaveLength(1));
    expect(h.api.downloadPhoto).toHaveBeenCalledTimes(1);
  });
});

describe('No download for challenge photos or the group cover', () => {
  it('Challenge photos offer no download', async () => {
    h.api = fakeApi(leo);
    vi.mocked(h.api.challenges).mockResolvedValue([core({ joined: true, progress, myBeforePhoto: 'g/leo/b.jpg' })]);
    const user = userEvent.setup();
    renderWithQuery(<GroupScreen />);
    await user.click(await screen.findByRole('tab', { name: 'Challenge' }));
    await user.click(await screen.findByRole('button', { name: /Core 30 ngày/ }));
    await screen.findByRole('button', { name: 'Check-in hôm nay' });
    expect(screen.queryByRole('button', { name: 'Tải về' })).toBeNull();
  });

  it('Group cover view has no download', async () => {
    h.api = fakeApi(phi);
    vi.mocked(h.api.groupCover).mockResolvedValue({ id: 'cv', kind: 'cover', path: 'g/cover.jpg', caption: '', ownerName: 'Phi Le', createdAt: '2026-11-26T01:00:00Z', sessionId: null });
    const user = userEvent.setup();
    renderWithQuery(<GroupScreen />);
    await user.click(await screen.findByRole('button', { name: 'Xem ảnh bìa nhóm' }));
    const dialog = await screen.findByRole('dialog', { name: 'Ảnh phóng to' });
    expect(within(dialog).queryByRole('button', { name: 'Tải về' })).toBeNull();
    expect(within(dialog).queryByText('Ảnh tải về là bản đã thu nhỏ, cạnh dài tối đa 1600 px.')).toBeNull();
  });
});
