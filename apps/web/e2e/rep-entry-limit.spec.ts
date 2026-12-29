// End-to-end check for the entry limit of 10.000: the limit line fits at 320px without sideways scroll (trial mode).
// spec: challenges (One entry takes at most 10.000) — change rep-entry-limit
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { openAs, tab } from './helpers';

const TOTAL = /7\.000 Push-up/;
const LINE = 'Mỗi lần ghi tối đa 10.000 rep.';

async function openChallengeTab(page: Page) {
  await tab(page, 'Nhóm').click();
  await page.getByRole('tab', { name: 'Challenge' }).click();
}

async function overflow(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

async function attach(page: Page, testInfo: TestInfo, name: string) {
  await testInfo.attach(name, { body: await page.screenshot(), contentType: 'image/png' });
}

test('Layout: the entry limit line causes no sideways scroll at 320px', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openAs(page, 'Leo', 'group');
  await openChallengeTab(page);
  await page.getByRole('button', { name: TOTAL }).click();
  await page.getByLabel('Số hôm nay').fill('10001');
  await expect(page.getByText(LINE)).toBeVisible();
  expect(await overflow(page), 'page at 320px with the limit line').toBeLessThanOrEqual(0);
  await attach(page, testInfo, 'entry-limit-320.png');
});
