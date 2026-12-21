// spec: android-app (Asset links tie the site to the Android app, Android app opens the web app full screen) — change play-store-twa
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = resolve(process.cwd(), '../..');
const assetLinks = JSON.parse(
  readFileSync(resolve(root, 'apps/web/public/.well-known/assetlinks.json'), 'utf8'),
) as Array<{ target: { package_name: string; sha256_cert_fingerprints: string[] } }>;
const twa = JSON.parse(readFileSync(resolve(root, 'apps/android/twa-manifest.json'), 'utf8')) as {
  packageId: string;
  host: string;
  display: string;
  iconUrl: string;
  maskableIconUrl: string;
  monochromeIconUrl: string;
  webManifestUrl: string;
  fullScopeUrl: string;
};
const playGuide = readFileSync(resolve(root, 'docs/android-play.md'), 'utf8');

const fingerprintPattern = /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/;
const hostPattern = /^[a-z0-9-]+\.pages\.dev$/;

describe('android cross-file checks', () => {
  it('Fingerprints have the SHA-256 form', () => {
    const fingerprints = assetLinks.flatMap((statement) => statement.target.sha256_cert_fingerprints);
    expect(fingerprints.length).toBeGreaterThan(0);
    for (const fingerprint of fingerprints) {
      expect(fingerprint).toMatch(fingerprintPattern);
    }
    expect(playGuide).toContain(
      'The first fingerprint is the Play app-signing key; an optional second fingerprint is the upload key.',
    );
  });

  it('Tester opens the Android app without an address bar', () => {
    const host = twa.host;
    expect(host === '<pages-host>' || hostPattern.test(host)).toBe(true);
    expect(twa.packageId).toBe(assetLinks[0]?.target.package_name);
    expect(twa.display).toBe('standalone');
    const urls = [twa.iconUrl, twa.maskableIconUrl, twa.monochromeIconUrl, twa.webManifestUrl, twa.fullScopeUrl];
    for (const url of urls) {
      expect(url.startsWith(`https://${host}/`)).toBe(true);
    }
  });
});
