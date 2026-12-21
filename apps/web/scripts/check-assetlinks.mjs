import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const file = process.argv[2] ?? 'apps/web/public/.well-known/assetlinks.json';
const path = resolve(root, file);
const placeholder = Array(32).fill('00').join(':');
const fingerprintPattern = /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/;

function fail(message) {
  console.error(`assetlinks: ${file}: ${message}`);
  process.exit(1);
}

let data;
try {
  data = JSON.parse(readFileSync(path, 'utf8'));
} catch {
  fail('cannot read or parse JSON');
}

if (!Array.isArray(data) || data.length !== 1) fail('expected exactly one statement');
const statement = data[0];

const relation = statement.relation;
if (
  !Array.isArray(relation) ||
  relation.length !== 1 ||
  relation[0] !== 'delegate_permission/common.handle_all_urls'
) {
  fail('relation must be delegate_permission/common.handle_all_urls');
}

const target = statement.target ?? {};
if (target.namespace !== 'android_app') fail('namespace must be android_app');
if (target.package_name !== 'vn.calislvt.app') fail('package_name must be vn.calislvt.app');

const fingerprints = target.sha256_cert_fingerprints;
if (!Array.isArray(fingerprints) || fingerprints.length < 1 || fingerprints.length > 2) {
  fail('expected 1 or 2 fingerprints');
}
if (!fingerprints.every((value) => typeof value === 'string')) fail('expected 1 or 2 fingerprints');

fingerprints.forEach((value, index) => {
  if (!fingerprintPattern.test(value)) {
    fail(`fingerprint ${index + 1} is not a SHA-256 (32 upper-case hex pairs joined by colons)`);
  }
});

fingerprints.forEach((value, index) => {
  if (value === placeholder) {
    fail(
      `fingerprint ${index + 1} is a placeholder; fill in the Play app-signing SHA-256 before inviting testers`,
    );
  }
});

const summary =
  fingerprints.length === 1
    ? '1 Play app-signing key'
    : '1 Play app-signing key, 1 upload key';
console.log(`assetlinks: ${file}: ok (${summary})`);
