// spec: community (Automatic feed events, Reactions), challenges (Commitment progress)
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi } from '../../test/fakeApi';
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
  it('writes feed events as Vietnamese sentences', async () => {
    renderWithQuery(<GroupScreen />);
    expect(await screen.findByText('Đông phá kỷ lục Max Dips: 15 (cũ 13)')).toBeInTheDocument();
  });

  it('toggles a reaction', async () => {
    const user = userEvent.setup();
    renderWithQuery(<GroupScreen />);
    await user.click(await screen.findByRole('button', { name: '🔥 1' }));
    expect(h.api.toggleReaction).toHaveBeenCalledWith('e1', 'fire');
  });

  it('shows commitment progress against days needed', async () => {
    const user = userEvent.setup();
    vi.mocked(h.api.challenges).mockResolvedValue([{
      id: 'c1', name: 'Core 30 ngày', type: 'commit', startDay: '2026-11-26', endDay: '2026-12-25', joined: true,
      penalty: 'Bao nước', progress: { total: 30, need: 23, done: 0, daysLeft: 30, possible: true, passed: false, penalised: false },
      myRank: null, participants: 4, target: null, checkedToday: false, myBeforePhoto: null, myAfterPhoto: null,
    }]);
    renderWithQuery(<GroupScreen />);
    await user.click(await screen.findByRole('button', { name: 'Challenge' }));
    expect(await screen.findByText('0/23 ngày')).toBeInTheDocument();
  });
});
