// spec: challenges (Who edits and deletes challenges, Editing an upcoming challenge, Only changed fields count, New start day not in the past, Editing a running challenge, Edited by someone else since the form opened, Cancelling while others act, Unsaved challenge edits) — change edit-challenge
// spec: challenges (Consistency target within the challenge's days, Commit type name) — change challenge-polish
import { ChakraProvider } from '@chakra-ui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, phi } from '../../test/fakeApi';
import { renderWithQuery } from '../../test/render';
import { system } from '../../shared/ui/theme';
import type { Api, Challenge } from '../../shared/api/types';
import { ChallengeEditForm } from './ChallengeEditForm';

const h = vi.hoisted(() => ({ api: null as unknown as Api }));
vi.mock('../../shared/api', () => ({ get api() { return h.api; } }));

beforeEach(() => { h.api = fakeApi(phi); });

const noKeep = '2026-11-25';
const base = (patch: Partial<Challenge> = {}): Challenge => ({
  id: 'c1', name: 'Tháng 1 – Không bỏ buổi', type: 'consistency', startDay: '2026-12-03', endDay: '2027-01-31', joined: false,
  penalty: null, progress: null, myRank: null, participants: 0, target: 26, minRate: null, checkedToday: false,
  myBeforePhoto: null, myAfterPhoto: null, version: 3, ...patch,
});
const core = (patch: Partial<Challenge> = {}): Challenge => base({
  id: 'core', name: 'Core 30 ngày', type: 'commit', startDay: '2026-11-20', endDay: '2026-12-19', target: null, minRate: 0.75, participants: 3, ...patch,
});

function renderLive(c: Challenge, mode: 'upcoming' | 'running' = 'upcoming') {
  const onClose = vi.fn();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const tree = (next: Challenge, m: 'upcoming' | 'running') => (
    <ChakraProvider value={system}><QueryClientProvider client={client}><ChallengeEditForm c={next} mode={m} onClose={onClose} /></QueryClientProvider></ChakraProvider>
  );
  const view = render(tree(c, mode));
  return { onClose, rerender: (next: Challenge, m: 'upcoming' | 'running' = mode) => view.rerender(tree(next, m)) };
}

function renderForm(c: Challenge, mode: 'upcoming' | 'running' = 'upcoming') {
  const onClose = vi.fn();
  renderWithQuery(<ChallengeEditForm c={c} mode={mode} onClose={onClose} />);
  return { onClose };
}

