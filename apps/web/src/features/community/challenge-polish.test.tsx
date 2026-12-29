// spec: challenges (Consistency target within the challenge's days, Leaving asks first, Grid on commit and consistency challenges) — change challenge-polish
import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, phi } from '../../test/fakeApi';
import { renderWithQuery } from '../../test/render';
import type { Api, Challenge } from '../../shared/api/types';
import { Challenges } from './Challenges';

const h = vi.hoisted(() => ({ api: null as unknown as Api }));
vi.mock('../../shared/api', () => ({ get api() { return h.api; } }));

beforeEach(() => { h.api = fakeApi(); });

const cons = (patch: Partial<Challenge> = {}): Challenge => ({
  id: 'cons', name: 'Chăm chỉ 30 ngày', type: 'consistency', startDay: '2026-11-22', endDay: '2026-12-21', joined: true,
  penalty: null, progress: null, myRank: null, participants: 4, target: 30, minRate: null, checkedToday: false,
  myBeforePhoto: null, myAfterPhoto: null, myCheckins: 2, ...patch,
});
const LEAVE_BODY = 'Bạn sẽ không còn trong bảng xếp hạng. Kết quả đã ghi vẫn được giữ và được tính lại nếu bạn tham gia lại.';

function renderCard(challenge: Challenge) {
  vi.mocked(h.api.challenges).mockImplementation(async () => [challenge]);
  return renderWithQuery(<Challenges open={challenge.id} onOpen={vi.fn()} />);
}

async function openCreateForm() {
  h.api = fakeApi(phi);
  const user = userEvent.setup();
  renderWithQuery(<Challenges open={null} onOpen={vi.fn()} />);
  await user.click(await screen.findByRole('button', { name: '+ Tạo challenge' }));
  return user;
}

describe("Consistency target within the challenge's days", () => {
  it('Create form refuses a target above the days', async () => {
    const user = await openCreateForm();
    await user.type(screen.getByLabelText('Tên challenge'), 'Chăm chỉ 31 ngày');
    await user.selectOptions(screen.getByLabelText('Loại'), 'consistency');
    fireEvent.change(screen.getByLabelText('Bắt đầu'), { target: { value: '2026-12-01' } });
    fireEvent.change(screen.getByLabelText('Kết thúc'), { target: { value: '2026-12-31' } });
    await user.type(screen.getByLabelText('Mục tiêu (số ngày)'), '32');
    expect(screen.getByRole('button', { name: 'Tạo challenge' })).toBeDisabled();
    expect(screen.getByText('Mục tiêu không được lớn hơn số ngày của challenge (31 ngày).')).toBeInTheDocument();
  });

  it('Create form allows a target equal to the days', async () => {
    const user = await openCreateForm();
    await user.type(screen.getByLabelText('Tên challenge'), 'Chăm chỉ 31 ngày');
    await user.selectOptions(screen.getByLabelText('Loại'), 'consistency');
    fireEvent.change(screen.getByLabelText('Bắt đầu'), { target: { value: '2026-12-01' } });
    fireEvent.change(screen.getByLabelText('Kết thúc'), { target: { value: '2026-12-31' } });
    await user.type(screen.getByLabelText('Mục tiêu (số ngày)'), '31');
    expect(screen.getByRole('button', { name: 'Tạo challenge' })).toBeEnabled();
    expect(screen.queryByText(/không được lớn hơn số ngày/)).toBeNull();
  });

  it('Commit type reads Cam kết (ảnh trước/sau) (create form)', async () => {
    await openCreateForm();
    expect(screen.getByRole('option', { name: 'Cam kết (ảnh trước/sau)' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'Cam kết (tỉ lệ tối thiểu, ảnh trước/sau)' })).toBeNull();
  });
});

describe('Leaving asks first', () => {
  it('Rời challenge asks first', async () => {
    const user = userEvent.setup();
    renderCard(cons());
    await user.click(await screen.findByRole('button', { name: 'Rời challenge' }));
    expect(screen.getByText('Rời challenge này?')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Xác nhận rời' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Thôi' })).toBeInTheDocument();
    expect(h.api.leaveChallenge).not.toHaveBeenCalled();
  });

  it('Leave dialog shows the body sentence', async () => {
    const user = userEvent.setup();
    renderCard(cons());
    await user.click(await screen.findByRole('button', { name: 'Rời challenge' }));
    expect(screen.getByText(LEAVE_BODY)).toBeInTheDocument();
  });

  it('Thôi keeps the participation', async () => {
    const user = userEvent.setup();
    renderCard(cons());
    await user.click(await screen.findByRole('button', { name: 'Rời challenge' }));
    await user.click(screen.getByRole('button', { name: 'Thôi' }));
    expect(screen.queryByText('Rời challenge này?')).toBeNull();
    expect(h.api.leaveChallenge).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Rời challenge' })).toBeInTheDocument();
  });

  it('Double tap on Xác nhận rời sends one request', async () => {
    let joined = true;
    vi.mocked(h.api.challenges).mockImplementation(async () => [cons({ joined })]);
    vi.mocked(h.api.leaveChallenge).mockImplementation(async () => { joined = false; });
    const user = userEvent.setup();
    renderWithQuery(<Challenges open="cons" onOpen={vi.fn()} />);
    await user.click(await screen.findByRole('button', { name: 'Rời challenge' }));
    const confirm = screen.getByRole('button', { name: 'Xác nhận rời' });
    fireEvent.click(confirm);
    fireEvent.click(confirm);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Tham gia challenge' })).toBeInTheDocument());
    expect(h.api.leaveChallenge).toHaveBeenCalledTimes(1);
  });

  it('Leave error stays in the dialog', async () => {
    vi.mocked(h.api.leaveChallenge).mockRejectedValueOnce(new Error('this challenge was cancelled and is not running'));
    const user = userEvent.setup();
    renderCard(cons());
    await user.click(await screen.findByRole('button', { name: 'Rời challenge' }));
    await user.click(screen.getByRole('button', { name: 'Xác nhận rời' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Challenge đã hủy nên không thay đổi được nữa.');
    expect(screen.getByText('Rời challenge này?')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Rời challenge', hidden: true })).toBeInTheDocument();
    expect(screen.getAllByRole('alert')).toHaveLength(1);
  });
});
