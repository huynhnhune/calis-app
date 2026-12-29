// End-to-end checks for the challenge polish: create-form date layout, long names, the member count and the leave dialog (trial mode).
// spec: challenges (Consistency target within the challenge's days, Leaving asks first, Grid on commit and consistency challenges) — change challenge-polish
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { openAs, tab } from './helpers';

const UPCOMING = /Không bỏ buổi/;
const CONSISTENCY = /Chăm chỉ 30 ngày/;

async function openChallengeTab(page: Page) {
  await tab(page, 'Nhóm').click();
  await page.getByRole('tab', { name: 'Challenge' }).click();
}

async function openChallenge(page: Page, name: RegExp) {
  const back = page.getByRole('button', { name: '← Tất cả challenge' });
  if (await back.count()) await back.click();
  await openChallengeTab(page);
  await page.getByRole('button', { name }).click();
}

async function overflow(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

async function attach(page: Page, testInfo: TestInfo, name: string) {
  await testInfo.attach(name, { body: await page.screenshot(), contentType: 'image/png' });
}

test('Layout: create form date inputs show the whole year at 320 and 390px', async ({ page }, testInfo) => {
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 800 });
    await openAs(page, 'Phi Le', 'group');
    await openChallengeTab(page);
    await page.getByRole('button', { name: '+ Tạo challenge' }).click();
    const start = await page.getByLabel('Bắt đầu').boundingBox();
    const end = await page.getByLabel('Kết thúc').boundingBox();
    expect(start && end, `date inputs at ${width}px`).toBeTruthy();
    expect(start!.width, `start date width at ${width}px`).toBeGreaterThanOrEqual(width === 320 ? 200 : 158);
    if (width === 320) expect(Math.abs(start!.y - end!.y), 'stacked at 320px').toBeGreaterThan(10);
    else expect(Math.abs(start!.y - end!.y), 'side by side at 390px').toBeLessThanOrEqual(2);
    expect(await overflow(page), `create form at ${width}px`).toBeLessThanOrEqual(0);
    await attach(page, testInfo, `create-form-${width}.png`);
    await page.getByRole('button', { name: 'Đóng' }).click();
  }
});

test('Layout: a 300-character name does not scroll the list or the page sideways', async ({ page }, testInfo) => {
  const longName = 'A'.repeat(300);
  await page.setViewportSize({ width: 320, height: 800 });
  await openAs(page, 'Phi Le', 'group');
  await openChallenge(page, UPCOMING);
  await page.getByRole('button', { name: 'Sửa challenge', exact: true }).click();
  await page.getByLabel('Tên challenge').fill(longName);
  await page.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(page.getByRole('region', { name: 'Sửa challenge' })).toHaveCount(0);
  await page.getByRole('button', { name: '← Tất cả challenge' }).click();
  const name = page.locator('.ch-n', { hasText: 'AAAA' }).first();
  await expect(name).toBeVisible();
  const width = await name.evaluate((el) => el.getBoundingClientRect().width);
  expect(width, 'name width at 320px').toBeLessThanOrEqual(260);
  expect(await overflow(page), 'list at 320px').toBeLessThanOrEqual(0);
  await name.click();
  expect(await overflow(page), 'challenge page at 320px').toBeLessThanOrEqual(0);
  await attach(page, testInfo, 'long-name-320.png');
});

test('Layout: 10 thành viên stays on one line at 320px', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openAs(page, 'Phi Le', 'group');
  const count = page.locator('.group-cover-count');
  await expect(count).toHaveText('10 thành viên');
  const tops = await count.evaluate((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    return [...range.getClientRects()].map((r) => Math.round(r.top));
  });
  expect(new Set(tops).size, 'text lines at 320px').toBe(1);
  expect(await overflow(page), 'group tab at 320px').toBeLessThanOrEqual(0);
  await attach(page, testInfo, 'group-count-320.png');
});

test('A participant leaves Chăm chỉ 30 ngày after confirming', async ({ page }) => {
  await openAs(page, 'Đông', 'group');
  await openChallenge(page, CONSISTENCY);
  await page.getByRole('button', { name: 'Rời challenge' }).click();
  await expect(page.getByText('Rời challenge này?')).toBeVisible();
  await page.getByRole('button', { name: 'Xác nhận rời' }).click();
  await expect(page.getByRole('button', { name: 'Tham gia challenge' })).toBeVisible();
  await expect(page.getByText('Rời challenge này?')).toHaveCount(0);
});
