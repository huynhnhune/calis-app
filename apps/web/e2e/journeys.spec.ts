// End-to-end journeys through the real database rules (trial mode).
// spec: training-calendar, daily-log, park-sessions, challenges, community, membership — change add-end-to-end-tests
import { expect, test } from '@playwright/test';
import { jpeg, openAs, tab } from './helpers';

test('member day: confirm the park session, tick, skip with a reason, complete', async ({ page }) => {
  await openAs(page, 'Leo');
  await page.getByRole('button', { name: 'Tập ở công viên' }).click();
  const card = page.getByRole('region', { name: 'Bài hôm nay' });
  // Nâng cao's workout today: the 5md combo, muscle-up negatives, tuck front lever, pistol squats and L-sit.
  await expect(card.getByRole('checkbox')).toHaveCount(5);
  await expect(card.getByRole('button', { name: 'Hoàn thành · 0/5' })).toBeDisabled();
  for (const name of ['5md', 'Muscle-up negative', 'Tuck front lever', 'L-sit']) {
    const box = card.getByRole('checkbox', { name });
    await card.locator('.ex-name', { hasText: name }).click();
    await expect(box).toBeChecked();
  }
  await expect(card.getByRole('button', { name: 'Hoàn thành · 4/5' })).toBeDisabled();
  await card.getByRole('button', { name: 'Bỏ qua Pistol squat (mỗi chân)' }).click();
  await card.getByRole('button', { name: 'Đau hoặc chấn thương' }).click();
  await card.getByRole('button', { name: 'Lưu lý do' }).click();
  await expect(card.getByText('Bỏ qua · Đau hoặc chấn thương')).toBeVisible();
  await card.getByRole('button', { name: 'Hoàn thành (bỏ qua 1 bài)' }).click();
  await expect(page.getByText('Đã hoàn thành buổi tập')).toBeVisible();

  // The leader sees the skip with its reason (profile / Recent skips).
  await page.getByLabel('Đang xem với tư cách').selectOption({ label: 'Phi Le (trưởng nhóm)' });
  await tab(page, 'Giao bài').click();
  await page.getByRole('tab', { name: 'Thành viên' }).click();
  await page.getByRole('button', { name: 'Xem hồ sơ Leo' }).click();
  await expect(page.getByText(/Pistol squat \(mỗi chân\): Đau hoặc chấn thương/)).toBeVisible();
});

test('Trial picker marks the vice lead', async ({ page }) => {
  await openAs(page, 'Phi Le', 'assign');
  await tab(page, 'Giao bài').click();
  await page.getByRole('tab', { name: 'Thành viên' }).click();
  await page.getByRole('button', { name: 'Xem hồ sơ Đông' }).click();
  await page.getByRole('button', { name: 'Đặt làm vice lead' }).click();
  await expect(page.getByRole('button', { name: 'Thôi vice lead' })).toBeVisible();
  await page.getByLabel('Đang xem với tư cách').selectOption({ label: 'Đông (vice lead)' });
  await expect(tab(page, 'Giao bài')).toBeVisible();
  await tab(page, 'Tôi').click();
  await expect(page.getByText('Vice lead · Nhóm Trung cấp')).toBeVisible();
});

