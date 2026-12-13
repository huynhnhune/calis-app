import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';
import { expect, test, type Page } from '@playwright/test';

const REFERENCE = new URL('http://127.0.0.1:5183/');
const UPDATE_BASELINES = process.env.UPDATE_VISUAL_BASELINES === '1';
const MAX_DIFF_RATIO = Number(process.env.VISUAL_MAX_DIFF_RATIO ?? '0.15');
const FIXED_TIME = new Date('2026-12-02T12:00:00+07:00');

type View = {
  name: string;
  hash: string;
  leader?: boolean;
  buttons?: Array<string | RegExp>;
  align?: string | RegExp;
  lessons?: boolean;
};
const SCREENS: View[] = [
  { name: 'calendar', hash: 'today' },
  { name: 'calendar-details', hash: 'today', buttons: ['Chi tiết'] },
  { name: 'calendar-workout', hash: 'today', buttons: ['Tự tập'], align: 'Bài hôm nay' },
  { name: 'calendar-crew', hash: 'today', buttons: [/Cả nhóm hôm nay/], align: 'Cả nhóm hôm nay' },
  { name: 'park-sessions', hash: 'schedule' },
  { name: 'park-session-details', hash: 'schedule', buttons: [/Xem chi tiết/], align: 'Các buổi sau' },
  { name: 'park-session-form', hash: 'schedule', leader: true, buttons: ['+ Thêm buổi'], align: 'Thêm buổi tập' },
  { name: 'group-feed', hash: 'group', buttons: ['Bảng tin'] },
  { name: 'group-comments', hash: 'group', buttons: ['Bảng tin', /^Bình luận/] },
  { name: 'group-challenges', hash: 'group', buttons: ['Challenge'] },
  { name: 'group-commitment', hash: 'group', buttons: ['Challenge', /Core 30 ngày/] },
  { name: 'group-ranking', hash: 'group', buttons: ['Challenge', /Treo xà lâu hơn/], align: /^Bảng xếp hạng · \d+$/ },
  { name: 'group-challenge-form', hash: 'group', leader: true, buttons: ['Challenge', '+ Tạo challenge'] },
  { name: 'group-album', hash: 'group', buttons: ['Album'] },
  { name: 'profile', hash: 'me' },
  { name: 'profile-metric', hash: 'me', buttons: ['+ Ghi chỉ số mới'], align: 'Ghi chỉ số mới' },
  { name: 'profile-days', hash: 'me', buttons: [/^Ngày tập/], align: 'Ngày tập của bạn' },
  { name: 'profile-privacy', hash: 'me', buttons: ['Quyền riêng tư và cài đặt'], align: 'Nhóm thấy chỉ số cơ thể của bạn' },
  { name: 'assign', hash: 'assign', leader: true },
  { name: 'assign-form', hash: 'assign', leader: true, buttons: [/^Nhóm Trung cấp, .+ · đã giao bài$/], align: 'Chép từ giáo án hoặc bài đã giao' },
  { name: 'assign-library', hash: 'assign', leader: true, buttons: ['Thư viện'] },
  { name: 'assign-lessons', hash: 'assign', leader: true, buttons: ['Thư viện'], lessons: true },
  { name: 'assign-members', hash: 'assign', leader: true, buttons: ['Thành viên'], align: 'Từng thành viên' },
  { name: 'assign-member-profile', hash: 'assign', leader: true, buttons: ['Thành viên', /^Xem hồ sơ Đông$/] },
];

