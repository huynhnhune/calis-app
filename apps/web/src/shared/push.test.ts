// spec: notifications / Opt-in subscriptions — the VAPID key the browser needs (change add-push-notifications)
import { describe, expect, it } from 'vitest';
import { urlBase64ToBytes } from './push';

describe('urlBase64ToBytes', () => {
  it('decodes URL-safe base64 without padding', () => {
    expect([...urlBase64ToBytes('AQID-_8')]).toEqual([1, 2, 3, 251, 255]);
  });
});