// spec: specs/workout-assignment/spec.md — A level's new workout starts empty; Copying says where it came from; An empty workout cannot be assigned; A plan cell opens the editor screen; Assigning goes back to the day; Deleting asks first
test('leader assigns from the weekly plan and can remove the assigned workout', async ({ page }) => {
  await openAs(page, 'Phi Le', 'assign');
  const plan = page.getByRole('group', { name: 'Kế hoạch' });
  const open = plan.getByRole('button', { name: /Nhóm Trung cấp.*chưa giao bài/ }).first();
  const where = (await open.getAttribute('aria-label'))!.split(' · ')[0]!; // "Nhóm Trung cấp, T5, 10/12"
  await open.click();
  await expect(plan).toHaveCount(0);
  // A new workout starts empty: no source line, and Giao bài stays disabled until an exercise is picked.
  await expect(page.getByText(/^Đang dùng /)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Giao bài', exact: true })).toBeDisabled();
  // Copying names its source: the first option of the recent assigned workouts.
  const copy = page.getByLabel('Giáo án hoặc bài đã giao');
  const recent = await copy.locator('optgroup[label="Bài đã giao gần đây"] option').first().getAttribute('value');
  await copy.selectOption(recent!);
  await expect(page.getByText(/^Đang dùng bài của /)).toBeVisible();
  await page.getByRole('button', { name: 'Giao bài', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText(`Đã giao bài cho ${where.replace(', ', ' · ')}.`);
  await expect(page.getByRole('form', { name: 'Soạn bài' })).toHaveCount(0);
  await expect(plan).toBeVisible();
  // The same cell now opens that workout to edit or delete; the day card only shows it.
  const cell = plan.getByRole('button', { name: `${where} · đã giao bài`, exact: true });
  await cell.click();
  const form = page.getByRole('form', { name: 'Soạn bài' });
  await expect(form.getByRole('button', { name: 'Lưu thay đổi', exact: true })).toBeVisible();
  await form.getByRole('button', { name: 'Xóa bài của Nhóm Trung cấp', exact: true }).click();
  await form.getByRole('button', { name: 'Xác nhận xóa', exact: true }).click();
  await expect(form).toHaveCount(0);
  await expect(page.getByRole('status')).toHaveText('Đã xóa bài.');
  await expect(plan.getByRole('button', { name: `${where} · chưa giao bài`, exact: true })).toBeVisible();
});

// spec: specs/workout-assignment/spec.md — Another screen; A link from Lịch; Assigning goes back to the day; An empty workout cannot be assigned
test('a half-written workout waits while the leader looks at the calendar', async ({ page }) => {
  await openAs(page, 'Phi Le', 'assign');
  const open = page.getByRole('group', { name: 'Kế hoạch' }).getByRole('button', { name: /Nhóm Trung cấp.*chưa giao bài/ }).first();
  const where = (await open.getAttribute('aria-label'))!.split(' · ')[0]!;
  await open.click();
  const form = page.getByRole('form', { name: 'Soạn bài' });
  const note = form.getByLabel('Ghi chú cho người tập');
  await note.fill('Mang dây kháng lực, nghỉ 90 giây.');
  await form.getByLabel('Bài tập 1').selectOption({ index: 1 });
  await expect(page.getByRole('tab', { name: 'Thư viện' })).toHaveCount(0);

  // Another screen, then back through the leader card on Lịch, which shows today.
  await tab(page, 'Lịch').click();
  await page.getByRole('link', { name: /Giao bài · hôm nay/ }).click();
  await expect(form).toBeVisible();
  await expect(note).toHaveValue('Mang dây kháng lực, nghỉ 90 giây.');
  await expect(page.getByRole('region', { name: 'Bài trong ngày' })).toHaveCount(0);
  await form.getByRole('button', { name: 'Giao bài', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText(`Đã giao bài cho ${where.replace(', ', ' · ')}.`);
  await expect(page.getByRole('group', { name: 'Kế hoạch' })).toBeVisible();
});

test('leader edits a member’s own workout and the member trains with the change', async ({ page }) => {
  await openAs(page, 'Phi Le', 'assign');
  const day = page.getByRole('region', { name: 'Bài trong ngày' });
  await expect(day).toContainText('Đông · bài riêng');
  await day.getByRole('button', { name: 'Sửa bài của Đông' }).click();
  const form = page.getByRole('form', { name: 'Soạn bài' });
  await expect(form.getByRole('heading', { name: 'Sửa bài' })).toBeVisible();
  await expect(form.getByLabel('Ghi chú cho người tập')).toHaveValue(/Vai trái còn hơi đau/);
  await form.getByRole('spinbutton', { name: 'Số hiệp' }).first().fill('3');
  await form.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(day.getByRole('status')).toHaveText('Đã lưu bài của Đông.');
  await expect(day).toContainText('Pull-up 3 × 6 · Band pull-apart 3 × 15');

  await page.getByLabel('Đang xem với tư cách').selectOption({ label: 'Đông' });
  await tab(page, 'Lịch').click();
  await expect(page.getByText('Bạn: Tập ở công viên')).toBeVisible(); // he said yes to today's park session
  const card = page.getByRole('region', { name: 'Bài hôm nay' });
  await expect(card.getByRole('checkbox')).toHaveCount(4);
  await expect(card.getByText('3 × 6', { exact: true })).toBeVisible();
  await expect(card.getByText('Band pull-apart', { exact: true })).toBeVisible();
  await expect(card.getByRole('checkbox', { name: 'Dips' })).toHaveCount(0);
  await card.getByText('Ghi chú của anh Phi Le').click();
  await expect(card.getByText(/Vai trái còn hơi đau/)).toBeVisible();
});

test('leader cancels a session with a reason and the member sees it', async ({ page }) => {
  await openAs(page, 'Phi Le', 'schedule');
  const first = page.locator('article.card').first();
  await first.getByRole('button', { name: 'Hủy buổi' }).click();
  await first.getByLabel('Lý do hủy').fill('Trời mưa');
  await first.getByRole('button', { name: 'Xác nhận hủy' }).click();
  await expect(first.getByText('Đã hủy')).toBeVisible();

  await page.getByLabel('Đang xem với tư cách').selectOption({ label: 'Leo' });
  await tab(page, 'Lịch').click();
  await expect(page.getByRole('region', { name: 'Buổi tập trong ngày' })).toContainText('Trời mưa');
  await tab(page, 'Nhóm').click();
  await expect(page.getByText(/Phi Le hủy buổi tập chung .*: Trời mưa/)).toBeVisible();
});

test('challenge: join Core 30 ngày with a before photo, then check in', async ({ page }) => {
  await openAs(page, 'Leo', 'group');
  await page.getByRole('tab', { name: 'Challenge' }).click();
  await page.getByRole('button', { name: /Core 30 ngày/ }).click();
  const card = page.getByRole('article', { name: 'Core 30 ngày' });
  await expect(card.getByRole('button', { name: 'Tham gia challenge' })).toBeDisabled();
  await card.getByLabel(/Ảnh trước/).setInputFiles({ name: 'bung.jpg', mimeType: 'image/jpeg', buffer: await jpeg(page, 3024, 4032) });
  await card.getByRole('button', { name: 'Tham gia challenge' }).click();
  await card.getByRole('button', { name: 'Check-in hôm nay' }).click();
  await expect(card.getByText('Hôm nay đã check-in')).toBeVisible();
  await expect(card.getByRole('img', { name: 'Ảnh trước của bạn' })).toBeVisible();

  // Challenge photos stay out of the album (community / Challenge photos are excluded).
  await page.getByRole('button', { name: '← Tất cả challenge' }).click();
  await page.getByRole('tab', { name: 'Album' }).click();
  await expect(page.getByText(/^Chưa có ảnh nào\./)).toBeVisible();
});

test('Minimum no longer reachable', async ({ page }) => {
  await openAs(page, 'Đông', 'group');
  await page.getByRole('tab', { name: 'Challenge' }).click();
  await page.getByRole('button', { name: /Thử thách 23 ngày/ }).click();
  const card = page.getByRole('article', { name: 'Thử thách 23 ngày' });
  await expect(card.getByText('Không thể đạt 96%', { exact: true })).toBeVisible();
  await expect(card).toContainText('12/23 ngày cần đạt · còn 10 ngày');
  await expect(card).toContainText('Không còn đủ ngày để đạt mức tối thiểu.');
});

test('Checked-in days and missed days', async ({ page }) => {
  await openAs(page, 'Đông', 'group');
  await page.getByRole('tab', { name: 'Challenge' }).click();
  await page.getByRole('button', { name: /Core 30 ngày/ }).click();
  const card = page.getByRole('article', { name: 'Core 30 ngày' });
  await expect(card.getByRole('listitem', { name: /^Ngày 1, \d{2}\/\d{2}: không check-in$/ })).toBeVisible();
  await expect(card.getByRole('listitem', { name: /^Ngày 2, \d{2}\/\d{2}: không check-in$/ })).toBeVisible();
});

test('Today before check-in and upcoming days', async ({ page }) => {
  await openAs(page, 'Đông', 'group');
  await page.getByRole('tab', { name: 'Challenge' }).click();
  await page.getByRole('button', { name: /Core 30 ngày/ }).click();
  const card = page.getByRole('article', { name: 'Core 30 ngày' });
  await expect(card.getByRole('listitem', { name: /^Ngày 3, \d{2}\/\d{2}: hôm nay, chưa check-in$/ })).toBeVisible();
  await expect(card.getByRole('listitem', { name: /^Ngày 4, \d{2}\/\d{2}: chưa tới$/ })).toBeVisible();
});

test('Check-in marks today in the grid', async ({ page }) => {
  await openAs(page, 'Đông', 'group');
  await page.getByRole('tab', { name: 'Challenge' }).click();
  await page.getByRole('button', { name: /Core 30 ngày/ }).click();
  const card = page.getByRole('article', { name: 'Core 30 ngày' });
  await card.getByRole('button', { name: 'Check-in hôm nay' }).click();
  await expect(card.getByRole('listitem', { name: /^Ngày 3, \d{2}\/\d{2}: hôm nay, đã check-in$/ })).toBeVisible();
});

test('Grid shows only my own days', async ({ page }) => {
  await openAs(page, 'Đông', 'group');
  await page.getByRole('tab', { name: 'Challenge' }).click();
  await page.getByRole('button', { name: /Core 30 ngày/ }).click();
  const card = page.getByRole('article', { name: 'Core 30 ngày' });
  await expect(card.getByRole('listitem', { name: /^Ngày 2, \d{2}\/\d{2}: không check-in$/ })).toBeVisible();
});

test('Grid replaces the progress bar', async ({ page }) => {
  await openAs(page, 'Đông', 'group');
  await page.getByRole('tab', { name: 'Challenge' }).click();
  await page.getByRole('button', { name: /Thử thách 23 ngày/ }).click();
  const card = page.getByRole('article', { name: 'Thử thách 23 ngày' });
  await expect(card.getByText('Không thể đạt 96%', { exact: true })).toBeVisible();
  await expect(card).toContainText('12/23 ngày cần đạt · còn 10 ngày');
  await expect(card.locator('[title="Mốc 96%"]')).toHaveCount(0);
});

test('album photo is resized to 1600px before upload', async ({ page }) => {
  await openAs(page, 'Leo', 'group');
  await page.getByRole('tab', { name: 'Album' }).click();
  await page.getByLabel('+ Thêm ảnh').setInputFiles({ name: 'sang.jpg', mimeType: 'image/jpeg', buffer: await jpeg(page, 4032, 3024) });
  await page.getByLabel('Chú thích').fill('Sáng nay');
  await page.getByRole('button', { name: 'Đăng ảnh' }).click();
  const img = page.getByRole('img', { name: 'Sáng nay · Leo' });
  await expect(img).toBeVisible();
  await expect.poll(() => img.evaluate((el: HTMLImageElement) => [el.naturalWidth, el.naturalHeight])).toEqual([1600, 1200]);
});

test('profile records a new metric and uses the updated value', async ({ page }) => {
  await openAs(page, 'Leo', 'me');
  await page.getByRole('button', { name: '+ Ghi chỉ số mới' }).click();
  await page.getByLabel('Chỉ số', { exact: true }).selectOption('test:pullup');
  await page.getByLabel('Giá trị hôm nay').fill('21');
  await page.getByRole('button', { name: 'Lưu', exact: true }).click();
  const metric = page.getByRole('heading', { name: 'Max Pull-ups' }).locator('..');
  await expect(metric.getByText('21', { exact: true })).toBeVisible();
});

// The trial group has eight check-in events: seven from last week's session and one with reactions and a comment.
test('Check-ins stay off the feed', async ({ page }) => {
  await openAs(page, 'Leo', 'group');
  await expect(page.getByText('đạt chuỗi 28 ngày tập liên tục')).toBeVisible();
  for (const other of [/hủy buổi tập chung/, /phá kỷ lục Max Dips/, /lên hạng 5 trong challenge/, /lên bậc 3 Front lever/]) {
    await expect(page.getByRole('article').filter({ hasText: other })).toHaveCount(1);
  }
  await expect(page.getByRole('article')).toHaveCount(5);
  await expect(page.getByText(/check-in buổi tập chung/)).toHaveCount(0);
});

test('a group photo appears on the feed and opens in the album', async ({ page }) => {
  await openAs(page, 'Leo', 'group');
  await page.getByText('+ Đăng ảnh', { exact: true }).locator('input').setInputFiles({
    name: 'group.jpg', mimeType: 'image/jpeg', buffer: await jpeg(page, 320, 240),
  });
  await expect(page.getByRole('img', { name: 'Ảnh sắp đăng' })).toBeVisible();
  await page.getByLabel('Chú thích').fill('Buổi tập của nhóm');
  await page.getByRole('button', { name: 'Đăng ảnh', exact: true }).click();
  await expect(page.getByText('Buổi tập của nhóm', { exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Album', exact: true }).click();
  await page.getByRole('button', { name: 'Xem ảnh của Leo' }).click();
  await expect(page.getByRole('dialog', { name: 'Ảnh phóng to' })).toBeVisible();
});
