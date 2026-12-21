// spec: android-app (Asset links tie the site to the Android app, Testers invited only after asset links match) — change play-store-twa
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = resolve(process.cwd(), '../..');
const scriptPath = resolve(root, 'apps/web/scripts/check-assetlinks.mjs');
const placeholder = Array(32).fill('00').join(':');

describe('asset links check', () => {
  it('Placeholder fingerprint fails the asset links check', () => {
    let error: { status: number; stderr: Buffer | string } | undefined;
    try {
      execFileSync(process.execPath, [scriptPath], { cwd: root, stdio: 'pipe' });
    } catch (caught) {
      error = caught as { status: number; stderr: Buffer | string };
    }
    expect(error).toBeDefined();
    expect(error?.status).toBe(1);
    const stderr = String(error?.stderr ?? '');
    expect(stderr).toContain('is a placeholder');
    expect(stderr).toContain('assetlinks.json');
  });

  it('Project check ignores the placeholder', () => {
    const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')) as {
      scripts: Record<string, string>;
    };
    expect(pkg.scripts.check).not.toContain('assetlinks');
    const links = JSON.parse(
      readFileSync(resolve(root, 'apps/web/public/.well-known/assetlinks.json'), 'utf8'),
    ) as Array<{ target: { sha256_cert_fingerprints: string[] } }>;
    expect(links[0]?.target.sha256_cert_fingerprints[0]).toBe(placeholder);
  });

  it('Real fingerprint passes the asset links check', () => {
    const dir = mkdtempSync(join(tmpdir(), 'assetlinks-'));
    const file = join(dir, 'assetlinks.json');
    const real = Array(32).fill('AB').join(':');
    writeFileSync(
      file,
      JSON.stringify([
        {
          relation: ['delegate_permission/common.handle_all_urls'],
          target: {
            namespace: 'android_app',
            package_name: 'vn.calislvt.app',
            sha256_cert_fingerprints: [real],
          },
        },
      ]),
    );
    const out = execFileSync(process.execPath, [scriptPath, file], { cwd: root, encoding: 'utf8' });
    expect(out).toContain('ok (1 Play app-signing key)');
  });
});
