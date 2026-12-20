import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const here = dirname(fileURLToPath(import.meta.url));
const source = resolve(here, '../../web/public/icon.svg');
const assets = resolve(here, '../ios/App/App/Assets.xcassets');
const svg = await readFile(source, 'utf8');

const ICON_OUT = resolve(assets, 'AppIcon.appiconset/AppIcon-512@2x.png');
const SPLASH_OUT = ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png'].map((name) =>
  resolve(assets, 'Splash.imageset', name),
);

function page(size, background, mark) {
  return `<!doctype html><html><head><style>
    html,body{margin:0;padding:0;width:${size}px;height:${size}px;background:${background};overflow:hidden}
    .mark{position:absolute;left:${(size - mark) / 2}px;top:${(size - mark) / 2}px;width:${mark}px;height:${mark}px}
    .mark svg{width:100%;height:100%;display:block}
  </style></head><body><div class="mark">${svg}</div></body></html>`;
}

const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width: 2732, height: 2732 }, deviceScaleFactor: 1 });
  const tab = await context.newPage();

  await tab.setViewportSize({ width: 1024, height: 1024 });
  await tab.setContent(page(1024, '#1D6A4F', 1024));
  await tab.screenshot({ path: ICON_OUT, type: 'png', omitBackground: false, clip: { x: 0, y: 0, width: 1024, height: 1024 } });

  await tab.setViewportSize({ width: 2732, height: 2732 });
  await tab.setContent(page(2732, '#EDF0EB', 512));
  for (const out of SPLASH_OUT) {
    await tab.screenshot({ path: out, type: 'png', omitBackground: false, clip: { x: 0, y: 0, width: 2732, height: 2732 } });
  }
} finally {
  await browser.close();
}
