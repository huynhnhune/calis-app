// End-to-end journeys through the real database rules (trial mode).
// spec: training-calendar, daily-log, park-sessions, challenges, community — change add-end-to-end-tests
import { expect, test } from '@playwright/test';
import { jpeg, openAs, tab } from './helpers';

test('member day: confirm the park session, tick, skip with a reason, complete', async ({ page }) => {
  await openAs(page, 'Leo');
  await page.getByRole('button', { name: 'Tập ở công viên' }).click();
  const card = page.getByRole('region', { name: 'Bài hôm nay' });
  await expect(card.getByRole('checkbox')).toHaveCount(4);
  await expect(card.getByRole('button', { name: 'Hoàn thành · 0/4' })).toBeDisabled();
  for (const name of ['Xoay khớp vai, hông', 'Push-up', 'Giãn cơ toàn thân']) {
    const box = card.getByRole('checkbox', { name: `Đã tập ${name}` });
    await box.click();
    await expect(box).toBeChecked();
  }
  await expect(card.getByRole('button', { name: 'Hoàn thành · 3/4' })).toBeDisabled();
  await card.getByRole('button', { name: 'Bỏ qua Pull-up' }).click();
  await card.getByRole('button', { name: 'Đau hoặc chấn thương' }).click();
  await card.getByRole('button', { name: 'Lưu lý do' }).click();
  await expect(card.getByText('Bỏ qua · Đau hoặc chấn thương')).toBeVisible();
  await card.getByRole('button', { name: 'Hoàn thành (bỏ qua 1 bài)' }).click();
  await expect(page.getByText('Đã hoàn thành buổi tập')).toBeVisible();

  // The leader sees the skip with its reason (profile / Recent skips).
  await page.getByLabel('Đang là').selectOption({ label: 'Phi Le' });
  await tab(page, 'Quản lý').click();
  await page.getByRole('button', { name: 'Thành viên' }).click();
  await page.getByRole('button', { name: /^Leo/ }).click();
  await expect(page.getByText(/Pull-up: Đau hoặc chấn thương/)).toBeVisible();
});

test('leader cancels a session with a reason and the member sees it', async ({ page }) => {
  await openAs(page, 'Phi Le', 'schedule');
  const first = page.locator('article.card').first();
  await first.getByRole('button', { name: 'Hủy buổi' }).click();
  await first.getByLabel('Lý do hủy').fill('Trời mưa');
  await first.getByRole('button', { name: 'Xác nhận hủy' }).click();
  await expect(first.getByText('Đã hủy')).toBeVisible();

  await page.getByLabel('Đang là').selectOption({ label: 'Leo' });
  await tab(page, 'Lịch').click();
  await expect(page.getByRole('region', { name: 'Buổi tập trong ngày' })).toContainText('Trời mưa');
  await tab(page, 'Nhóm').click();
  await expect(page.getByText(/Phi Le hủy buổi tập chung .*: Trời mưa/)).toBeVisible();
});

test('challenge: join Core 30 ngày with a before photo, then check in', async ({ page }) => {
  await openAs(page, 'Leo', 'group');
  await page.getByRole('button', { name: 'Challenge' }).click();
  const card = page.locator('article.card', { hasText: 'Core 30 ngày' });
  await expect(card.getByRole('button', { name: 'Tham gia challenge' })).toBeDisabled();
  await card.getByLabel(/Ảnh trước/).setInputFiles({ name: 'bung.jpg', mimeType: 'image/jpeg', buffer: await jpeg(page, 3024, 4032) });
  await card.getByRole('button', { name: 'Tham gia challenge' }).click();
  await card.getByRole('button', { name: 'Check-in hôm nay' }).click();
  await expect(card.getByText('Hôm nay đã check-in')).toBeVisible();
  await expect(card.getByRole('img', { name: 'Ảnh trước của bạn' })).toBeVisible();

  // Challenge photos stay out of the album (community / Challenge photos are excluded).
  await page.getByRole('button', { name: 'Album' }).click();
  await expect(page.getByText('Chưa có ảnh nào.')).toBeVisible();
});

test('album photo is resized to 1600px before upload', async ({ page }) => {
  await openAs(page, 'Leo', 'group');
  await page.getByRole('button', { name: 'Album' }).click();
  await page.getByLabel('Chọn ảnh').setInputFiles({ name: 'sang.jpg', mimeType: 'image/jpeg', buffer: await jpeg(page, 4032, 3024) });
  await page.getByLabel('Chú thích').fill('Sáng nay');
  await page.getByRole('button', { name: 'Đăng ảnh' }).click();
  const img = page.getByRole('img', { name: 'Sáng nay · Leo' });
  await expect(img).toBeVisible();
  await expect.poll(() => img.evaluate((el: HTMLImageElement) => [el.naturalWidth, el.naturalHeight])).toEqual([1600, 1200]);
});
