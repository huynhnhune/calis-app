// spec: training-calendar (Self-chosen training days, Streak, Weekly count), profile (Fitness tests),
//       membership (Vice lead's Tôi tab says Vice lead, Leader's Tôi tab still says Trưởng nhóm, Returned vice lead shows no role label),
//       app-shell (Vice lead sign-out with an unsaved workout asks first) — change vice-lead
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { dong, fakeApi, leo, phi } from '../../test/fakeApi';
import { renderWithQuery } from '../../test/render';
import type { Api } from '../../shared/api/types';
import { ProfileScreen } from './ProfileScreen';
import { ChakraProvider } from '@chakra-ui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { keepWork } from '../../shared/keptWork';
import { system } from '../../shared/ui/theme';

const h = vi.hoisted(() => ({ api: null as unknown as Api }));
vi.mock('../../shared/api', () => ({ trial: false, get api() { return h.api; } }));

beforeEach(() => { h.api = fakeApi(); });

describe('ProfileScreen', () => {
  it('a daily trainer sees their streak', async () => {
    vi.mocked(h.api.streak).mockResolvedValue(23);
    renderWithQuery(<ProfileScreen />);
    expect(await screen.findByText('23')).toBeInTheDocument();
    expect(screen.getByText('Chuỗi tập mỗi ngày')).toBeInTheDocument();
  });

  it('others see this week instead of a streak', async () => {
    h.api = fakeApi({ ...leo, planDays: [1, 3, 5, 6] });
    vi.mocked(h.api.weekCount).mockResolvedValue({ done: 2, planned: 4 });
    renderWithQuery(<ProfileScreen />);
    expect(await screen.findByText('2/4')).toBeInTheDocument();
    expect(screen.queryByText('Chuỗi tập mỗi ngày')).not.toBeInTheDocument();
  });

  it('training days need at least one day and apply from tomorrow', async () => {
    const user = userEvent.setup();
    h.api = fakeApi({ ...leo, planDays: [1] });
    renderWithQuery(<ProfileScreen />);
    await user.click(await screen.findByRole('button', { name: 'Ngày tập' }));
    await user.click(screen.getByRole('button', { name: 'Thứ Hai' }));
    expect(screen.getByText('Chọn ít nhất một ngày tập.')).toBeInTheDocument();
    for (const d of ['Thứ Hai', 'Thứ Tư', 'Thứ Sáu']) await user.click(screen.getByRole('button', { name: d }));
    await user.click(screen.getByRole('button', { name: 'Lưu, áp dụng từ T6, 27/11' }));
    expect(h.api.setMyTrainingDays).toHaveBeenCalledWith([1, 3, 5]);
  });

  it('shows metric names in English', async () => {
    vi.mocked(h.api.testSummary).mockResolvedValue([{ test: 'pullup', best: 16, latest: 16, first: 13, measurements: 5 }]);
    renderWithQuery(<ProfileScreen />);
    expect(await screen.findByText('Max Pull-ups')).toBeInTheDocument();
  });
});

describe('ProfileScreen · roles', () => {
  it('Vice lead\'s Tôi tab says Vice lead', async () => {
    h.api = fakeApi(dong);
    renderWithQuery(<ProfileScreen />);
    expect(await screen.findByText('Vice lead · Nhóm Trung cấp')).toBeInTheDocument();
  });

  it('Leader\'s Tôi tab still says Trưởng nhóm', async () => {
    h.api = fakeApi(phi);
    renderWithQuery(<ProfileScreen />);
    expect(await screen.findByText('Trưởng nhóm · Nhóm Nâng cao')).toBeInTheDocument();
  });

  it('Returned vice lead shows no role label', async () => {
    h.api = fakeApi({ ...dong, role: 'member' });
    renderWithQuery(<ProfileScreen />);
    expect(await screen.findByText('Nhóm Trung cấp')).toBeInTheDocument();
    expect(screen.queryByText(/Vice lead/)).not.toBeInTheDocument();
  });

  it('Vice lead sign-out with an unsaved workout asks first', async () => {
    h.api = fakeApi(dong);
    const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    keepWork(client, { userId: 'dong', unsaved: { isEdit: true, text: 'Thay đổi ở bài của Nhóm Trung cấp.' }, state: null });
    const user = userEvent.setup();
    render(<ChakraProvider value={system}><QueryClientProvider client={client}><ProfileScreen /></QueryClientProvider></ChakraProvider>);
    await user.click(await screen.findByRole('button', { name: 'Đăng xuất' }));
    expect(await screen.findByRole('dialog', { name: 'Bỏ thay đổi?' })).toBeInTheDocument();
    expect(h.api.signOut).not.toHaveBeenCalled();
  });
});