describe('ChallengeEditForm', () => {
  it('Leader opens the edit form with saved values', () => {
    renderForm(base());
    expect(screen.getByRole('region', { name: 'Sửa challenge' })).toBeInTheDocument();
    expect(screen.getByLabelText('Tên challenge')).toHaveValue('Tháng 1 – Không bỏ buổi');
    expect(screen.getByLabelText('Loại')).toHaveValue('consistency');
    expect(screen.getByLabelText('Bắt đầu')).toHaveValue('2026-12-03');
    expect(screen.getByLabelText('Kết thúc')).toHaveValue('2027-01-31');
    expect(screen.getByLabelText('Mục tiêu (số ngày)')).toHaveValue(26);
  });

  it('Edit form shows the exercise and the team target', async () => {
    vi.mocked(h.api.exercises).mockResolvedValue([{ id: 'squat', name: 'Squat', unit: 'rep' }]);
    renderForm(base({ id: 'sq', name: 'Squat tháng 1', type: 'total', exerciseId: 'squat', target: 500, teamTarget: 3000, startDay: '2026-12-01', endDay: '2026-12-31' }));
    await waitFor(() => expect(screen.getByLabelText('Bài tập')).toHaveValue('squat'));
    expect(screen.getByLabelText('Mục tiêu (tổng rep)')).toHaveValue(500);
    expect(screen.getByLabelText('Mục tiêu cả nhóm')).toHaveValue(3000);
  });

  it('Type is locked once someone joined', () => {
    renderForm(base({ participants: 7 }));
    expect(screen.getByLabelText('Loại')).toBeDisabled();
    expect(screen.getByText('Đã có người tham gia nên không đổi được loại challenge.')).toBeInTheDocument();
  });

  it('Type unlocks when the only participant left', () => {
    renderForm(base({ participants: 0 }));
    expect(screen.getByLabelText('Loại')).toBeEnabled();
  });

  it('Edit form refuses a wrong consistency target', async () => {
    const user = userEvent.setup();
    renderForm(base());
    const save = screen.getByRole('button', { name: 'Lưu thay đổi' });
    const target = screen.getByLabelText('Mục tiêu (số ngày)');
    await user.clear(target);
    expect(save).toBeDisabled();
    await user.type(target, '0');
    expect(save).toBeDisabled();
    await user.clear(target);
    await user.type(target, '2.5');
    expect(save).toBeDisabled();
  });

  it('Edit form refuses an end before the start', () => {
    renderForm(base());
    fireEvent.change(screen.getByLabelText('Kết thúc'), { target: { value: '2026-12-01' } });
    expect(screen.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled();
  });

  it('Form refuses a blank name', async () => {
    const user = userEvent.setup();
    renderForm(core(), 'running');
    await user.clear(screen.getByLabelText('Tên challenge'));
    await user.type(screen.getByLabelText('Tên challenge'), '   ');
    expect(screen.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled();
  });

  it('Form refuses a start day in the past', () => {
    renderForm(base());
    fireEvent.change(screen.getByLabelText('Bắt đầu'), { target: { value: noKeep } });
    expect(screen.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled();
  });

  it('Running form shows only name, description and reward', () => {
    renderForm(core(), 'running');
    expect(screen.getByLabelText('Tên challenge')).toBeInTheDocument();
    expect(screen.getByLabelText('Mô tả')).toBeInTheDocument();
    expect(screen.getByLabelText('Phần thưởng')).toBeInTheDocument();
    expect(screen.queryByLabelText('Loại')).toBeNull();
    expect(screen.queryByLabelText('Bắt đầu')).toBeNull();
    expect(screen.getByText('Challenge đang chạy: chỉ sửa được tên, mô tả và phần thưởng.')).toBeInTheDocument();
  });

  it('Second save of the same field is refused', async () => {
    const user = userEvent.setup();
    vi.mocked(h.api.updateChallenge).mockRejectedValueOnce(new Error('this challenge was changed by someone else'));
    renderForm(base());
    await user.clear(screen.getByLabelText('Tên challenge'));
    await user.type(screen.getByLabelText('Tên challenge'), 'Không bỏ buổi B');
    await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Challenge vừa được người khác sửa. Mở lại để xem bản mới.');
    expect(screen.getByLabelText('Tên challenge')).toHaveValue('Không bỏ buổi B');
    expect(h.api.updateChallenge).toHaveBeenCalledTimes(1);
    expect(h.api.updateChallenge).toHaveBeenCalledWith('c1', 3, { name: 'Không bỏ buổi B' });
    expect(h.api.challenges).not.toHaveBeenCalled();
  });

  it('Edit form open when the challenge is cancelled', async () => {
    const user = userEvent.setup();
    vi.mocked(h.api.updateChallenge).mockRejectedValueOnce(new Error('this challenge was cancelled and is not running'));
    renderForm(core(), 'running');
    await user.clear(screen.getByLabelText('Tên challenge'));
    await user.type(screen.getByLabelText('Tên challenge'), 'Core 30 mới');
    await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Challenge đã hủy nên không thay đổi được nữa.');
    expect(screen.getByLabelText('Tên challenge')).toHaveValue('Core 30 mới');
    expect(h.api.challenges).not.toHaveBeenCalled();
  });

  it('Hủy drops the changes', async () => {
    const user = userEvent.setup();
    const { onClose } = renderForm(base());
    await user.clear(screen.getByLabelText('Tên challenge'));
    await user.type(screen.getByLabelText('Tên challenge'), 'Đổi tên thử');
    await user.click(screen.getByRole('button', { name: 'Hủy' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(h.api.updateChallenge).not.toHaveBeenCalled();
  });

  describe('the form keeps what it opened with', () => {
    it('Save sends the version the form opened with', async () => {
      const user = userEvent.setup();
      const { rerender } = renderLive(base());
      rerender(base({ version: 4, name: 'Đổi bởi người khác' }));
      await user.clear(screen.getByLabelText('Tên challenge'));
      await user.type(screen.getByLabelText('Tên challenge'), 'Mới');
      await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));
      await waitFor(() => expect(h.api.updateChallenge).toHaveBeenCalled());
      expect(h.api.updateChallenge).toHaveBeenCalledWith('c1', 3, { name: 'Mới' });
    });
    it('An unrelated change by the other editor is not sent back', async () => {
      const user = userEvent.setup();
      const { rerender } = renderLive(base());
      rerender(base({ description: 'Mô tả của người khác' }));
      await user.clear(screen.getByLabelText('Tên challenge'));
      await user.type(screen.getByLabelText('Tên challenge'), 'Mới');
      await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));
      await waitFor(() => expect(h.api.updateChallenge).toHaveBeenCalled());
      expect(vi.mocked(h.api.updateChallenge).mock.calls[0]?.[2]).toEqual({ name: 'Mới' });
    });
    it('The mode stays as it opened when the challenge starts', async () => {
      const user = userEvent.setup();
      const { rerender } = renderLive(base());
      fireEvent.change(screen.getByLabelText('Bắt đầu'), { target: { value: '2026-12-10' } });
      rerender(base(), 'running');
      expect(screen.getByLabelText('Bắt đầu')).toHaveValue('2026-12-10');
      await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));
      await waitFor(() => expect(h.api.updateChallenge).toHaveBeenCalled());
      expect(vi.mocked(h.api.updateChallenge).mock.calls[0]?.[2]).toEqual(expect.objectContaining({ startDay: '2026-12-10' }));
    });
  });

  it('A double click on Lưu thay đổi saves once', async () => {
    const user = userEvent.setup();
    renderForm(base());
    await user.clear(screen.getByLabelText('Tên challenge'));
    await user.type(screen.getByLabelText('Tên challenge'), 'Một lần');
    const save = screen.getByRole('button', { name: 'Lưu thay đổi' });
    fireEvent.click(save);
    fireEvent.click(save);
    await waitFor(() => expect(h.api.updateChallenge).toHaveBeenCalled());
    expect(h.api.updateChallenge).toHaveBeenCalledTimes(1);
  });
});

