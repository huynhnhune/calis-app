// spec: challenges (One entry takes at most 10.000) — change rep-entry-limit
import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi } from '../../test/fakeApi';
import { renderWithQuery } from '../../test/render';
import type { Api, Challenge } from '../../shared/api/types';
import { Challenges } from './Challenges';

const h = vi.hoisted(() => ({ api: null as unknown as Api }));
vi.mock('../../shared/api', () => ({ get api() { return h.api; } }));

beforeEach(() => { h.api = fakeApi(); });

const LINE = 'Mỗi lần ghi tối đa 10.000 rep.';

const base = (patch: Partial<Challenge> = {}): Challenge => ({
  id: 'tot', name: 'Tổng 7.000 Push-up', type: 'total', startDay: '2026-11-22', endDay: '2026-12-21', joined: true,
  penalty: null, progress: null, myRank: null, participants: 4, target: 7000, minRate: null, checkedToday: false,
  myBeforePhoto: null, myAfterPhoto: null, myCheckins: 2, teamTarget: 70000, teamTotal: 0, ...patch,
});
const prog = (patch: Partial<Challenge> = {}): Challenge => base({ id: 'prog', name: 'Treo xà lâu hơn', type: 'progress', target: null, teamTarget: null, teamTotal: null, ...patch });

function renderCard(challenge: Challenge) {
  vi.mocked(h.api.challenges).mockImplementation(async () => [challenge]);
  return renderWithQuery(<Challenges open={challenge.id} onOpen={vi.fn()} />);
}

describe('One entry takes at most 10.000', () => {
  it('Form refuses an entry above 10.000', async () => {
    const user = userEvent.setup();
    renderCard(base());
    await user.type(await screen.findByLabelText('Số hôm nay'), '10001');
    expect(screen.getByRole('button', { name: 'Ghi' })).toBeDisabled();
    expect(screen.getByText(LINE)).toHaveClass('err');
  });

  it('Form allows 10000 in a total challenge', async () => {
    const user = userEvent.setup();
    renderCard(base());
    await user.type(await screen.findByLabelText('Số hôm nay'), '10000');
    expect(screen.getByRole('button', { name: 'Ghi' })).toBeEnabled();
    expect(screen.queryByText(LINE)).toBeNull();
  });

  it('Form allows 10000 in a progress challenge', async () => {
    const user = userEvent.setup();
    renderCard(prog());
    await user.type(await screen.findByLabelText('Kết quả mới'), '10000');
    expect(screen.getByRole('button', { name: 'Ghi' })).toBeEnabled();
    expect(screen.queryByText(LINE)).toBeNull();
  });

  it('Form refuses an entry above 10.000 (progress)', async () => {
    const user = userEvent.setup();
    renderCard(prog());
    await user.type(await screen.findByLabelText('Kết quả mới'), '10001');
    expect(screen.getByRole('button', { name: 'Ghi' })).toBeDisabled();
    expect(screen.getByText(LINE)).toHaveClass('err');
  });

  it('The line goes away after the number is corrected', async () => {
    const user = userEvent.setup();
    renderCard(base());
    const input = await screen.findByLabelText('Số hôm nay');
    await user.type(input, '10001');
    expect(screen.getByText(LINE)).toBeInTheDocument();
    fireEvent.change(input, { target: { value: '500' } });
    expect(screen.queryByText(LINE)).toBeNull();
    expect(screen.getByRole('button', { name: 'Ghi' })).toBeEnabled();
  });
});
