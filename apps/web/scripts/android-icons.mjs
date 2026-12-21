import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const here = dirname(fileURLToPath(import.meta.url));
const publicDir = resolve(here, '../public');
const svg = await readFile(resolve(publicDir, 'icon.svg'), 'utf8');
const monochromeSvg = svg.replace(/<rect[^>]*\/>/, '').replaceAll('#EDF0EB', '#FFFFFF');

function page(size, background, box, mark) {
  return `<!doctype html><html><head><style>
    html,body{margin:0;padding:0;width:${size}px;height:${size}px;background:${background};overflow:hidden}
    .mark{position:absolute;left:${box.x}px;top:${box.y}px;width:${box.size}px;height:${box.size}px}
    .mark svg{width:100%;height:100%;display:block}
  </style></head><body><div class="mark">${mark}</div></body></html>`;
}

const targets = [
  { file: 'icon-192.png', size: 192, background: 'transparent', box: { x: 0, y: 0, size: 192 }, mark: svg, omitBackground: true },
  { file: 'icon-512.png', size: 512, background: 'transparent', box: { x: 0, y: 0, size: 512 }, mark: svg, omitBackground: true },
  { file: 'icon-maskable-512.png', size: 512, background: '#1D6A4F', box: { x: 51, y: 51, size: 410 }, mark: svg, omitBackground: false },
  { file: 'icon-monochrome-512.png', size: 512, background: 'transparent', box: { x: 0, y: 0, size: 512 }, mark: monochromeSvg, omitBackground: true },
];

const browser = await chromium.launch();
try {
  const context = await browser.newContext({ deviceScaleFactor: 1 });
  const tab = await context.newPage();
  for (const target of targets) {
    await tab.setViewportSize({ width: target.size, height: target.size });
    await tab.setContent(page(target.size, target.background, target.box, target.mark));
    await tab.screenshot({
      path: resolve(publicDir, target.file),
      type: 'png',
      omitBackground: target.omitBackground,
      clip: { x: 0, y: 0, width: target.size, height: target.size },
    });
  }
} finally {
  await browser.close();
}
