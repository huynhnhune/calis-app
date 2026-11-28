// spec: openspec/specs/app-shell (Navigation, Trial mode) — change add-end-to-end-tests
import { expect, test } from '@playwright/test';
import { openAs, tab } from './helpers';

test('Member tabs', async ({ page }) => {
  await openAs(page, 'Leo');
  const nav = page.getByRole('navigation', { name: 'Điều hướng' });
  await expect(nav.getByRole('link')).toHaveText(['Lịch', 'Tập chung', 'Nhóm', 'Tôi']);
  await expect(page.getByRole('heading', { name: 'Lịch tập' })).toBeVisible();
});

test('Leader tab', async ({ page }) => {
  await openAs(page, 'Phi Le');
  await expect(tab(page, 'Quản lý')).toBeVisible();
  await tab(page, 'Quản lý').click();
  await expect(page.getByRole('heading', { name: 'Quản lý' })).toBeVisible();
});

test('Try without a server', async ({ page }) => {
  await openAs(page, 'Leo');
  await expect(page.getByText('Chế độ thử')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Buổi tập trong ngày' })).toContainText('18:00 · Tập chung');
  await page.getByLabel('Đang là').selectOption({ label: 'Phi Le' });
  await expect(tab(page, 'Quản lý')).toBeVisible();
});
