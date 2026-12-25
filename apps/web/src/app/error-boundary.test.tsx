// spec: app-shell (An error stays on its screen) — change library-form-fixes
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';
import { fakeApi, leo } from '../test/fakeApi';
import { renderWithQuery } from '../test/render';
import type { Api } from '../shared/api/types';
import { App } from './App';

const h = vi.hoisted(() => ({ api: null as unknown as Api }));
vi.mock('../shared/api', () => ({ trial: false, configured: true, get api() { return h.api; } }));
vi.mock('./TrialBar', () => ({ TrialWho: () => null }));
vi.mock('../features/calendar/CalendarScreen', () => ({ CalendarScreen: () => { throw new Error('boom'); } }));

beforeEach(() => { h.api = fakeApi(leo); location.hash = ''; });

it('One screen fails', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  renderWithQuery(<App />);
  expect(await screen.findByRole('alert')).toHaveTextContent('Màn hình này gặp lỗi.');
  expect(screen.getByRole('button', { name: 'Tải lại trang' })).toBeInTheDocument();
  await userEvent.setup().click(screen.getByRole('link', { name: 'Nhóm' }));
  expect(await screen.findByRole('tab', { name: 'Bảng tin' })).toBeInTheDocument();
  expect(screen.queryByText('Màn hình này gặp lỗi.')).toBeNull();
  log.mockRestore();
});
