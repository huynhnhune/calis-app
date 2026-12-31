// spec: app-shell (A button that writes sends one request per tap) — change single-tap-save
import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi } from '../../test/fakeApi';
import { renderWithQuery } from '../../test/render';
import type { Api } from '../../shared/api/types';
import { GroupScreen } from './GroupScreen';

const h = vi.hoisted(() => ({ api: null as unknown as Api }));
vi.mock('../../shared/api', () => ({ get api() { return h.api; } }));

const event = (id: string, actorId: string, actorName: string) => ({
  id, actorId, actorName, kind: 'pr' as const, payload: { test: 'dips', value: 15, previous: 13 },
  createdAt: '2026-11-26T10:00:00Z', reactions: {}, comments: [],
});

beforeEach(() => {
  h.api = fakeApi();
  vi.mocked(h.api.feed).mockResolvedValue([event('e1', 'dong', 'Đông')]);
});

describe('Single tap', () => {
  it('Double tap on Gửi posts one comment', async () => {
    const user = userEvent.setup();
    renderWithQuery(<GroupScreen />);
    await user.click(await screen.findByRole('button', { name: 'Bình luận' }));
    await user.type(screen.getByLabelText('Bình luận'), 'Đỉnh quá');
    let finish: () => void = () => {};
    vi.mocked(h.api.addComment).mockImplementation(() => new Promise<void>((r) => { finish = () => r(); }));
    const b = screen.getByRole('button', { name: 'Gửi' });
    act(() => { b.click(); b.click(); });
    await act(async () => {});
    expect(h.api.addComment).toHaveBeenCalledTimes(1);
    finish();
    await act(async () => {});
    expect(h.api.addComment).toHaveBeenCalledTimes(1);
  });

  it('Reactions on two different posts are both sent', async () => {
    vi.mocked(h.api.feed).mockResolvedValue([event('e1', 'dong', 'Đông'), event('e2', 'leo', 'Leo')]);
    renderWithQuery(<GroupScreen />);
    await screen.findAllByRole('article');
    const [first, second] = screen.getAllByRole('button', { name: '🔥' });
    act(() => { first.click(); second.click(); });
    await act(async () => {});
    expect(h.api.toggleReaction).toHaveBeenCalledTimes(2);
    expect(h.api.toggleReaction).toHaveBeenCalledWith('e1', 'fire');
    expect(h.api.toggleReaction).toHaveBeenCalledWith('e2', 'fire');
  });
});
