// spec: app-shell (A button that writes sends one request per tap) — change single-tap-save
import { act, screen } from '@testing-library/react';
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

describe('SessionsScreen · single tap', () => {
  it('Double tap on Check-in in Tập chung checks in once', async () => {
    vi.mocked(h.api.sessions).mockResolvedValue([{ ...next, id: 's1', day: TODAY, myAnswer: true }]);
    renderWithQuery(<SessionsScreen />);
    const b = await screen.findByRole('button', { name: 'Check-in' });
    let finish!: () => void;
    vi.mocked(h.api.checkIn).mockImplementation(() => new Promise<void>((r) => { finish = r; }));
    act(() => { b.click(); b.click(); });
    await act(async () => {});
    expect(h.api.checkIn).toHaveBeenCalledTimes(1);
    finish();
    await act(async () => {});
    expect(h.api.checkIn).toHaveBeenCalledTimes(1);
  });

  it('Double tap on Thêm buổi và báo cả nhóm adds one session', async () => {
    const user = userEvent.setup();
    h.api = fakeApi(phi);
    vi.mocked(h.api.sessions).mockResolvedValue([next]);
    renderWithQuery(<SessionsScreen />);
    await user.click(await screen.findByRole('button', { name: '+ Thêm buổi' }));
    await user.type(screen.getByLabelText('Tên buổi'), 'Test chỉ số');
    await user.clear(screen.getByLabelText('Ngày'));
    await user.type(screen.getByLabelText('Ngày'), '2026-11-29');
    await user.clear(screen.getByLabelText('Giờ'));
    await user.type(screen.getByLabelText('Giờ'), '06:00');
    const b = screen.getByRole('button', { name: 'Thêm buổi và báo cả nhóm' });
    let finish!: (id: string) => void;
    vi.mocked(h.api.addSession).mockImplementation(() => new Promise<string>((r) => { finish = r; }));
    act(() => { b.click(); b.click(); });
    await act(async () => {});
    expect(h.api.addSession).toHaveBeenCalledTimes(1);
    finish('s3');
    await act(async () => {});
    expect(h.api.addSession).toHaveBeenCalledTimes(1);
  });

  it('Answering Tham gia then Không sends both', async () => {
    renderWithQuery(<SessionsScreen />);
    const going = await screen.findByRole('button', { name: 'Tham gia' });
    const notGoing = screen.getByRole('button', { name: 'Không' });
    act(() => { going.click(); notGoing.click(); });
    await act(async () => {});
    expect(h.api.answerSession).toHaveBeenCalledTimes(2);
    expect(vi.mocked(h.api.answerSession).mock.calls).toEqual([['s2', true], ['s2', false]]);
  });
});
