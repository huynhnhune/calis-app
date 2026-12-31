// spec: community (Download a group photo, A failed download keeps the enlarged view usable) — change photo-download
import { afterEach, describe, expect, it, vi } from 'vitest';
import { downloadErrorText, photoFileName, savePhotoFile } from './savePhoto';

const NAME = 'calis-lvt-1a2b3c4d.jpg';
const blob = new Blob(['x'], { type: 'image/jpeg' });

function setup(opts: { coarse: boolean; share: () => Promise<void> }) {
  const share = vi.fn((_data: { files: File[] }) => opts.share());
  Object.defineProperty(navigator, 'share', { value: share, configurable: true });
  Object.defineProperty(navigator, 'canShare', { value: vi.fn(() => true), configurable: true });
  window.matchMedia = vi.fn(() => ({ matches: opts.coarse }) as MediaQueryList);
  URL.createObjectURL = vi.fn(() => 'blob:x');
  URL.revokeObjectURL = vi.fn();
  const clicks: Array<{ download: string; href: string }> = [];
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    clicks.push({ download: this.download, href: this.href });
  });
  return { share, clicks };
}

afterEach(() => {
  vi.restoreAllMocks();
  delete (navigator as unknown as Record<string, unknown>).share;
  delete (navigator as unknown as Record<string, unknown>).canShare;
  delete (window as unknown as Record<string, unknown>).matchMedia;
  delete (URL as unknown as Record<string, unknown>).createObjectURL;
  delete (URL as unknown as Record<string, unknown>).revokeObjectURL;
});

describe('savePhotoFile', () => {
  it('Download on an iPhone', async () => {
    const { share, clicks } = setup({ coarse: true, share: async () => undefined });
    await expect(savePhotoFile(blob, NAME)).resolves.toBe('shared');
    expect(share).toHaveBeenCalledTimes(1);
    const arg = share.mock.calls[0]?.[0];
    expect(arg?.files).toHaveLength(1);
    expect(arg?.files[0]?.name).toBe(NAME);
    expect(arg?.files[0]?.type).toBe('image/jpeg');
    expect(clicks).toHaveLength(0);
  });

  it('Closing the share options is not an error', async () => {
    const { clicks } = setup({ coarse: true, share: async () => { throw new DOMException('x', 'AbortError'); } });
    await expect(savePhotoFile(blob, NAME)).resolves.toBe('cancelled');
    expect(clicks).toHaveLength(0);
  });

  it('a computer downloads the file through a link', async () => {
    const { share, clicks } = setup({ coarse: false, share: async () => undefined });
    await expect(savePhotoFile(blob, NAME)).resolves.toBe('downloaded');
    expect(share).not.toHaveBeenCalled();
    expect(clicks).toHaveLength(1);
    expect(clicks[0]?.download).toBe(NAME);
  });

  it('a refused share falls back to the link', async () => {
    const { clicks } = setup({ coarse: true, share: async () => { throw new DOMException('x', 'NotAllowedError'); } });
    await expect(savePhotoFile(blob, NAME)).resolves.toBe('downloaded');
    expect(clicks).toHaveLength(1);
    expect(clicks[0]?.download).toBe(NAME);
  });
});

describe('photoFileName', () => {
  it('takes the first 8 letters or digits of the id, lower-cased', () => {
    expect(photoFileName({ id: 'p1' })).toBe('calis-lvt-p1.jpg');
    expect(photoFileName({ id: '1A2B3C4D-0000-4000-8000-000000000000' })).toBe(NAME);
    expect(photoFileName({ id: '---' })).toBe('calis-lvt-anh.jpg');
  });
});

describe('downloadErrorText', () => {
  it('says the photo was deleted only for a missing file', () => {
    expect(downloadErrorText(new Error('photo not found'))).toBe('Ảnh này đã bị xóa.');
    expect(downloadErrorText(new TypeError('Failed to fetch'))).toBe('Chưa tải được ảnh. Kiểm tra mạng rồi thử lại.');
  });
});
