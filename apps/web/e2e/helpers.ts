import { expect, type Page } from '@playwright/test';

/** Opens trial mode signed in as `name` and waits until the sample database is ready. */
export async function openAs(page: Page, name = 'Leo', hash = 'today') {
  await page.goto(`/?as=${encodeURIComponent(name)}#${hash}`);
  await expect(page.getByRole('navigation', { name: 'Điều hướng' })).toBeVisible({ timeout: 30_000 });
}

export const tab = (page: Page, name: string) => page.getByRole('navigation', { name: 'Điều hướng' }).getByRole('link', { name, exact: false });

/** A JPEG of the given size, drawn in the page so no image file is needed in the repository. */
export async function jpeg(page: Page, width: number, height: number): Promise<Buffer> {
  const b64 = await page.evaluate(async ([w, h]) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#c84'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#248'; ctx.fillRect(0, 0, w / 2, h / 2);
    const blob: Blob = await new Promise((r) => c.toBlob((b) => r(b!), 'image/jpeg', 0.9));
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let s = ''; for (const x of bytes) s += String.fromCharCode(x);
    return btoa(s);
  }, [width, height] as const);
  return Buffer.from(b64, 'base64');
}
