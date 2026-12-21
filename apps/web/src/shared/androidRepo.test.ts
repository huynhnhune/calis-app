// spec: android-app (Signing key stays out of the repository, Android app opens the web app full screen, Notifications inside the Android app) — change play-store-twa
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = resolve(process.cwd(), '../..');
const manifestPath = resolve(root, 'apps/android/twa-manifest.json');

describe('android repository files', () => {
  it('Key files are ignored by git', () => {
    for (const path of ['android.keystore', 'upload.jks', 'key.properties', 'apps/android/upload.jks']) {
      expect(() => execFileSync('git', ['check-ignore', '-q', path], { cwd: root })).not.toThrow();
    }
  });

  it('No key file is tracked', () => {
    const tracked = execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' });
    const keyFiles = tracked.split('\n').filter((line) => line.endsWith('.keystore') || line.endsWith('.jks'));
    expect(keyFiles).toEqual([]);
  });

  it('Phone without usable Chrome', () => {
    expect(existsSync(manifestPath)).toBe(true);
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    expect(manifest.fallbackType).toBe('customtabs');
  });

  it('Member turns on notifications in the Android app', () => {
    expect(existsSync(manifestPath)).toBe(true);
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    expect(manifest.enableNotifications).toBe(true);
    expect(manifest.monochromeIconUrl.endsWith('/icon-monochrome-512.png')).toBe(true);
  });
});
