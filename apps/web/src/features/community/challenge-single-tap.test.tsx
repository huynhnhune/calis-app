// spec: app-shell (A button that writes sends one request per tap) — change single-tap-save
import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, phi } from '../../test/fakeApi';
import { renderWithQuery } from '../../test/render';
import type { Api, Challenge } from '../../shared/api/types';
import { Challenges } from './Challenges';

const h = vi.hoisted(() => ({ api: null as unknown as Api }));
vi.mock('../../shared/api', () => ({ get api() { return h.api; } }));

beforeEach(() => { h.api = fakeApi(); });

const core = (patch: Partial<Challenge> = {}): Challenge => ({
  id: 'core', name: 'Core 30 ngày', type: 'commit', startDay: '2026-11-20', endDay: '2026-12-19', joined: false,
  penalty: 'Chạy 5 km', progress: null, myRank: null, participants: 3, target: null, minRate: 0.75, checkedToday: false,
  myBeforePhoto: null, myAfterPhoto: null, ...patch,
});
const progress = { total: 30, need: 23, done: 6, daysLeft: 23, possible: true, passed: false, penalised: false };
const base = (patch: Partial<Challenge> = {}): Challenge => ({
  id: 'tot', name: 'Tổng 7.000 Push-up', type: 'total', startDay: '2026-11-22', endDay: '2026-12-21', joined: true,
  penalty: null, progress: null, myRank: null, participants: 4, target: 7000, minRate: null, checkedToday: false,
  myBeforePhoto: null, myAfterPhoto: null, myCheckins: 2, teamTarget: 70000, teamTotal: 0, ...patch,
});

function renderCard(challenge: Challenge) {
  vi.mocked(h.api.challenges).mockImplementation(async () => [challenge]);
  return renderWithQuery(<Challenges open={challenge.id} onOpen={vi.fn()} />);
}

describe('Double tap sends one request', () => {
  it('Double tap on Check-in hôm nay checks in once', async () => {
    renderCard(core({ joined: true, progress, myBeforePhoto: 'g/leo/b.jpg' }));
    let finish!: () => void;
    vi.mocked(h.api.logChallenge).mockImplementation(() => new Promise<void>((r) => { finish = r; }));
    const b = await screen.findByRole('button', { name: 'Check-in hôm nay' });
    act(() => { b.click(); b.click(); });
    await act(async () => {});
    expect(h.api.logChallenge).toHaveBeenCalledTimes(1);
    finish();
    await act(async () => {});
    expect(h.api.logChallenge).toHaveBeenCalledTimes(1);
  });

  it('Double tap on Ghi logs once', async () => {
    const user = userEvent.setup();
    renderCard(base());
    await user.type(await screen.findByLabelText('Số hôm nay'), '20');
    let finish!: () => void;
    vi.mocked(h.api.logChallenge).mockImplementation(() => new Promise<void>((r) => { finish = r; }));
    const b = screen.getByRole('button', { name: 'Ghi' });
    act(() => { b.click(); b.click(); });
    await act(async () => {});
    expect(h.api.logChallenge).toHaveBeenCalledTimes(1);
    expect(h.api.logChallenge).toHaveBeenCalledWith('tot', 20);
    finish();
    await act(async () => {});
    expect(h.api.logChallenge).toHaveBeenCalledTimes(1);
  });

  it('Double tap on Tham gia challenge joins once', async () => {
    renderCard(core({ id: 'cons', name: 'Chăm chỉ 30 ngày', type: 'consistency', target: 30, minRate: null, penalty: null, joined: false, myCheckins: 0 }));
    let finish!: () => void;
    vi.mocked(h.api.joinChallenge).mockImplementation(() => new Promise<void>((r) => { finish = r; }));
    const b = await screen.findByRole('button', { name: 'Tham gia challenge' });
    act(() => { b.click(); b.click(); });
    await act(async () => {});
    expect(h.api.joinChallenge).toHaveBeenCalledTimes(1);
    finish();
    await act(async () => {});
    expect(h.api.joinChallenge).toHaveBeenCalledTimes(1);
  });

  it('Double tap on Tạo challenge creates one challenge', async () => {
    h.api = fakeApi(phi);
    const user = userEvent.setup();
    renderWithQuery(<Challenges open={null} onOpen={vi.fn()} />);
    await user.click(await screen.findByRole('button', { name: '+ Tạo challenge' }));
    await user.type(screen.getByLabelText('Tên challenge'), 'Core 30 ngày');
    await user.clear(screen.getByLabelText('Bắt đầu'));
    await user.type(screen.getByLabelText('Bắt đầu'), '2026-12-01');
    await user.clear(screen.getByLabelText('Kết thúc'));
    await user.type(screen.getByLabelText('Kết thúc'), '2026-12-30');
    let finish!: (id: string) => void;
    vi.mocked(h.api.createChallenge).mockImplementation(() => new Promise<string>((r) => { finish = r; }));
    const b = screen.getByRole('button', { name: 'Tạo challenge' });
    act(() => { b.click(); b.click(); });
    await act(async () => {});
    expect(h.api.createChallenge).toHaveBeenCalledTimes(1);
    finish('core');
    await act(async () => {});
    expect(h.api.createChallenge).toHaveBeenCalledTimes(1);
  });
});