describe("Consistency target within the challenge's days (edit form)", () => {
  it('Edit form refuses a shorter end below the target', () => {
    renderForm(base({ endDay: '2027-01-02' }));
    fireEvent.change(screen.getByLabelText('Kết thúc'), { target: { value: '2026-12-22' } });
    expect(screen.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled();
    expect(screen.getByText('Mục tiêu không được lớn hơn số ngày của challenge (20 ngày).')).toBeInTheDocument();
  });

  it('Commit type reads Cam kết (ảnh trước/sau)', () => {
    renderForm(base({ type: 'commit', participants: 0, target: null, minRate: 0.75 }));
    expect(screen.getByRole('option', { name: 'Cam kết (ảnh trước/sau)' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'Cam kết (tỉ lệ tối thiểu, ảnh trước/sau)' })).not.toBeInTheDocument();
  });
});

describe("Consistency target within the challenge's days (older challenge)", () => {
  it('Older challenge with a larger target keeps it (upcoming)', async () => {
    const user = userEvent.setup();
    renderForm(base({ endDay: '2027-01-01', target: 35 }));
    await user.clear(screen.getByLabelText('Tên challenge'));
    await user.type(screen.getByLabelText('Tên challenge'), 'Tên mới');
    expect(screen.queryByText('Mục tiêu không được lớn hơn số ngày của challenge (30 ngày).')).not.toBeInTheDocument();
    const save = screen.getByRole('button', { name: 'Lưu thay đổi' });
    expect(save).toBeEnabled();
    await user.click(save);
    await waitFor(() => expect(h.api.updateChallenge).toHaveBeenCalledWith('c1', 3, { name: 'Tên mới' }));
  });
});
