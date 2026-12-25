// spec: workout-library (Lessons in five sections, Combos) — change add-leader-management-ui
// spec: workout-library (Library forms save only complete rows, Unsaved library work survives another screen) — change library-form-fixes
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

async function newCombo() {
  const user = await openLibrary();
  await user.click(await screen.findByRole('button', { name: '+ Tạo combo' }));
  await user.type(screen.getByLabelText('Mã combo'), '5md');
  await screen.findAllByRole('option', { name: 'Pull-up' });
  await user.selectOptions(screen.getByLabelText('Bài trong vòng 1'), 'pullup');
  return user;
}

async function newLesson() {
  const user = await openLibrary();
  await user.click(await screen.findByRole('button', { name: 'Mở thư viện giáo án' }));
  await user.click(await screen.findByRole('button', { name: '+ Soạn giáo án' }));
  await user.type(screen.getByLabelText('Tên giáo án'), 'Pull day B');
  await screen.findAllByRole('option', { name: 'Pull-up' });
  await user.selectOptions(screen.getByLabelText('Bài 1'), 'pullup');
  return user;
}

describe('Library forms save only complete rows', () => {
  it('Combo row without an exercise', async () => {
    const user = await newCombo();
    await user.click(screen.getByRole('button', { name: '+ Thêm bài vào vòng' }));
    const save = screen.getByRole('button', { name: 'Lưu combo' });
    expect(save).toBeDisabled();
    expect(save).toHaveAccessibleDescription('Chọn bài ở dòng 2 hoặc xóa dòng đó.');
    await user.click(screen.getByRole('button', { name: 'Xóa bài 2 khỏi combo' }));
    await user.click(save);
    expect(h.api.saveCombo).toHaveBeenCalledWith(null, '5md', [{ exercise: 'pullup', reps: 5 }]);
  });

  it.each(['', '0', '-5'])('Combo with a wrong number (%j)', async (value) => {
    const user = await newCombo();
    const reps = screen.getByLabelText('Số rep 1');
    await user.clear(reps);
    if (value) await user.type(reps, value);
    const save = screen.getByRole('button', { name: 'Lưu combo' });
    expect(save).toBeDisabled();
    expect(save).toHaveAccessibleDescription('Pull-up ở dòng 1: số rep phải là số nguyên lớn hơn 0.');
    expect(reps).toBeInvalid();
  });

  it('Lesson row without an exercise', async () => {
    const user = await newLesson();
    await user.click(screen.getByRole('button', { name: '+ Thêm bài' }));
    const save = screen.getByRole('button', { name: 'Lưu giáo án' });
    expect(save).toBeDisabled();
    expect(save).toHaveAccessibleDescription('Chọn bài ở dòng 2 hoặc xóa dòng đó.');
  });

  it.each([['Hiệp 1', 'hiệp'], ['Rep/giây 1', 'rep']])('Lesson with a wrong number (%s)', async (label, word) => {
    const user = await newLesson();
    await user.clear(screen.getByLabelText(label));
    const save = screen.getByRole('button', { name: 'Lưu giáo án' });
    expect(save).toBeDisabled();
    expect(save).toHaveAccessibleDescription(`Pull-up ở dòng 1: số ${word} phải là số nguyên lớn hơn 0.`);
    expect(screen.getByLabelText(label)).toBeInvalid();
  });
});

describe('Unsaved library work survives another screen', () => {
  it('Combo draft survives another tab', async () => {
    const user = await newCombo();
    await user.click(screen.getByRole('tab', { name: 'Thành viên' }));
    expect(screen.queryByLabelText('Mã combo')).toBeNull();
    await user.click(screen.getByRole('tab', { name: 'Thư viện' }));
    expect(await screen.findByLabelText('Mã combo')).toHaveValue('5md');
    await screen.findAllByRole('option', { name: 'Pull-up' });
    expect(screen.getByLabelText('Bài trong vòng 1')).toHaveValue('pullup');
  });

  it('Lesson draft survives another screen', async () => {
    const user = await newLesson();
    await user.click(screen.getByRole('button', { name: '← Giao bài' }));
    await user.click(await screen.findByRole('button', { name: 'Mở thư viện giáo án' }));
    expect(await screen.findByLabelText('Tên giáo án')).toHaveValue('Pull day B');
    expect(screen.getByLabelText('Bài 1')).toHaveValue('pullup');
  });

  it('Cancelled draft is gone', async () => {
    const user = await newCombo();
    await user.click(screen.getByRole('button', { name: 'Hủy' }));
    await user.click(screen.getByRole('tab', { name: 'Thành viên' }));
    await user.click(screen.getByRole('tab', { name: 'Thư viện' }));
    await screen.findByRole('button', { name: '+ Tạo combo' });
    expect(screen.queryByLabelText('Mã combo')).toBeNull();
  });
});
