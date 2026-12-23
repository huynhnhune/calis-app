// spec: park-sessions (Attendance answers, Cancellation with a reason)
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, phi, TODAY } from '../../test/fakeApi';
import { renderWithQuery } from '../../test/render';
import type { Api, Session } from '../../shared/api/types';
import { SessionsScreen } from './SessionsScreen';

const h = vi.hoisted(() => ({ api: null as unknown as Api }));
vi.mock('../../shared/api', () => ({ get api() { return h.api; } }));

const next: Session = {
  id: 's2', day: '2026-12-01', startTime: '18:00', title: 'Buổi tập chung', plan: null, place: null, kind: 'fixed',
  cancelledReason: null, going: [], myAnswer: null, checkedIn: false,
};

beforeEach(() => { h.api = fakeApi(); vi.mocked(h.api.sessions).mockResolvedValue([next]); });

describe('SessionsScreen', () => {
  it('offers only going or not going', async () => {
    const user = userEvent.setup();
    renderWithQuery(<SessionsScreen />);
    await user.click(await screen.findByRole('button', { name: 'Tham gia' }));
    expect(h.api.answerSession).toHaveBeenCalledWith('s2', true);
    expect(screen.getByRole('button', { name: 'Không' })).toBeInTheDocument();
    expect(screen.queryByText('Có thể')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Hủy buổi' })).not.toBeInTheDocument();
  });

  it('the leader must give a reason to cancel', async () => {
    const user = userEvent.setup();
    h.api = fakeApi(phi);
    vi.mocked(h.api.sessions).mockResolvedValue([next]);
    renderWithQuery(<SessionsScreen />);
    await user.click(await screen.findByRole('button', { name: 'Hủy buổi' }));
    const confirm = screen.getByRole('button', { name: 'Xác nhận hủy' });
    expect(confirm).toBeDisabled();
    await user.type(screen.getByLabelText('Lý do hủy'), 'Trời mưa');
    await user.click(confirm);
    expect(h.api.cancelSession).toHaveBeenCalledWith('s2', 'Trời mưa');
  });

  it('a cancelled session shows its reason and takes no answers', async () => {
    vi.mocked(h.api.sessions).mockResolvedValue([{ ...next, cancelledReason: 'Công viên đóng cửa do có sự kiện' }]);
    renderWithQuery(<SessionsScreen />);
    expect(await screen.findByText('Công viên đóng cửa do có sự kiện')).toBeInTheDocument();
    expect(screen.getByText('Đã hủy')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Tham gia' })).not.toBeInTheDocument();
  });

  it('check-in is offered on the day of the session', async () => {
    const user = userEvent.setup();
    vi.mocked(h.api.sessions).mockResolvedValue([{ ...next, id: 's1', day: TODAY, myAnswer: true }]);
    renderWithQuery(<SessionsScreen />);
    await user.click(await screen.findByRole('button', { name: 'Check-in' }));
    expect(h.api.checkIn).toHaveBeenCalledWith('s1');
  });
});

// spec: change fix-app-feedback — park-sessions (Attendance answers)
describe('SessionsScreen · fix-app-feedback', () => {
  it('No change of answer after check-in', async () => {
    vi.mocked(h.api.sessions).mockResolvedValue([{ ...next, id: 's1', day: TODAY, myAnswer: true, checkedIn: true,
      going: [{ userId: 'leo', name: 'Leo' }], checkedInMembers: [{ userId: 'leo', name: 'Leo' }], declinedCount: 0 }]);
    renderWithQuery(<SessionsScreen />);
    expect(await screen.findByText('0 sẽ đến · 1 đã check-in')).toBeInTheDocument();
    expect(screen.getByText(/Đã check-in/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Không' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Tham gia' })).not.toBeInTheDocument();
  });

  it('An answer shows at once', async () => {
    const user = userEvent.setup();
    let reply = () => {};
    vi.mocked(h.api.answerSession).mockImplementation(() => new Promise<void>((resolve) => { reply = resolve; }));
    renderWithQuery(<SessionsScreen />);
    await user.click(await screen.findByRole('button', { name: 'Tham gia' }));
    expect(screen.getByRole('button', { name: 'Tham gia' })).toHaveAttribute('aria-pressed', 'true');
    reply();
  });
});
