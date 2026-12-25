// spec: openspec/specs/app-shell — Mobile layout / Narrow phone (knowledge/decisions/ui-spec.md)
// spec: app-shell (Form text does not make the phone zoom), workout-library (Combo rows are readable on a phone) — change library-form-fixes
import { expect, test, type Page } from '@playwright/test';
import { openAs } from './helpers';

test.use({ viewport: { width: 360, height: 780 } });

type Step = (page: Page) => Promise<void>;
const press = (name: string): Step => async (page) => { await page.getByRole('button', { name, exact: true }).or(page.getByRole('tab', { name, exact: true })).first().click(); };
const SCREENS: Array<[string, string, string, Step[]]> = [
  ['Lịch', 'Leo', 'today', []],
  ['Lịch, bài hôm nay', 'Leo', 'today', [press('Tập ở công viên')]],
  ['Lịch, chi tiết', 'Leo', 'today', [press('Chi tiết')]],
  ['Tập chung', 'Leo', 'schedule', []],
  ['Nhóm, bảng tin', 'Leo', 'group', []],
  ['Nhóm, challenge', 'Leo', 'group', [press('Challenge')]],
  ['Nhóm, challenge cam kết', 'Đông', 'group', [press('Challenge'), (p) => p.getByRole('button', { name: /Thử thách 23 ngày/ }).click()]],
  ['Nhóm, challenge chăm chỉ', 'Đông', 'group', [press('Challenge'), (p) => p.getByRole('button', { name: /Chăm chỉ 30 ngày/ }).click()]],
  ['Nhóm, album', 'Leo', 'group', [press('Album')]],
  ['Tôi', 'Leo', 'me', [press('Ngày tập'), press('Thông báo')]],
  ['Giao bài, kế hoạch', 'Phi Le', 'assign', []],
  ['Giao bài, soạn bài', 'Phi Le', 'assign', [async (p) => { await p.getByRole('group', { name: 'Kế hoạch' }).getByRole('button', { name: /chưa giao bài/ }).first().click(); }, press('+ Giao thêm ngày khác'), async (p) => { const copy = p.getByLabel('Giáo án hoặc bài đã giao'); const lesson = await copy.locator('optgroup[label="Giáo án"] option').first().getAttribute('value'); await copy.selectOption(lesson!); }]],
  ['Giao bài, thư viện', 'Phi Le', 'assign', [press('Thư viện'), async (p) => { await p.getByRole('button', { name: 'Mở thư viện giáo án' }).click(); }, press('+ Soạn giáo án')]],
  ['Giao bài, tạo combo', 'Phi Le', 'assign', [press('Thư viện'), press('+ Tạo combo'), press('+ Thêm bài vào vòng')]],
  ['Giao bài, soạn bài từ giáo án', 'Phi Le', 'assign', [press('Thư viện'), async (p) => { await p.getByRole('button', { name: 'Mở thư viện giáo án' }).click(); }, async (p) => { await p.getByRole('button', { name: 'Giao bài này' }).first().click(); }]],
  ['Giao bài, thành viên', 'Phi Le', 'assign', [press('Thành viên'), async (p) => { await p.getByRole('button', { name: 'Xem hồ sơ Leo' }).click(); }]],
  ['Tập chung, trưởng nhóm', 'Phi Le', 'schedule', [press('+ Thêm buổi')]],
  ['Nhóm, tạo challenge', 'Phi Le', 'group', [press('Challenge'), press('+ Tạo challenge')]],
];

