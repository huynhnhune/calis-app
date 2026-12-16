// spec: membership (Sign in with Google, Joining with a code)
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi } from '../../test/fakeApi';
import { renderWithQuery } from '../../test/render';
import type { Api } from '../../shared/api/types';
import { JoinGroup } from './JoinGroup';
import { SignIn } from './SignIn';

const h = vi.hoisted(() => ({ api: null as unknown as Api }));
vi.mock('../../shared/api', () => ({ get api() { return h.api; } }));

beforeEach(() => { h.api = fakeApi(); });

describe('onboarding', () => {
  it('Sign-in screen offers only Google', async () => {
    const user = userEvent.setup();
    renderWithQuery(<SignIn />);
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryByLabelText('Email')).toBeNull();
    expect(screen.queryByLabelText('Mã 6 số')).toBeNull();
    expect(screen.queryByLabelText(/mật khẩu/i)).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Đăng nhập bằng Google' }));
    expect(h.api.signInWithGoogle).toHaveBeenCalled();
  });

  it('Cancelled Google sign-in stays signed out', async () => {
    const user = userEvent.setup();
    vi.mocked(h.api.lastSignInFailed).mockResolvedValue(true);
    const first = renderWithQuery(<SignIn />);
    expect(await screen.findByText('Đăng nhập Google chưa hoàn tất. Thử lại nhé.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Đăng nhập bằng Google' })).toBeEnabled();
    first.unmount();

    h.api = fakeApi();
    vi.mocked(h.api.signInWithGoogle).mockRejectedValue(new Error('popup closed'));
    renderWithQuery(<SignIn />);
    await user.click(screen.getByRole('button', { name: 'Đăng nhập bằng Google' }));
    expect(await screen.findByText('Đăng nhập Google chưa hoàn tất. Thử lại nhé.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Đăng nhập bằng Google' })).toBeEnabled();
  });

  it('Expired code', async () => {
    const user = userEvent.setup();
    vi.mocked(h.api.joinGroup).mockRejectedValue(new Error('invite code has expired'));
    renderWithQuery(<JoinGroup onJoined={() => undefined} />);
    await user.type(screen.getByLabelText('Mã mời'), 'LVT-7Q2K');
    await user.type(screen.getByLabelText('Tên hiển thị'), 'Leo');
    await user.click(screen.getByRole('button', { name: 'Vào nhóm' }));
    expect(await screen.findByText('Mã mời đã hết hạn. Nhờ anh Phi Le tạo mã mới.')).toBeInTheDocument();
    expect(screen.getByLabelText('Mã mời')).toHaveValue('LVT-7Q2K');
    expect(screen.getByLabelText('Tên hiển thị')).toHaveValue('Leo');
  });

  it('Invalid code shows a Vietnamese message', async () => {
    const user = userEvent.setup();
    vi.mocked(h.api.joinGroup).mockRejectedValue(new Error('invite code is invalid'));
    renderWithQuery(<JoinGroup onJoined={() => undefined} />);
    await user.type(screen.getByLabelText('Mã mời'), 'LVT-XXXX');
    await user.type(screen.getByLabelText('Tên hiển thị'), 'Leo');
    await user.click(screen.getByRole('button', { name: 'Vào nhóm' }));
    expect(await screen.findByText('Mã mời không đúng. Kiểm tra lại giúp mình nhé.')).toBeInTheDocument();
    expect(screen.getByLabelText('Mã mời')).toHaveValue('LVT-XXXX');
    expect(screen.getByLabelText('Tên hiển thị')).toHaveValue('Leo');
  });

  it('Code entry needs a code and a name', async () => {
    const user = userEvent.setup();
    renderWithQuery(<JoinGroup onJoined={() => undefined} />);
    const join = screen.getByRole('button', { name: 'Vào nhóm' });
    expect(join).toBeDisabled();
    await user.type(screen.getByLabelText('Mã mời'), 'LVT-7Q2K');
    expect(join).toBeDisabled();
    await user.clear(screen.getByLabelText('Mã mời'));
    await user.type(screen.getByLabelText('Tên hiển thị'), '   ');
    expect(join).toBeDisabled();
    await user.type(screen.getByLabelText('Mã mời'), 'LVT-7Q2K');
    expect(join).toBeDisabled();
    await user.clear(screen.getByLabelText('Tên hiển thị'));
    await user.type(screen.getByLabelText('Tên hiển thị'), 'Leo');
    expect(join).toBeEnabled();
  });
});
