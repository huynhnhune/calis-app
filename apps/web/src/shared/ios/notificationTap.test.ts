// spec: notifications (Tapping a notification on the iOS app) — change ios-app-testflight
import { describe, expect, it } from 'vitest';
import { messageFor } from '../../../../../supabase/functions/send-push/deliver';
import { tabHashFor } from './notificationTap';

describe('Tapping a notification on the iOS app', () => {
  it('Tapping a reminder on iOS opens Lịch', () => {
    expect(tabHashFor(messageFor({ kind: 'reminder', payload: {} }).url)).toBe('#today');
  });

  it('Tapping a poke on iOS opens Lịch', () => {
    expect(tabHashFor(messageFor({ kind: 'poke', payload: {} }).url)).toBe('#today');
  });

  it('Tapping a personal workout on iOS opens Lịch', () => {
    expect(tabHashFor(messageFor({ kind: 'assigned', payload: {} }).url)).toBe('#today');
  });

  it('Tapping a cancelled session on iOS opens Tập chung', () => {
    expect(tabHashFor(messageFor({ kind: 'session_cancelled', payload: { reason: 'Trời mưa' } }).url)).toBe('#schedule');
  });

  it('Tapping a comment on iOS opens Nhóm', () => {
    expect(tabHashFor(messageFor({ kind: 'comment', payload: {} }).url)).toBe('#group');
    expect(tabHashFor('/#nowhere')).toBe('#today');
  });
});
