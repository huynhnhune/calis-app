// spec: challenges (Who edits and deletes challenges, Editing a running challenge, Ended challenge is locked, Cancelling a running challenge, Deleting an upcoming challenge) — change edit-challenge
import { ChakraProvider } from '@chakra-ui/react';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { dong, fakeApi, phi } from '../../test/fakeApi';
import { renderWithQuery } from '../../test/render';
import { system } from '../../shared/ui/theme';
import type { Api, Challenge } from '../../shared/api/types';
import { ChallengeLeadControls } from './ChallengeLeadControls';

const h = vi.hoisted(() => ({ api: null as unknown as Api }));
vi.mock('../../shared/api', () => ({ get api() { return h.api; } }));

beforeEach(() => { h.api = fakeApi(phi); });

const base = (patch: Partial<Challenge> = {}): Challenge => ({
  id: 'kbb', name: 'Tháng 1 – Không bỏ buổi', type: 'consistency', startDay: '2026-12-03', endDay: '2027-01-31', joined: false,
  penalty: null, progress: null, myRank: null, participants: 7, target: 26, minRate: null, checkedToday: false,
  myBeforePhoto: null, myAfterPhoto: null, version: 3, ...patch,
});
const upcoming = (patch: Partial<Challenge> = {}) => base(patch);
const running = (patch: Partial<Challenge> = {}): Challenge => base({
  id: 'core', name: 'Core 30 ngày', type: 'commit', startDay: '2026-11-20', endDay: '2026-12-19', target: null, minRate: 0.75, participants: 3, ...patch,
});
const ended = (): Challenge => base({ id: 'squat', name: 'Squat 3.000', type: 'total', startDay: '2026-10-01', endDay: '2026-11-01', target: 3000, participants: 2 });

const flush = () => new Promise((r) => setTimeout(r, 20));

