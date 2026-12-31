export type SaveResult = 'shared' | 'downloaded' | 'cancelled';

/** The file name for a saved photo: calis-lvt-<first 8 id characters>.jpg. */
export function photoFileName(photo: { id: string }): string {
  const short = photo.id.slice(0, 8).replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
  return `calis-lvt-${short || 'anh'}.jpg`;
}

/** The message shown when a photo could not be fetched. */
export function downloadErrorText(e: unknown): string {
  return e instanceof Error && e.message === 'photo not found'
    ? 'Ảnh này đã bị xóa.'
    : 'Chưa tải được ảnh. Kiểm tra mạng rồi thử lại.';
}

/** Opens the share sheet on a phone, otherwise downloads the file. */
export async function savePhotoFile(blob: Blob, fileName: string): Promise<SaveResult> {
  const file = new File([blob], fileName, { type: 'image/jpeg' });
  const canShareFiles =
    typeof navigator.canShare === 'function' &&
    typeof navigator.share === 'function' &&
    navigator.canShare({ files: [file] });
  const coarsePointer = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  if (canShareFiles && coarsePointer) {
    try {
      await navigator.share({ files: [file] });
      return 'shared';
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled';
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return 'downloaded';
}
