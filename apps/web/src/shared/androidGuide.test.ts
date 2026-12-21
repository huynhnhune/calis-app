// spec: android-app (Maintainer guide for Google Play) — change play-store-twa
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const guidePath = resolve(process.cwd(), '../../docs/android-play.md');
const guide = existsSync(guidePath) ? readFileSync(guidePath, 'utf8') : '';

describe('Android guide for Google Play', () => {
  it('Guide lists the steps in order', () => {
    const headings = [2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => guide.indexOf(`\n## ${n}.`));
    headings.forEach((index) => expect(index).not.toBe(-1));
    for (let i = 1; i < headings.length; i++) {
      expect(headings[i]).toBeGreaterThan(headings[i - 1] ?? -1);
    }
  });

  it("Guide covers Play's App content", () => {
    const start = guide.indexOf('## 5. App content');
    expect(start).not.toBe(-1);
    const end = guide.indexOf('\n## ', start + 1);
    const section = guide.slice(start, end === -1 ? undefined : end);
    const phrases = [
      'Privacy policy',
      'https://<pages-host>/privacy',
      'Data safety',
      'name',
      'email',
      'profile photo',
      'body metrics',
      'Health and fitness',
      'uploaded photos',
      'push subscription',
      'Content rating',
      'Target audience',
      'Health apps declaration',
    ];
    for (const phrase of phrases) {
      expect(section).toContain(phrase);
    }
  });

  it('Guide explains the 12-tester rule is not about the group', () => {
    expect(guide).toContain(
      `Play's "12 testers for 14 days" rule applies only to production access for new personal accounts; it is out of scope here and is not about the group's 12 members. Internal testing allows up to 100 testers.`,
    );
  });
});
