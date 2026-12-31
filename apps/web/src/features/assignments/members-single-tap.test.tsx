// spec: app-shell (A button that writes sends one request per tap) — change single-tap-save
import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, phi } from '../../test/fakeApi';
import { renderWithQuery } from '../../test/render';
import type { Api } from '../../shared/api/types';
import { AssignScreen } from './AssignScreen';

const h = vi.hoisted(() => ({ api: null as unknown as Api }));
vi.mock('../../shared/api', () => ({ get api() { return h.api; } }));

beforeEach(() => { h.api = fakeApi(phi); });

describe('app-shell single tap', () => {
  it('Double tap on Tạo mã mời creates one code', async () => {
    const user = userEvent.setup();
    renderWithQuery(<AssignScreen />);
    await user.click(await screen.findByRole('tab', { name: 'Thành viên' }));
    let finish!: (code: string) => void;
    vi.mocked(h.api.createInvite).mockImplementation(() => new Promise<string>((r) => { finish = r; }));
    const b = await screen.findByRole('button', { name: 'Tạo mã mời' });
    act(() => { b.click(); b.click(); });
    await act(async () => {});
    expect(h.api.createInvite).toHaveBeenCalledTimes(1);
    finish('LVT-7Q2K');
    await act(async () => {});
    expect(h.api.createInvite).toHaveBeenCalledTimes(1);
  });
});
