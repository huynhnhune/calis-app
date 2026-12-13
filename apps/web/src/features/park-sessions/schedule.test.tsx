// spec: park-sessions (Fixed weekly schedule, Extra sessions) — change add-leader-management-ui
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, phi } from '../../test/fakeApi';
import { renderWithQuery } from '../../test/render';
import type { Api } from '../../shared/api/types';
import { SessionsScreen } from './SessionsScreen';

const h = vi.hoisted(() => ({ api: null as unknown as Api }));
vi.mock('../../shared/api', () => ({ get api() { return h.api; } }));

beforeEach(() => { h.api = fakeApi(phi); });

describe('Schedule settings (leader)', () => {
  it('changes the fixed weekly schedule', async () => {
    const user = userEvent.setup();
    renderWithQuery(<SessionsScreen />);
    await user.click(await screen.findByRole('button', { name: /Lịch cố định/, expanded: false }));
    await user.click(screen.getByRole('button', { name: 'Thứ Năm' })); // off
    await user.click(screen.getByRole('button', { name: 'Thứ Bảy' })); // on
    await user.click(screen.getByRole('button', { name: 'Lưu lịch cố định' }));
    expect(h.api.setSchedule).toHaveBeenCalledWith([2, 6], '18:00');
  });

  it('adds an extra session', async () => {
    const user = userEvent.setup();
    renderWithQuery(<SessionsScreen />);
    await user.click(await screen.findByRole('button', { name: '+ Thêm buổi' }));
    await user.type(screen.getByLabelText('Tên buổi'), 'Test chỉ số');
    await user.clear(screen.getByLabelText('Ngày'));
    await user.type(screen.getByLabelText('Ngày'), '2026-11-29');
    await user.clear(screen.getByLabelText('Giờ'));
    await user.type(screen.getByLabelText('Giờ'), '06:00');
    await user.click(screen.getByRole('button', { name: 'Thêm buổi và báo cả nhóm' }));
    expect(h.api.addSession).toHaveBeenCalledWith({ day: '2026-11-29', time: '06:00', title: 'Test chỉ số', plan: '', place: '' });
  });

  it('members do not see schedule settings', async () => {
    h.api = fakeApi();
    renderWithQuery(<SessionsScreen />);
    await screen.findByText('Tập chung');
    expect(screen.queryByRole('button', { name: '+ Thêm buổi' })).not.toBeInTheDocument();
  });
});

// spec: park-sessions / Check-in and photos — Photo after check-in (change add-photo-and-challenge-flows)
describe('Session photos', () => {
  const session = (checkedIn: boolean) => ({
    id: 's1', day: '2026-11-26', startTime: '18:00', title: 'Buổi tập chung', plan: null, place: null, kind: 'fixed' as const,
    cancelledReason: null, going: [], myAnswer: true, checkedIn,
  });
  it('Photo after check-in', async () => {
    h.api = fakeApi();
    vi.mocked(h.api.sessions).mockResolvedValue([session(true)]);
    const user = userEvent.setup();
    renderWithQuery(<SessionsScreen />);
    await user.upload(await screen.findByLabelText('Thêm ảnh buổi tập'), new File(['x'], 'a.jpg', { type: 'image/jpeg' }));
    expect(h.api.uploadPhoto).toHaveBeenCalledWith('session', expect.any(File), '', 's1');
  });
  it('no photo button before check-in', async () => {
    h.api = fakeApi();
    vi.mocked(h.api.sessions).mockResolvedValue([session(false)]);
    renderWithQuery(<SessionsScreen />);
    await screen.findByRole('button', { name: 'Check-in' });
    expect(screen.queryByLabelText('Thêm ảnh buổi tập')).not.toBeInTheDocument();
  });
});
