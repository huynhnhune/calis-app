// spec: openspec/specs/app-shell (Navigation, Trial mode) — change add-end-to-end-tests
// spec: ios-app (Web app keeps working alongside the iOS app: Trial mode unchanged on the web) — change ios-app-testflight
import { expect, test } from '@playwright/test';
import { openAs, tab } from './helpers';

test('Member tabs', async ({ page }) => {
  await openAs(page, 'Leo');
  const nav = page.getByRole('navigation', { name: 'Điều hướng' });
  await expect(nav.getByRole('link')).toHaveText(['Lịch', 'Tập chung', 'Nhóm', 'Tôi']);
  await expect(page.getByRole('heading', { name: 'Chào Leo' })).toBeVisible();
});

test('Leader tab', async ({ page }) => {
  await openAs(page, 'Phi Le');
  await expect(tab(page, 'Giao bài')).toBeVisible();
  await tab(page, 'Giao bài').click();
  await expect(page.getByRole('heading', { name: 'Giao bài', exact: true })).toBeVisible();
});

test('Try without a server', async ({ page }) => {
  await openAs(page, 'Leo');
  await expect(page.getByText('Chế độ thử')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Buổi tập trong ngày' })).toContainText('18:00 · Tập chung');
  await page.getByLabel('Đang xem với tư cách').selectOption({ label: 'Phi Le (trưởng nhóm)' });
  await expect(tab(page, 'Giao bài')).toBeVisible();
});

test('Trial mode unchanged on the web', async ({ page }) => {
  await openAs(page, 'Leo');
  await expect(page.getByText('Chế độ thử')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Buổi tập trong ngày' })).toContainText('18:00 · Tập chung');
  const dong = await page.locator('#trial-who option', { hasText: 'Đông' }).getAttribute('value');
  await page.getByLabel('Đang xem với tư cách').selectOption({ label: 'Đông' });
  await expect(page.getByLabel('Đang xem với tư cách')).toHaveValue(dong!);
});

test('Trial data covers the prototype group, challenge, profile, and leader cases', async ({ page }) => {
  await openAs(page, 'Leo', 'group');
  await expect(page.getByText('Đông phá kỷ lục Max Dips: 15 (cũ 13)')).toBeVisible();
  await expect(page.getByText('Như đạt chuỗi 28 ngày tập liên tục')).toBeVisible();
  await page.getByRole('tab', { name: 'Challenge' }).click();
  await expect(page.getByRole('button', { name: /Core 30 ngày/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Treo xà lâu hơn/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /7\.000 Push-up/ })).toBeVisible();
  await page.getByText(/^Đã kết thúc \(/).click();
  await expect(page.getByRole('button', { name: /Squat 3\.000/ })).toBeVisible();

  await tab(page, 'Tôi').click();
  await expect(page.getByText('23', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Max Pull-ups' })).toBeVisible();

  await page.getByLabel('Đang xem với tư cách').selectOption({ label: 'Phi Le (trưởng nhóm)' });
  await tab(page, 'Giao bài').click();
  await page.getByRole('tab', { name: 'Thư viện' }).click();
  await page.getByRole('button', { name: 'Mở thư viện giáo án' }).click();
  await expect(page.getByText('Circuit 5md')).toBeVisible();
  await expect(page.getByText('Push day A')).toBeVisible();

  await page.getByRole('button', { name: '← Giao bài', exact: true }).click();
  await page.getByRole('tab', { name: 'Thành viên' }).click();
  await expect(page.getByText('Lịch riêng · Tập T2 · T5 · T7')).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Level của Đông' })).toHaveValue('mid');
  await expect(page.getByRole('button', { name: 'Thứ Năm của Đông' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Xem hồ sơ Đông' }).click();
  await expect(page.getByText(/Dips: Vai trái còn đau/)).toBeVisible();
});

test('commitment ranking counts days since the challenge started, never above 100%', async ({ page }) => {
  await openAs(page, 'Leo', 'group');
  await page.getByRole('tab', { name: 'Challenge' }).click();
  await page.getByRole('button', { name: /Core 30 ngày/ }).click();
  const ranking = page.getByRole('heading', { name: /^Thành viên · \d+$/ }).locator('..');
  await expect(ranking.locator('.challenge-rank').first()).toContainText('67%'); // 2 of the 3 days so far
  for (const text of await ranking.locator('.challenge-rank > b').allTextContents()) expect(parseInt(text, 10)).toBeLessThanOrEqual(100);
});
