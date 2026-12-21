// spec: android-app (Maskable icon) — change play-store-twa
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';

describe('maskable icon', () => {
  it('Maskable icon background fills the square', () => {
    const png = PNG.sync.read(readFileSync(resolve(process.cwd(), 'public/icon-maskable-512.png')));
    expect(png.width).toBe(512);
    expect(png.height).toBe(512);

    const green: [number, number, number] = [0x1d, 0x6a, 0x4f];
    const at = (x: number, y: number): [number, number, number, number] => {
      const i = (y * png.width + x) * 4;
      return [png.data[i] ?? 0, png.data[i + 1] ?? 0, png.data[i + 2] ?? 0, png.data[i + 3] ?? 0];
    };
    const expectGreen = (x: number, y: number) => {
      const [r, g, b, a] = at(x, y);
      expect(a).toBe(255);
      expect(Math.abs(r - green[0])).toBeLessThanOrEqual(2);
      expect(Math.abs(g - green[1])).toBeLessThanOrEqual(2);
      expect(Math.abs(b - green[2])).toBeLessThanOrEqual(2);
    };

    const corners: [number, number][] = [
      [0, 0],
      [511, 0],
      [0, 511],
      [511, 511],
    ];
    for (const [x, y] of corners) {
      expectGreen(x, y);
    }

    for (let y = 0; y < png.height; y++) {
      for (let x = 0; x < png.width; x++) {
        if (Math.hypot(x - 255.5, y - 255.5) > 204.8) expectGreen(x, y);
      }
    }
  });
});
