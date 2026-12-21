// spec: ios-app (Privacy page names the iOS app) — change ios-app-testflight
// spec: android-app (Privacy page names the Android app) — change play-store-twa
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const html = readFileSync(resolve(process.cwd(), 'public/privacy.html'), 'utf8');

describe('privacy page', () => {
  it('Privacy page mentions the iOS app and its notification token', () => {
    expect(html).toContain('TestFlight');
    expect(html).toContain('mã thông báo của iPhone (device token) chỉ được lưu khi bạn bật thông báo trong app');
    expect(html).toContain('đăng xuất trong app sẽ xóa mã này');
    expect(html).toContain('Thông báo đến iPhone được gửi qua dịch vụ Apple Push Notification của Apple.');
  });

  it('Privacy page names the Android app', () => {
    expect(html).toContain('Ứng dụng có bản web và bản iPhone, cài qua TestFlight của Apple. Bản Android được cài qua chương trình thử nghiệm nội bộ của Google Play, chỉ dành cho thành viên trong nhóm.');
    expect(html).toContain('TestFlight');
  });
});
