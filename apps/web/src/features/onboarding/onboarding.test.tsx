// spec: membership (Joining with a code)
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
  it('sends a sign-in code to the email', async () => {
    const user = userEvent.setup();
    renderWithQuery(<SignIn />);
    await user.type(screen.getByLabelText('Email'), 'leo@example.com');
    await user.click(screen.getByRole('button', { name: 'Gửi mã đăng nhập' }));
    expect(h.api.signIn).toHaveBeenCalledWith('leo@example.com');
    expect(await screen.findByLabelText('Mã 6 số trong email')).toBeInTheDocument();
  });

  it('explains an expired invite code', async () => {
    const user = userEvent.setup();
    vi.mocked(h.api.joinGroup).mockRejectedValue(new Error('invite code has expired'));
    renderWithQuery(<JoinGroup onJoined={() => undefined} />);
    await user.type(screen.getByLabelText('Mã mời'), 'LVT-7Q2K');
    await user.type(screen.getByLabelText('Tên hiển thị'), 'Leo');
    await user.click(screen.getByRole('button', { name: 'Vào nhóm' }));
    expect(await screen.findByText('Mã mời đã hết hạn. Nhờ anh Phi Le tạo mã mới.')).toBeInTheDocument();
  });
});
