// End-to-end journeys for editing, deleting and cancelling challenges (trial mode, real rules in PGlite).
// spec: challenges (Deleting an upcoming challenge, Cancelling a running challenge, Cancelled challenge in the list and on its page, New start day not in the past, Unsaved challenge edits) — change edit-challenge
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { openAs, tab } from './helpers';

const UPCOMING = /Không bỏ buổi/;
const CORE = /Core 30 ngày/;
const CONSISTENCY = /Chăm chỉ 30 ngày/;
const vietnamToday = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' });

async function viewAs(page: Page, label: string) {
  await page.getByLabel('Đang xem với tư cách').selectOption({ label });
}

async function openChallenge(page: Page, name: RegExp) {
  const back = page.getByRole('button', { name: '← Tất cả challenge' });
  if (await back.count()) await back.click();
  await tab(page, 'Nhóm').click();
  await page.getByRole('tab', { name: 'Challenge' }).click();
  await page.getByRole('button', { name }).click();
}

async function makeViceLead(page: Page) {
  await openAs(page, 'Phi Le', 'group');
  await tab(page, 'Giao bài').click();
  await page.getByRole('tab', { name: 'Thành viên' }).click();
  await page.getByRole('button', { name: 'Xem hồ sơ Đông' }).click();
  await page.getByRole('button', { name: 'Đặt làm vice lead' }).click();
  await expect(page.getByRole('button', { name: 'Thôi vice lead' })).toBeVisible();
}

