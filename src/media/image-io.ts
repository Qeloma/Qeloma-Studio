import { Frame, createFrameFromBitmap, isFrameValid } from '../core/frame';
import { AssetRef } from '../core/edit-graph';

export async function decodeImage(file: File | Blob): Promise<{ frame: Frame; asset: AssetRef }> {
  const blobUrl = URL.createObjectURL(file);
  const img = new Image();
  img.src = blobUrl;
  await img.decode();

  const bitmap = await createImageBitmap(img);

  const asset: AssetRef = {
    name: file instanceof File ? file.name : 'uploaded_image',
    type: file.type || 'image/png',
    blobUrl,
    width: bitmap.width,
    height: bitmap.height,
    sizeBytes: file.size,
  };

  const frame = createFrameFromBitmap(bitmap, 0, 0);
  return { frame, asset };
}

export async function encodeImage(
  frame: Frame,
  format: 'PNG' | 'JPEG' | 'WebP' = 'PNG',
  quality = 90
): Promise<Blob> {
  if (!isFrameValid(frame)) {
    throw new Error('Frame bitmap is invalid or detached');
  }

  const canvas = new OffscreenCanvas(frame.width, frame.height);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('OffscreenCanvas context 2D unavailable');

  ctx.drawImage(frame.bitmap, 0, 0);

  let mimeType = 'image/png';
  if (format === 'JPEG') mimeType = 'image/jpeg';
  else if (format === 'WebP') mimeType = 'image/webp';

  const blob = await canvas.convertToBlob({
    type: mimeType,
    quality: quality / 100,
  });

  return blob;
}

export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
