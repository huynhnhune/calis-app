// spec: community (One tap posts one photo) — change single-photo-post
import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi } from '../../test/fakeApi';
import { renderWithQuery } from '../../test/render';
import type { Api } from '../../shared/api/types';
import { GroupScreen } from './GroupScreen';

const h = vi.hoisted(() => ({ api: null as unknown as Api }));
vi.mock('../../shared/api', () => ({ get api() { return h.api; } }));

const photo = () => new File(['x'], 'bung.jpg', { type: 'image/jpeg' });

beforeEach(() => { h.api = fakeApi(); });

describe('One tap posts one photo', () => {
  it('Double tap on Đăng ảnh in the Album posts one photo', async () => {
    const user = userEvent.setup();
    renderWithQuery(<GroupScreen />);
    await user.click(await screen.findByRole('tab', { name: 'Album' }));
    await user.upload(await screen.findByLabelText('+ Thêm ảnh'), photo());
    let finish!: (id: string) => void;
    vi.mocked(h.api.uploadPhoto).mockImplementation(() => new Promise<string>((r) => { finish = r; }));
    const b = screen.getByRole('button', { name: 'Đăng ảnh' });
    act(() => { b.click(); b.click(); });
    await act(async () => {});
    expect(h.api.uploadPhoto).toHaveBeenCalledTimes(1);
    finish('photo-1');
    await act(async () => {});
    expect(h.api.uploadPhoto).toHaveBeenCalledTimes(1);
  });

  it('Double tap on Đăng ảnh from Bảng tin posts one photo', async () => {
    const user = userEvent.setup();
    renderWithQuery(<GroupScreen />);
    await user.upload(await screen.findByLabelText('+ Đăng ảnh'), photo());
    let finish!: (id: string) => void;
    vi.mocked(h.api.uploadPhoto).mockImplementation(() => new Promise<string>((r) => { finish = r; }));
    const b = screen.getByRole('button', { name: 'Đăng ảnh' });
    act(() => { b.click(); b.click(); });
    await act(async () => {});
    expect(h.api.uploadPhoto).toHaveBeenCalledTimes(1);
    finish('photo-1');
    await act(async () => {});
    expect(h.api.uploadPhoto).toHaveBeenCalledTimes(1);
  });

  it('A failed post can be tapped again', async () => {
    const user = userEvent.setup();
    renderWithQuery(<GroupScreen />);
    await user.upload(await screen.findByLabelText('+ Đăng ảnh'), photo());
    vi.mocked(h.api.uploadPhoto).mockRejectedValueOnce(new Error('network'));
    await user.click(screen.getByRole('button', { name: 'Đăng ảnh' }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Đăng ảnh' }));
    expect(h.api.uploadPhoto).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
