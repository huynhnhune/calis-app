// spec: workout-library (Lessons in five sections, Combos) — change add-leader-management-ui
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, phi } from '../../test/fakeApi';
import { renderWithQuery } from '../../test/render';
import type { Api } from '../../shared/api/types';
import { AssignScreen } from './AssignScreen';

const h = vi.hoisted(() => ({ api: null as unknown as Api }));
vi.mock('../../shared/api', () => ({ get api() { return h.api; } }));

beforeEach(() => { h.api = fakeApi(phi); });

async function openLibrary() {
  const user = userEvent.setup();
  renderWithQuery(<AssignScreen />);
  await user.click(await screen.findByRole('tab', { name: 'Thư viện' }));
  return user;
}

describe('Library', () => {
  it('saves a lesson whose items carry a section', async () => {
    const user = await openLibrary();
    await user.click(await screen.findByRole('button', { name: 'Mở thư viện giáo án' }));
    await user.click(await screen.findByRole('button', { name: '+ Soạn giáo án' }));
    await user.type(screen.getByLabelText('Tên giáo án'), 'Pull day B');
    await user.selectOptions(screen.getByLabelText('Phần 1'), 'warm');
    await user.selectOptions(screen.getByLabelText('Bài 1'), 'joints');
    await user.clear(screen.getByLabelText('Hiệp 1'));
    await user.type(screen.getByLabelText('Hiệp 1'), '1');
    await user.clear(screen.getByLabelText('Rep/giây 1'));
    await user.type(screen.getByLabelText('Rep/giây 1'), '120');
    await user.click(screen.getByRole('button', { name: 'Lưu giáo án' }));
    expect(h.api.saveLesson).toHaveBeenCalledWith(null, 'Pull day B', '',
      [{ section: 'warm', exercise: 'joints', combo: null, sets: 1, reps: 120 }]);
  });

  it('creates the 5md combo', async () => {
    const user = await openLibrary();
    await user.click(await screen.findByRole('button', { name: '+ Tạo combo' }));
    await user.type(screen.getByLabelText('Mã combo'), '5md');
    await user.selectOptions(screen.getByLabelText('Bài trong vòng 1'), 'pullup');
    await user.clear(screen.getByLabelText('Số rep 1'));
    await user.type(screen.getByLabelText('Số rep 1'), '5');
    await user.click(screen.getByRole('button', { name: '+ Thêm bài vào vòng' }));
    await user.selectOptions(screen.getByLabelText('Bài trong vòng 2'), 'pushup');
    await user.clear(screen.getByLabelText('Số rep 2'));
    await user.type(screen.getByLabelText('Số rep 2'), '10');
    await user.click(screen.getByRole('button', { name: 'Lưu combo' }));
    expect(h.api.saveCombo).toHaveBeenCalledWith(null, '5md', [{ exercise: 'pullup', reps: 5 }, { exercise: 'pushup', reps: 10 }]);
  });
});
