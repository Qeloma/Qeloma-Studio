export interface Frame {
  width: number;
  height: number;
  bitmap: ImageBitmap;
  index: number; // 0 for a photo
  tMs: number;   // 0 for a photo
}

export function createFrameFromBitmap(bitmap: ImageBitmap, index = 0, tMs = 0): Frame {
  return {
    width: bitmap.width,
    height: bitmap.height,
    bitmap,
    index,
    tMs,
  };
}

export function isFrameValid(frame: Frame | null | undefined): boolean {
  if (!frame || !frame.bitmap) return false;
  const bm = frame.bitmap as unknown as { closed?: boolean };
  if (bm.closed) return false;
  if (frame.width <= 0 || frame.height <= 0) return false;
  return true;
}

export async function cloneFrame(frame: Frame): Promise<Frame> {
  if (!isFrameValid(frame)) {
    throw new Error('Cannot clone invalid or detached frame');
  }
  const canvas = new OffscreenCanvas(frame.width, frame.height);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Failed to get 2d context on offscreen canvas');
  try {
    ctx.drawImage(frame.bitmap, 0, 0);
  } catch (err) {
    console.warn('cloneFrame failed drawing bitmap:', err);
    throw err;
  }
  const newBitmap = await createImageBitmap(canvas);
  return {
    width: frame.width,
    height: frame.height,
    bitmap: newBitmap,
    index: frame.index,
    tMs: frame.tMs,
  };
}

export function disposeFrame(frame: Frame | null): void {
  if (frame && frame.bitmap && typeof frame.bitmap.close === 'function') {
    try {
      const bm = frame.bitmap as unknown as { closed?: boolean };
      if (!bm.closed) {
        frame.bitmap.close();
      }
    } catch {
      // Ignore if already closed
    }
  }
}

export function frameToCanvas(frame: Frame, targetCanvas: HTMLCanvasElement | OffscreenCanvas): void {
  if (!isFrameValid(frame)) return;
  targetCanvas.width = frame.width;
  targetCanvas.height = frame.height;
  const ctx = targetCanvas.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
  if (ctx) {
    ctx.clearRect(0, 0, frame.width, frame.height);
    try {
      const bm = frame.bitmap as unknown as { closed?: boolean };
      if (!bm.closed) {
        ctx.drawImage(frame.bitmap, 0, 0);
      }
    } catch (e) {
      console.warn('frameToCanvas skipped rendering detached frame bitmap:', e);
    }
  }
}

export async function canvasToFrame(canvas: HTMLCanvasElement | OffscreenCanvas, index = 0, tMs = 0): Promise<Frame> {
  const bitmap = await createImageBitmap(canvas);
  return createFrameFromBitmap(bitmap, index, tMs);
}
