// Photo preparation and bucket choice (knowledge/decisions/photo-storage.md). Browser-only: canvas.
import { fitWithin } from '@calis/domain';
import type { PhotoKind } from './api/types';

export const MAX_SIDE = 1600;
export const JPEG_QUALITY = 0.8;

export function bucketFor(kind: PhotoKind): 'group-media' | 'challenge-photos' {
  return kind === 'challenge_before' || kind === 'challenge_after' ? 'challenge-photos' : 'group-media';
}

/** Resizes so the longest side is at most 1600px and re-encodes as JPEG (also strips location metadata). */
export async function resizePhoto(file: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const { width, height } = fitWithin(bitmap.width, bitmap.height, MAX_SIDE);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas is not available');
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('could not encode the photo'))), 'image/jpeg', JPEG_QUALITY));
}