describe('ChallengeLeadControls', () => {
  it('Vice lead edits a challenge', async () => {
    const user = userEvent.setup();
    h.api = fakeApi(dong);
    renderWithQuery(<ChallengeLeadControls c={upcoming()} onDeleted={vi.fn()} />);
    await user.click(await screen.findByRole('button', { name: 'Sửa challenge' }));
    await user.clear(screen.getByLabelText('Tên challenge'));
    await user.type(screen.getByLabelText('Tên challenge'), 'Không bỏ buổi tháng 1');
    await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Sửa challenge' })).toBeNull());
    expect(h.api.updateChallenge).toHaveBeenCalledWith('kbb', 3, { name: 'Không bỏ buổi tháng 1' });
  });

  it('Member sees no edit or delete', async () => {
    h.api = fakeApi();
    renderWithQuery(<ChallengeLeadControls c={upcoming()} onDeleted={vi.fn()} />);
    await waitFor(() => expect(h.api.me).toHaveBeenCalled());
    await flush();
    expect(screen.queryByRole('button', { name: 'Sửa challenge' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Xóa challenge' })).toBeNull();
  });

  it('Running challenge has no delete', async () => {
    renderWithQuery(<ChallengeLeadControls c={running()} onDeleted={vi.fn()} />);
    expect(await screen.findByRole('button', { name: 'Sửa challenge' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Xóa challenge' })).toBeNull();
  });

  it('Ended challenge shows no edit or delete', async () => {
    renderWithQuery(<ChallengeLeadControls c={ended()} onDeleted={vi.fn()} />);
    await waitFor(() => expect(h.api.me).toHaveBeenCalled());
    await flush();
    expect(screen.queryByRole('button', { name: 'Sửa challenge' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Xóa challenge' })).toBeNull();
  });

  it('Upcoming challenge offers delete, not cancel', async () => {
    renderWithQuery(<ChallengeLeadControls c={upcoming()} onDeleted={vi.fn()} />);
    expect(await screen.findByRole('button', { name: 'Xóa challenge' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Hủy challenge' })).toBeNull();
  });

  it('Member sees no cancel', async () => {
    h.api = fakeApi();
    renderWithQuery(<ChallengeLeadControls c={running()} onDeleted={vi.fn()} />);
    await waitFor(() => expect(h.api.me).toHaveBeenCalled());
    await flush();
    expect(screen.queryByRole('button', { name: 'Hủy challenge' })).toBeNull();
  });

  it('Delete confirmation names the participants', async () => {
    const user = userEvent.setup();
    renderWithQuery(<ChallengeLeadControls c={upcoming()} onDeleted={vi.fn()} />);
    await user.click(await screen.findByRole('button', { name: 'Xóa challenge' }));
    expect(screen.getByText('Xóa challenge này?')).toBeInTheDocument();
    expect(screen.getByText('7 người đã tham gia sẽ mất đăng ký.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Xác nhận xóa' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Thôi' })).toBeInTheDocument();
    expect(h.api.deleteChallenge).not.toHaveBeenCalled();
  });

  it('Delete confirmation with nobody joined', async () => {
    const user = userEvent.setup();
    renderWithQuery(<ChallengeLeadControls c={upcoming({ name: 'Core tháng 1', startDay: '2026-12-01', participants: 0 })} onDeleted={vi.fn()} />);
    await user.click(await screen.findByRole('button', { name: 'Xóa challenge' }));
    expect(screen.getByText('Chưa ai tham gia.')).toBeInTheDocument();
  });

  it('Thôi keeps the challenge', async () => {
    const user = userEvent.setup();
    renderWithQuery(<ChallengeLeadControls c={upcoming()} onDeleted={vi.fn()} />);
    await user.click(await screen.findByRole('button', { name: 'Xóa challenge' }));
    await user.click(screen.getByRole('button', { name: 'Thôi' }));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Xác nhận xóa' })).toBeNull());
    expect(h.api.deleteChallenge).not.toHaveBeenCalled();
  });

  it('Cancel confirmation says data is kept', async () => {
    const user = userEvent.setup();
    renderWithQuery(<ChallengeLeadControls c={running()} onDeleted={vi.fn()} />);
    await user.click(await screen.findByRole('button', { name: 'Hủy challenge' }));
    expect(screen.getByText('Hủy challenge này?')).toBeInTheDocument();
    expect(screen.getByText('Dữ liệu được giữ lại và không ai bị phạt. Không hoàn tác được.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Xác nhận hủy' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Thôi' })).toBeInTheDocument();
    expect(h.api.cancelChallenge).not.toHaveBeenCalled();
  });

  it('Thôi keeps the challenge running', async () => {
    const user = userEvent.setup();
    renderWithQuery(<ChallengeLeadControls c={running()} onDeleted={vi.fn()} />);
    await user.click(await screen.findByRole('button', { name: 'Hủy challenge' }));
    await user.click(screen.getByRole('button', { name: 'Thôi' }));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Xác nhận hủy' })).toBeNull());
    expect(h.api.cancelChallenge).not.toHaveBeenCalled();
  });

  it('Delete success returns to the list', async () => {
    const user = userEvent.setup();
    const onDeleted = vi.fn();
    renderWithQuery(<ChallengeLeadControls c={upcoming({ participants: 0 })} onDeleted={onDeleted} />);
    await user.click(await screen.findByRole('button', { name: 'Xóa challenge' }));
    await user.click(screen.getByRole('button', { name: 'Xác nhận xóa' }));
    await waitFor(() => expect(onDeleted).toHaveBeenCalledTimes(1));
    expect(h.api.deleteChallenge).toHaveBeenCalledWith('kbb');
  });

  it('Delete error keeps the dialog open', async () => {
    const user = userEvent.setup();
    const onDeleted = vi.fn();
    vi.mocked(h.api.deleteChallenge).mockRejectedValueOnce(new Error('challenge not found'));
    renderWithQuery(<ChallengeLeadControls c={upcoming()} onDeleted={onDeleted} />);
    await user.click(await screen.findByRole('button', { name: 'Xóa challenge' }));
    await user.click(screen.getByRole('button', { name: 'Xác nhận xóa' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Challenge này không còn nữa.');
    expect(screen.getByRole('button', { name: 'Xác nhận xóa' })).toBeInTheDocument();
    expect(onDeleted).not.toHaveBeenCalled();
  });

  it('Cancel error keeps the dialog open', async () => {
    const user = userEvent.setup();
    vi.mocked(h.api.cancelChallenge).mockRejectedValueOnce(new Error('this challenge was cancelled and is not running'));
    renderWithQuery(<ChallengeLeadControls c={running()} onDeleted={vi.fn()} />);
    await user.click(await screen.findByRole('button', { name: 'Hủy challenge' }));
    await user.click(screen.getByRole('button', { name: 'Xác nhận hủy' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Challenge đã hủy nên không thay đổi được nữa.');
    expect(screen.getByRole('button', { name: 'Xác nhận hủy' })).toBeInTheDocument();
  });

  it('Sửa challenge is disabled while challenges are fetching', async () => {
    vi.mocked(h.api.challenges).mockReturnValue(new Promise(() => {}));
    function Fetcher() {
      useQuery({ queryKey: ['challenges'], queryFn: () => h.api.challenges() });
      return null;
    }
    renderWithQuery(<><Fetcher /><ChallengeLeadControls c={upcoming()} onDeleted={vi.fn()} /></>);
    expect(await screen.findByRole('button', { name: 'Sửa challenge' })).toBeDisabled();
  });

  it('Edit form keeps its version when the list refetches', async () => {
    const user = userEvent.setup();
    const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    const tree = (c: Challenge) => (
      <ChakraProvider value={system}><QueryClientProvider client={client}><ChallengeLeadControls c={c} onDeleted={vi.fn()} /></QueryClientProvider></ChakraProvider>
    );
    const view = render(tree(upcoming()));
    await user.click(await screen.findByRole('button', { name: 'Sửa challenge' }));
    view.rerender(tree(upcoming({ version: 2, name: 'Tên người khác' })));
    await user.clear(screen.getByLabelText('Tên challenge'));
    await user.type(screen.getByLabelText('Tên challenge'), 'Mới');
    await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));
    await waitFor(() => expect(h.api.updateChallenge).toHaveBeenCalled());
    expect(h.api.updateChallenge).toHaveBeenCalledWith('kbb', 3, { name: 'Mới' });
  });

  it('A double click on Xác nhận xóa deletes once', async () => {
    const user = userEvent.setup();
    renderWithQuery(<ChallengeLeadControls c={upcoming({ participants: 0 })} onDeleted={vi.fn()} />);
    await user.click(await screen.findByRole('button', { name: 'Xóa challenge' }));
    const confirm = screen.getByRole('button', { name: 'Xác nhận xóa' });
    fireEvent.click(confirm);
    fireEvent.click(confirm);
    await waitFor(() => expect(h.api.deleteChallenge).toHaveBeenCalled());
    expect(h.api.deleteChallenge).toHaveBeenCalledTimes(1);
  });

  it('After a refused delete the user can confirm again', async () => {
    const user = userEvent.setup();
    const onDeleted = vi.fn();
    vi.mocked(h.api.deleteChallenge).mockRejectedValueOnce(new Error('challenge not found'));
    renderWithQuery(<ChallengeLeadControls c={upcoming({ participants: 0 })} onDeleted={onDeleted} />);
    await user.click(await screen.findByRole('button', { name: 'Xóa challenge' }));
    await user.click(screen.getByRole('button', { name: 'Xác nhận xóa' }));
    await screen.findByRole('alert');
    await user.click(screen.getByRole('button', { name: 'Xác nhận xóa' }));
    await waitFor(() => expect(onDeleted).toHaveBeenCalledTimes(1));
    expect(h.api.deleteChallenge).toHaveBeenCalledTimes(2);
  });

  it('A double click on Xác nhận hủy cancels once', async () => {
    const user = userEvent.setup();
    renderWithQuery(<ChallengeLeadControls c={running()} onDeleted={vi.fn()} />);
    await user.click(await screen.findByRole('button', { name: 'Hủy challenge' }));
    const confirm = screen.getByRole('button', { name: 'Xác nhận hủy' });
    fireEvent.click(confirm);
    fireEvent.click(confirm);
    await waitFor(() => expect(h.api.cancelChallenge).toHaveBeenCalled());
    expect(h.api.cancelChallenge).toHaveBeenCalledTimes(1);
  });

  it('After a refused cancel the user can confirm again', async () => {
    const user = userEvent.setup();
    vi.mocked(h.api.cancelChallenge).mockRejectedValueOnce(new Error('this challenge was cancelled and is not running'));
    renderWithQuery(<ChallengeLeadControls c={running()} onDeleted={vi.fn()} />);
    await user.click(await screen.findByRole('button', { name: 'Hủy challenge' }));
    await user.click(screen.getByRole('button', { name: 'Xác nhận hủy' }));
    await screen.findByRole('alert');
    await user.click(screen.getByRole('button', { name: 'Xác nhận hủy' }));
    await waitFor(() => expect(h.api.cancelChallenge).toHaveBeenCalledTimes(2));
  });
});