async function overflow(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

async function attach(page: Page, testInfo: TestInfo, name: string) {
  await testInfo.attach(name, { body: await page.screenshot(), contentType: 'image/png' });
}

test('Confirmed delete removes the challenge for everyone', async ({ page }) => {
  await openAs(page, 'Leo', 'group');
  await openChallenge(page, UPCOMING);
  await page.getByRole('button', { name: 'Tham gia challenge' }).click();
  await expect(page.getByRole('button', { name: 'Rời challenge' })).toBeVisible();

  await viewAs(page, 'Phi Le (trưởng nhóm)');
  await openChallenge(page, UPCOMING);
  await page.getByRole('button', { name: 'Xóa challenge', exact: true }).click();
  await page.getByRole('button', { name: 'Xác nhận xóa' }).click();
  await expect(page.getByRole('button', { name: '+ Tạo challenge' })).toBeVisible();
  await expect(page.getByRole('button', { name: UPCOMING })).toHaveCount(0);

  await viewAs(page, 'Leo');
  await tab(page, 'Nhóm').click();
  await page.getByRole('tab', { name: 'Challenge' }).click();
  await expect(page.getByRole('button', { name: UPCOMING })).toHaveCount(0);
});

test('Leader cancels a running challenge', async ({ page }) => {
  await openAs(page, 'Phi Le', 'group');
  await openChallenge(page, CORE);
  const card = page.getByRole('article', { name: 'Core 30 ngày' });
  await expect(page.getByRole('button', { name: 'Sửa challenge', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Hủy challenge', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Xóa challenge', exact: true })).toHaveCount(0);

  await page.getByRole('button', { name: 'Hủy challenge', exact: true }).click();
  await page.getByRole('button', { name: 'Xác nhận hủy' }).click();
  await expect(card.getByText('Đã hủy', { exact: true })).toBeVisible();
  await expect(card).toContainText('còn 0 ngày');
  await expect(card.getByRole('button', { name: 'Check-in hôm nay' })).toHaveCount(0);
});

test('Cancelled challenge folds with the ended ones', async ({ page }) => {
  await openAs(page, 'Phi Le', 'group');
  await openChallenge(page, CORE);
  await page.getByRole('button', { name: 'Hủy challenge', exact: true }).click();
  await page.getByRole('button', { name: 'Xác nhận hủy' }).click();
  await expect(page.getByRole('article', { name: 'Core 30 ngày' }).getByText('Đã hủy', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: '← Tất cả challenge' }).click();
  await expect(page.getByRole('button', { name: CORE })).toHaveCount(0);
  await page.getByText('Đã kết thúc (2)').click();
  const row = page.getByRole('button', { name: CORE });
  await expect(row).toContainText('Đã hủy');
  await expect(row).not.toContainText('Còn');
  await expect(row.locator('.bar')).toHaveCount(0);
});

test('Moving the start to today starts the challenge', async ({ page }) => {
  await openAs(page, 'Leo', 'group');
  await openChallenge(page, UPCOMING);
  await page.getByRole('button', { name: 'Tham gia challenge' }).click();

  await viewAs(page, 'Phi Le (trưởng nhóm)');
  await openChallenge(page, UPCOMING);
  await page.getByRole('button', { name: 'Sửa challenge', exact: true }).click();
  await page.getByLabel('Bắt đầu').fill(vietnamToday());
  await page.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(page.getByRole('region', { name: 'Sửa challenge' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Hủy challenge', exact: true })).toBeVisible();

  await viewAs(page, 'Leo');
  await openChallenge(page, UPCOMING);
  await expect(page.getByRole('button', { name: 'Check-in hôm nay' })).toBeVisible();
  await page.getByRole('button', { name: '← Tất cả challenge' }).click();
  await expect(page.getByRole('button', { name: UPCOMING })).toContainText('Còn');
});

test('Another tab drops the changes', async ({ page }) => {
  await openAs(page, 'Phi Le', 'group');
  await openChallenge(page, UPCOMING);
  await page.getByRole('button', { name: 'Sửa challenge', exact: true }).click();
  await page.getByLabel('Tên challenge').fill('Đổi tên thử');

  await tab(page, 'Lịch').click();
  await tab(page, 'Nhóm').click();
  await page.getByRole('tab', { name: 'Challenge' }).click();
  await expect(page.getByRole('region', { name: 'Sửa challenge' })).toHaveCount(0);
  await page.getByRole('button', { name: UPCOMING }).click();
  await expect(page.getByRole('heading', { level: 2, name: UPCOMING })).toBeVisible();
  await expect(page.getByText('Đổi tên thử')).toHaveCount(0);
});

test('Reload drops the changes', async ({ page }) => {
  await openAs(page, 'Phi Le', 'group');
  await openChallenge(page, UPCOMING);
  await page.getByRole('button', { name: 'Sửa challenge', exact: true }).click();
  await page.getByLabel('Tên challenge').fill('Đổi tên thử');

  await page.reload();
  await expect(page.getByRole('navigation', { name: 'Điều hướng' })).toBeVisible();
  await openChallenge(page, UPCOMING);
  await expect(page.getByRole('region', { name: 'Sửa challenge' })).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 2, name: UPCOMING })).toBeVisible();
});

test('Every member sees the new name after the vice lead renames', async ({ page }) => {
  await makeViceLead(page);
  await viewAs(page, 'Đông (vice lead)');
  await openChallenge(page, UPCOMING);
  await page.getByRole('button', { name: 'Sửa challenge', exact: true }).click();
  await page.getByLabel('Tên challenge').fill('Không bỏ buổi tháng 1');
  await page.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Không bỏ buổi tháng 1' })).toBeVisible();

  await viewAs(page, 'Leo');
  await openChallenge(page, /Không bỏ buổi tháng 1/);
  await expect(page.getByRole('heading', { level: 2, name: 'Không bỏ buổi tháng 1' })).toBeVisible();
});

test('Check-in hôm nay stays after Thôi', async ({ page }) => {
  await makeViceLead(page);
  await viewAs(page, 'Đông (vice lead)');
  await openChallenge(page, CONSISTENCY);
  await expect(page.getByRole('button', { name: 'Check-in hôm nay' })).toBeVisible();
  await page.getByRole('button', { name: 'Hủy challenge', exact: true }).click();
  await page.getByRole('button', { name: 'Thôi' }).click();
  await expect(page.getByRole('button', { name: 'Check-in hôm nay' })).toBeVisible();
});

test('The page after a delete shows the list', async ({ page }) => {
  await openAs(page, 'Phi Le', 'group');
  await openChallenge(page, UPCOMING);
  await page.getByRole('button', { name: 'Xóa challenge', exact: true }).click();
  await page.getByRole('button', { name: 'Xác nhận xóa' }).click();
  await expect(page.getByRole('button', { name: '+ Tạo challenge' })).toBeVisible();
  await expect(page.getByRole('button', { name: UPCOMING })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Xác nhận xóa' })).toHaveCount(0);
});

test('Layout: edit form at 320 and 390px has no horizontal scroll', async ({ page }, testInfo) => {
  for (const width of [320, 360, 390]) {
    await page.setViewportSize({ width, height: 800 });
    await openAs(page, 'Phi Le', 'group');
    await openChallenge(page, UPCOMING);
    await page.getByRole('button', { name: 'Sửa challenge', exact: true }).click();
    await expect(page.getByRole('region', { name: 'Sửa challenge' })).toBeVisible();
    expect(await overflow(page), `upcoming form at ${width}px`).toBeLessThanOrEqual(0);
    await attach(page, testInfo, `edit-upcoming-${width}.png`);
    await page.getByRole('button', { name: 'Hủy', exact: true }).click();

    await page.getByRole('button', { name: '← Tất cả challenge' }).click();
    await page.getByRole('button', { name: CORE }).click();
    await page.getByRole('button', { name: 'Sửa challenge', exact: true }).click();
    await expect(page.getByRole('region', { name: 'Sửa challenge' })).toBeVisible();
    expect(await overflow(page), `running form at ${width}px`).toBeLessThanOrEqual(0);
    await attach(page, testInfo, `edit-running-${width}.png`);
  }
});

test('Layout: delete and cancel dialogs at 320 and 390px have no horizontal scroll', async ({ page }, testInfo) => {
  for (const width of [320, 360, 390]) {
    await page.setViewportSize({ width, height: 800 });
    await openAs(page, 'Phi Le', 'group');
    await openChallenge(page, UPCOMING);
    await page.getByRole('button', { name: 'Xóa challenge', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Xác nhận xóa' })).toBeVisible();
    expect(await overflow(page), `delete dialog at ${width}px`).toBeLessThanOrEqual(0);
    const thoi = page.getByRole('button', { name: 'Thôi' });
    await expect.poll(async () => (await thoi.boundingBox())?.height ?? 0, { message: `Thôi button height at ${width}px` }).toBeGreaterThanOrEqual(48);
    await attach(page, testInfo, `dialog-delete-${width}.png`);
    await page.getByRole('button', { name: 'Thôi' }).click();

    await page.getByRole('button', { name: '← Tất cả challenge' }).click();
    await page.getByRole('button', { name: CORE }).click();
    await page.getByRole('button', { name: 'Hủy challenge', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Xác nhận hủy' })).toBeVisible();
    expect(await overflow(page), `cancel dialog at ${width}px`).toBeLessThanOrEqual(0);
    await attach(page, testInfo, `dialog-cancel-${width}.png`);
    await page.getByRole('button', { name: 'Thôi' }).click();
  }
});

test('Cancelled header: the type pill and Đã hủy sit side by side at 320 and 390px', async ({ page }) => {
  await openAs(page, 'Phi Le', 'group');
  await openChallenge(page, CORE);
  await page.getByRole('button', { name: 'Hủy challenge', exact: true }).click();
  await page.getByRole('button', { name: 'Xác nhận hủy' }).click();
  await viewAs(page, 'Leo');
  const back = page.getByRole('button', { name: '← Tất cả challenge' });
  if (await back.count()) await back.click();
  await tab(page, 'Nhóm').click();
  await page.getByRole('tab', { name: 'Challenge' }).click();
  await expect(page.getByRole('button', { name: UPCOMING })).toBeVisible();
  await page.getByText(/Đã kết thúc \(/).click();
  await page.getByRole('button', { name: CORE }).click();
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 800 });
    const pills = await page.locator('header.screen-head', { has: page.getByRole('heading', { level: 2, name: 'Core 30 ngày' }) }).evaluate((header) => {
      const type = header.querySelector('.challenge-kind')!.getBoundingClientRect();
      const cancelled = [...header.querySelectorAll('.pill')].find((el) => el.textContent?.trim() === 'Đã hủy')!.getBoundingClientRect();
      return { type: { top: type.top, right: type.right }, cancelled: { top: cancelled.top, left: cancelled.left, width: cancelled.width }, headerWidth: header.getBoundingClientRect().width };
    });
    expect(Math.abs(pills.cancelled.top - pills.type.top), `same row at ${width}px`).toBeLessThanOrEqual(2);
    expect(pills.cancelled.left, `beside the type pill at ${width}px`).toBeGreaterThanOrEqual(pills.type.right);
    expect(pills.cancelled.width, `narrower than half the header at ${width}px`).toBeLessThan(pills.headerWidth / 2);
  }
});

test('Layout: exercise rows on Core 30 ngày keep the dose on one line and the section under the name at 320, 360 and 390px', async ({ page }) => {
  for (const width of [320, 360, 390]) {
    await page.setViewportSize({ width, height: 800 });
    await openAs(page, 'Phi Le', 'group');
    await openChallenge(page, CORE);
    await expect(page.locator('.challenge-ex').first()).toBeVisible();
    const rows = await page.evaluate(() => [...document.querySelectorAll('.challenge-ex')].map((row) => {
      const name = row.querySelector('.challenge-ex-name > span:first-child')!.getBoundingClientRect();
      const section = row.querySelector('.challenge-ex-section')!.getBoundingClientRect();
      const dose = row.querySelector('.challenge-ex-dose')!;
      const range = document.createRange();
      range.selectNodeContents(dose);
      const lines = new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
      const sectionStyle = getComputedStyle(row.querySelector('.challenge-ex-section')!);
      return { lines, sectionBelowName: section.top >= name.bottom - 1, doseOnNameLine: Math.abs(dose.getBoundingClientRect().top - name.top) <= 4,
        borderTop: parseFloat(sectionStyle.borderTopWidth), gap: section.top - name.bottom };
    }));
    expect(rows.length, `rows at ${width}px`).toBeGreaterThan(0);
    expect(rows.filter((r) => r.lines !== 1), `dose on one line at ${width}px`).toEqual([]);
    expect(rows.filter((r) => !r.sectionBelowName), `section under name at ${width}px`).toEqual([]);
    expect(rows.filter((r) => !r.doseOnNameLine), `dose on the name line at ${width}px`).toEqual([]);
    expect(rows.filter((r) => r.borderTop !== 0), `section has no top border at ${width}px`).toEqual([]);
    expect(rows.filter((r) => r.gap >= 6), `section sits under the name, gap under 6px at ${width}px`).toEqual([]);
    expect(await overflow(page), `no sideways scroll at ${width}px`).toBeLessThanOrEqual(0);
  }
});