// spec: specs/workout-assignment/spec.md — Exercise rows say what their numbers mean; The editor is a screen of its own
for (const [title, who, hash, steps] of SCREENS) {
  test(`Narrow phone: ${title}`, async ({ page }) => {
    await openAs(page, who, hash);
    for (const step of steps) await step(page);
    await page.waitForTimeout(300);
    const report = await page.evaluate(() => {
      const visible = (el: Element) => {
        const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
        return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && !el.closest('.visually-hidden');
      };
      const describe = (el: Element) =>
        `${el.tagName.toLowerCase()} "${((el.textContent ?? '').trim() || el.getAttribute('aria-label') || '').slice(0, 30)}" ${Math.round(el.getBoundingClientRect().height)}px`;
      const controls = [...document.querySelectorAll('button, a, input:not([type=checkbox]):not([type=file]), select, textarea, label.picker')]
        .filter((el) => visible(el));
      const small = controls.filter((el) => el.getBoundingClientRect().height < (el.classList.contains('react') && !el.classList.contains('comment-toggle') ? 40 : 44)).map(describe);
      const tiny = [...document.querySelectorAll('body *')].filter((el) =>
        visible(el) && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()) && parseFloat(getComputedStyle(el).fontSize) < 11)
        .map((el) => `${describe(el)} ${getComputedStyle(el).fontSize}`);
      // Inputs on a phone: iOS Safari zooms into a field whose text is under 16px.
      const zooms = controls.filter((el) => el.matches('input, select, textarea') && !el.closest('.who') && parseFloat(getComputedStyle(el).fontSize) < 16)
        .map((el) => `${el.getAttribute('aria-label') ?? el.closest('label')?.querySelector('span')?.textContent} ${getComputedStyle(el).fontSize}`);
      return { zooms, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth, controls: controls.length, small, tiny };
    });
    expect(report.controls, 'controls measured').toBeGreaterThan(3);
    expect(report.overflow, 'sideways scrolling').toBeLessThanOrEqual(0);
    expect(report.small, 'controls under 44px').toEqual([]);
    expect(report.tiny, 'text under 11px').toEqual([]);
    expect(report.zooms, 'fields under 16px').toEqual([]);
  });
}

// spec: openspec/specs/app-shell — Mobile layout / Narrow phone (knowledge/decisions/ui-spec.md)
test('Narrow phone: Nhóm comment toggle is a 44px target', async ({ page }) => {
  await openAs(page, 'Leo', 'group');
  for (const [width, colorScheme] of [[320, 'dark'], [320, 'light'], [360, 'dark'], [360, 'light'], [390, 'dark'], [390, 'light']] as const) {
    await page.setViewportSize({ width, height: 700 });
    await page.emulateMedia({ colorScheme });
    await page.waitForTimeout(200);
    const report = await page.evaluate(() => {
      const visible = (el: Element) => {
        const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
        return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && !el.closest('.visually-hidden');
      };
      const toggles = [...document.querySelectorAll('button')]
        .filter((el) => visible(el) && (el.textContent ?? '').trim().startsWith('Bình luận'))
        .map((el) => el.getBoundingClientRect().height);
      const pills = [...document.querySelectorAll('button.react[aria-pressed]')]
        .filter((el) => visible(el))
        .map((el) => el.getBoundingClientRect().height);
      return { toggles, pills };
    });
    expect(report.toggles.length, `comment toggles found at ${width}px`).toBeGreaterThan(0);
    for (const h of report.toggles) expect(h, `comment toggle height at ${width}px (${colorScheme})`).toBeGreaterThanOrEqual(44);
    expect(report.pills.length, `emoji pills found at ${width}px`).toBeGreaterThan(0);
    for (const h of report.pills) expect(Math.round(h), `emoji pill height at ${width}px (${colorScheme})`).toBe(40);
  }
});

test('Combo row on a phone', async ({ page }) => {
  await openAs(page, 'Phi Le', 'assign');
  for (const step of [press('Thư viện'), press('+ Tạo combo'), press('+ Thêm bài vào vòng')]) await step(page);
  await page.getByLabel('Bài trong vòng 2').waitFor();
  for (const width of [320, 360, 390, 430]) {
    await page.setViewportSize({ width, height: 844 });
    for (const n of [1, 2]) {
      const pick = await page.getByLabel(`Bài trong vòng ${n}`).evaluate((el: HTMLSelectElement) => {
        const s = getComputedStyle(el); const r = el.getBoundingClientRect();
        const ctx = document.createElement('canvas').getContext('2d')!;
        ctx.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
        return { y: r.y, width: r.width, room: el.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight), text: ctx.measureText(el.selectedOptions[0]!.text).width };
      });
      const reps = (await page.getByLabel(`Số rep ${n}`).boundingBox())!;
      expect(pick.width, `row ${n} exercise wider than reps at ${width}px`).toBeGreaterThan(reps.width);
      expect(Math.abs(pick.y - reps.y), `row ${n} on one line at ${width}px`).toBeLessThanOrEqual(1);
      if (width >= 360) expect(pick.room, `row ${n} placeholder fits at ${width}px`).toBeGreaterThanOrEqual(pick.text);
    }
  }
});
