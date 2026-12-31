// spec: app-shell (A button that writes sends one request per tap) — change single-tap-save
import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, leo } from '../../test/fakeApi';
import { renderWithQuery } from '../../test/render';
import type { Api } from '../../shared/api/types';
import { ProfileScreen } from './ProfileScreen';

const h = vi.hoisted(() => ({ api: null as unknown as Api }));
vi.mock('../../shared/api', () => ({ trial: false, get api() { return h.api; } }));

beforeEach(() => { h.api = fakeApi(); });

describe('app-shell single tap', () => {
  it('Double tap on Lên bậc advances once', async () => {
    renderWithQuery(<ProfileScreen />);
    let finish!: () => void;
    vi.mocked(h.api.advanceSkill).mockImplementation(() => new Promise<void>((r) => { finish = r; }));
    const b = await screen.findByRole('button', { name: 'Lên bậc Planche' });
    await waitFor(() => expect(b).toBeEnabled());
    act(() => { b.click(); b.click(); });
    await act(async () => {});
    expect(h.api.advanceSkill).toHaveBeenCalledTimes(1);
    finish();
    await act(async () => {});
    expect(h.api.advanceSkill).toHaveBeenCalledTimes(1);
  });

  it('Double tap on Lưu, áp dụng từ saves the schedule once', async () => {
    const user = userEvent.setup();
    h.api = fakeApi({ ...leo, planDays: [1] });
    renderWithQuery(<ProfileScreen />);
    await user.click(await screen.findByRole('button', { name: 'Ngày tập' }));
    await user.click(screen.getByRole('button', { name: 'Thứ Tư' }));
    let finish!: () => void;
    vi.mocked(h.api.setMyTrainingDays).mockImplementation(() => new Promise<void>((r) => { finish = r; }));
    const b = screen.getByRole('button', { name: /^Lưu, áp dụng từ/ });
    act(() => { b.click(); b.click(); });
    await act(async () => {});
    expect(h.api.setMyTrainingDays).toHaveBeenCalledTimes(1);
    finish();
    await act(async () => {});
    expect(h.api.setMyTrainingDays).toHaveBeenCalledTimes(1);
  });
});