async function prepare(page: Page, view: View, reference: boolean, colorScheme: 'light' | 'dark') {
  await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
  if (reference) {
    const target = new URL(REFERENCE.href);
    target.searchParams.set('audit', view.name);
    await page.goto(target.href);
    await page.getByLabel('Đang xem với tư cách').selectOption(view.leader ? 'phi' : 'leo');
    await page.evaluate((hash) => { location.hash = hash; }, view.hash);
  } else {
    await page.goto(`/?as=${view.leader ? 'Phi%20Le' : 'Leo'}&audit=${view.name}#${view.hash}`);
    await expect(page.getByLabel('Đang xem với tư cách')).toHaveValue(/.+/);
  }
  await expect(page.getByRole('navigation', { name: 'Điều hướng' })).toBeVisible();
  const section = page.locator('main');
  for (const name of view.buttons ?? []) {
    const control = typeof name === 'string'
      ? section.getByText(name, { exact: true }).first()
      : section.getByRole('button', { name }).first();
    await control.click({ timeout: 8_000 });
  }
  if (view.lessons) await section.getByText('Giáo án', { exact: true }).first().click({ timeout: 8_000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(150);
  if (view.align) {
    const anchor = typeof view.align === 'string' ? section.getByText(view.align, { exact: true }) : section.getByText(view.align);
    await anchor.first().evaluate((anchor) => {
      const header = document.querySelector('.top');
      const top = window.scrollY + anchor.getBoundingClientRect().top;
      const offset = top - (header?.getBoundingClientRect().bottom ?? 0) - 12;
      const shortage = offset + window.innerHeight - document.documentElement.scrollHeight;
      if (shortage > 0) {
        const main = document.querySelector('main');
        if (main) main.style.paddingBottom = `${parseFloat(getComputedStyle(main).paddingBottom) + shortage + 1}px`;
      }
      window.scrollTo(0, offset);
    }, undefined, { timeout: 8_000 });
  } else {
    await page.evaluate(() => window.scrollTo(0, 0));
  }
}

async function sharedStyles(page: Page, calendar: boolean) {
  return page.evaluate((includeCalendar) => {
    const computed = (selector: string, properties: string[]) => {
      const style = getComputedStyle(document.querySelector(selector)!);
      return properties.map((property) => style.getPropertyValue(property));
    };
    return {
      body: computed('body', ['font-family', 'font-size', 'line-height', 'background-color']),
      navigation: computed('nav a', ['font-size', 'line-height', 'gap', 'padding-top', 'padding-bottom']),
      icon: computed('nav svg', ['width', 'height', 'stroke-width']),
      activeIcon: computed('nav a[aria-current="page"] svg', ['background-color', 'color', 'padding-top']),
      content: computed('main', ['max-width', 'padding-left', 'padding-right', 'padding-top']),
      ...(includeCalendar ? {
        calendar: computed('.cal-card', ['gap', 'padding-top', 'border-radius']),
        calendarTitle: computed('.cal-top b', ['font-family', 'font-size', 'line-height', 'font-weight', 'text-transform']),
        selectedDay: computed('.cal-d.sel', ['background-color', 'color', 'border-radius']),
      } : {}),
    };
  }, calendar);
}

for (const colorScheme of ['light', 'dark'] as const) {
  test(`App screens match the prototype in ${colorScheme} mode`, async ({ page }, testInfo) => {
    test.setTimeout(180_000);
    const referencePage = await page.context().newPage();
    await page.clock.install({ time: FIXED_TIME });
    await referencePage.clock.install({ time: FIXED_TIME });
    try {
      for (const screen of SCREENS) {
        const name = colorScheme === 'light' && screen.name !== 'assign-members'
          ? screen.name : colorScheme === 'dark' && screen.name === 'assign-members' ? screen.name : `${screen.name}-${colorScheme}`;
        const result = await Promise.allSettled([prepare(page, screen, false, colorScheme), prepare(referencePage, screen, true, colorScheme)]);
        const failures = result.flatMap((r, index) => r.status === 'rejected'
          ? [`${index === 0 ? 'App' : 'Prototype'}: ${String(r.reason)}`] : []);
        expect.soft(failures, `${name}: could not open the compared state`).toEqual([]);
        if (failures.length) continue;
        if (!screen.buttons && !screen.align) {
          const [appStyles, prototypeStyles] = await Promise.all([
            sharedStyles(page, screen.name === 'calendar'), sharedStyles(referencePage, screen.name === 'calendar'),
          ]);
          expect.soft(appStyles, `${name}: shared type, icon and spacing styles`).toEqual(prototypeStyles);
        }
        const prototypePng = await referencePage.screenshot({ scale: 'css', animations: 'disabled', caret: 'hide' });
        const appPng = await page.screenshot({ scale: 'css', animations: 'disabled', caret: 'hide' });
        const baselinePath = testInfo.snapshotPath(`chakra-${name}.png`);

        if (UPDATE_BASELINES) {
          await mkdir(dirname(baselinePath), { recursive: true });
          await writeFile(baselinePath, prototypePng);
        }
        const baseline = UPDATE_BASELINES || !existsSync(baselinePath) ? prototypePng : await readFile(baselinePath);
        const expected = PNG.sync.read(baseline);
        const actual = PNG.sync.read(appPng);
        expect(actual.width, `${name} screenshot width`).toBe(expected.width);
        expect(actual.height, `${name} screenshot height`).toBe(expected.height);

        const diff = new PNG({ width: expected.width, height: expected.height });
        const differentPixels = pixelmatch(expected.data, actual.data, diff.data, expected.width, expected.height, {
          threshold: 0.12,
          includeAA: false,
        });
        const ratio = differentPixels / (expected.width * expected.height);

        await testInfo.attach(`${name}-prototype`, { body: baseline, contentType: 'image/png' });
        await testInfo.attach(`${name}-app`, { body: appPng, contentType: 'image/png' });
        await testInfo.attach(`${name}-diff-${(ratio * 100).toFixed(1)}pct`, {
          body: PNG.sync.write(diff), contentType: 'image/png',
        });
        console.log(`${name}: ${(ratio * 100).toFixed(1)}% pixels differ`);
        // VISUAL_OUT=<dir> keeps prototype / app / diff images for a side-by-side review.
        if (process.env.VISUAL_OUT) {
          await mkdir(process.env.VISUAL_OUT, { recursive: true });
          await writeFile(`${process.env.VISUAL_OUT}/${name}-1-prototype.png`, baseline);
          await writeFile(`${process.env.VISUAL_OUT}/${name}-2-app.png`, appPng);
          await writeFile(`${process.env.VISUAL_OUT}/${name}-3-diff.png`, PNG.sync.write(diff));
        }

        if (!UPDATE_BASELINES) {
          expect.soft(ratio, `${name} exceeds the ${MAX_DIFF_RATIO * 100}% visual diff limit`)
            .toBeLessThanOrEqual(MAX_DIFF_RATIO);
        }
      }
    } finally {
      await referencePage.close();
    }
  });
}
