// spec: app-shell (A button that writes sends one request per tap) — change single-tap-save
import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi } from '../../test/fakeApi';
import { renderWithQuery } from '../../test/render';
import type { Api } from '../../shared/api/types';
import { JoinGroup } from './JoinGroup';

const h = vi.hoisted(() => ({ api: null as unknown as Api }));
vi.mock('../../shared/api', () => ({ get api() { return h.api; } }));

beforeEach(() => { h.api = fakeApi(); });

describe('app-shell single tap', () => {
  it('Double tap on Vào nhóm joins once', async () => {
    const user = userEvent.setup();
    renderWithQuery(<JoinGroup onJoined={vi.fn()} />);
    await user.type(screen.getByLabelText('Mã mời'), 'LVT-AAAA');
    await user.type(screen.getByLabelText('Tên hiển thị'), 'Dong');
    let finish!: () => void;
    vi.mocked(h.api.joinGroup).mockImplementation(() => new Promise<void>((r) => { finish = r; }));
    const b = screen.getByRole('button', { name: 'Vào nhóm' });
    act(() => { b.click(); b.click(); });
    await act(async () => {});
    expect(h.api.joinGroup).toHaveBeenCalledTimes(1);
    finish();
    await act(async () => {});
    expect(h.api.joinGroup).toHaveBeenCalledTimes(1);
  });
});
