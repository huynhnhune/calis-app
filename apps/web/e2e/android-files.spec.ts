// spec: android-app (Install manifest with PNG icons, Maskable icon, Asset links tie the site to the Android app, Privacy page reachable without signing in) — change play-store-twa
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { type APIRequestContext, expect, test } from '@playwright/test';
import { PNG } from 'pngjs';

const BASE = 'http://localhost:5181';

type ManifestIcon = { src: string; sizes: string; type: string; purpose?: string };
type Manifest = {
  name: string;
  short_name: string;
  start_url: string;
  display: string;
  theme_color: string;
  background_color: string;
  lang: string;
  icons: ManifestIcon[];
};
type AssetLink = {
  relation: string[];
  target: { namespace: string; package_name: string; sha256_cert_fingerprints: string[] };
};

async function readManifest(request: APIRequestContext): Promise<Manifest> {
  const response = await request.get(`${BASE}/manifest.webmanifest`);
  return (await response.json()) as Manifest;
}

test('Manifest lists PNG icons 192 and 512', async ({ request }) => {
  const manifest = await readManifest(request);
  expect(manifest.name).toBe('Calis Lê Văn Tám');
  expect(manifest.short_name).toBe('Calis LVT');
  expect(manifest.start_url).toBe('/');
  expect(manifest.display).toBe('standalone');
  expect(manifest.theme_color).toBe('#1D6A4F');
  expect(manifest.background_color).toBe('#EDF0EB');
  expect(manifest.lang).toBe('vi');
  expect(manifest.icons).toContainEqual({ src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' });
  expect(manifest.icons).toContainEqual({ src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' });
});

test('SVG icon is no longer maskable', async ({ request }) => {
  const manifest = await readManifest(request);
  const svg = manifest.icons.find((icon) => icon.src === '/icon.svg');
  expect(svg?.purpose).toBe('any');
  for (const icon of manifest.icons) {
    const purposes = (icon.purpose ?? '').split(' ');
    expect(purposes.includes('any') && purposes.includes('maskable')).toBe(false);
  }
});

test('Every manifest icon is served at its stated size', async ({ request }) => {
  const manifest = await readManifest(request);
  for (const icon of manifest.icons) {
    const response = await request.get(new URL(icon.src, BASE).toString());
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toMatch(/^image\//);
    if (icon.type === 'image/png') {
      const [width, height] = icon.sizes.split('x').map(Number);
      const png = PNG.sync.read(await response.body());
      expect(png.width).toBe(width);
      expect(png.height).toBe(height);
    }
  }
});

test('Manifest lists a maskable icon', async ({ request }) => {
  const manifest = await readManifest(request);
  const maskable = manifest.icons.filter((icon) => icon.purpose === 'maskable');
  expect(maskable).toHaveLength(1);
  expect(maskable[0]?.type).toBe('image/png');
  expect(Number(maskable[0]?.sizes.split('x')[0])).toBeGreaterThanOrEqual(512);
});

test('Built site serves asset links as JSON', async ({ request }) => {
  expect(existsSync(resolve(process.cwd(), 'dist-e2e/.well-known/assetlinks.json'))).toBe(true);
  const response = await request.get(`${BASE}/.well-known/assetlinks.json`, { maxRedirects: 0 });
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toMatch(/^application\/json/);
  const text = await response.text();
  expect(text).not.toContain('<div id="root">');
  const links = JSON.parse(text) as AssetLink[];
  expect(links).toHaveLength(1);
  const [link] = links as [AssetLink];
  expect(link.relation).toEqual(['delegate_permission/common.handle_all_urls']);
  expect(link.target.namespace).toBe('android_app');
  expect(typeof link.target.package_name).toBe('string');
  expect(link.target.package_name.length).toBeGreaterThan(0);
  expect(link.target.sha256_cert_fingerprints.length).toBeGreaterThanOrEqual(1);
});

test('Privacy page opens without signing in', async ({ page }) => {
  for (const path of ['/privacy.html', '/privacy']) {
    const response = await page.goto(`${BASE}${path}`);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', { name: 'Chính sách quyền riêng tư' })).toBeVisible();
    await expect(page.getByText('helenvo789@gmail.com').first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Đăng nhập bằng Google' })).toHaveCount(0);
  }
});
