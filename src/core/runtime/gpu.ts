import { Frame, createFrameFromBitmap, isFrameValid } from '../frame';

export interface EnhanceParams {
  exposure: number;    // -1.0 to 1.0 (default 0)
  contrast: number;    // -1.0 to 1.0 (default 0)
  saturation: number;  // -1.0 to 1.0 (default 0)
  temperature: number; // -1.0 to 1.0 (default 0)
  sharpness: number;   // 0.0 to 1.0 (default 0)
  denoise: number;     // 0.0 to 1.0 (default 0)
  auto?: boolean;
}

export interface CropParams {
  aspect: string;       // 'free' | '1:1' | '4:5' | '16:9' | '9:16' | 'custom'
  cropX: number;        // 0..1
  cropY: number;        // 0..1
  cropWidth: number;    // 0..1
  cropHeight: number;   // 0..1
  rotation: number;     // 0, 90, 180, 270
  flipH: boolean;
  flipV: boolean;
  straighten: number;   // -45 to 45 degrees
}

export interface FilterParams {
  preset: 'none' | 'vivid' | 'cinematic' | 'vintage' | 'bw' | 'warm' | 'cool' | 'noir' | 'pastel' | 'film';
  intensity: number;    // 0..100
}

export async function processEnhance(frame: Frame, params: EnhanceParams): Promise<Frame> {
  if (!isFrameValid(frame)) {
    throw new Error('Frame bitmap is invalid or detached');
  }
  const width = frame.width;
  const height = frame.height;
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  try {
    ctx.drawImage(frame.bitmap, 0, 0);
  } catch {
    throw new Error('Failed to draw frame bitmap in processEnhance: detached image source');
  }
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;

  let exposure = params.exposure;
  let contrast = params.contrast;
  let saturation = params.saturation;
  let temperature = params.temperature;
  let sharpness = params.sharpness;
  const denoise = params.denoise;

  if (params.auto) {
    // Calculate histogram for auto levels
    let sumR = 0, sumG = 0, sumB = 0;
    const pixelCount = width * height;
    for (let i = 0; i < data.length; i += 16) { // Sample every 4th pixel for speed
      sumR += data[i];
      sumG += data[i + 1];
      sumB += data[i + 2];
    }
    const sampled = pixelCount / 4;
    const avgR = sumR / sampled;
    const avgG = sumG / sampled;
    const avgB = sumB / sampled;
    const avgLuma = (avgR + avgG + avgB) / 3;

    // Auto adjustments
    exposure += (128 - avgLuma) / 255 * 0.4;
    contrast += 0.15;
    saturation += 0.1;
    temperature += (avgR - avgB) / 255 * 0.2;
    sharpness += 0.2;
  }

  // Multiply exposure factor: 2^(exposure * 1.5)
  const expFactor = Math.pow(2, exposure * 1.2);
  // Contrast factor: (1 + contrast * 1.5)
  const cFactor = Math.max(0, 1 + contrast * 1.2);
  // Saturation factor
  const sFactor = Math.max(0, 1 + saturation * 1.2);
  // Temp shift in R and B
  const tempR = temperature * 25;
  const tempB = -temperature * 25;

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    // Exposure
    r = r * expFactor;
    g = g * expFactor;
    b = b * expFactor;

    // Temperature
    r += tempR;
    b += tempB;

    // Contrast around mid-gray (128)
    r = (r - 128) * cFactor + 128;
    g = (g - 128) * cFactor + 128;
    b = (b - 128) * cFactor + 128;

    // Saturation
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    r = luma + (r - luma) * sFactor;
    g = luma + (g - luma) * sFactor;
    b = luma + (b - luma) * sFactor;

    data[i] = Math.min(255, Math.max(0, r));
    data[i + 1] = Math.min(255, Math.max(0, g));
    data[i + 2] = Math.min(255, Math.max(0, b));
  }

  // Denoise (subtle box blur) if denoise > 0
  if (denoise > 0.05) {
    applySimpleDenoise(data, width, height, denoise);
  }

  // Sharpen matrix filter if sharpness > 0
  if (sharpness > 0.05) {
    applyUnsharpMask(data, width, height, sharpness);
  }

  ctx.putImageData(imgData, 0, 0);
  const bitmap = await createImageBitmap(canvas);
  return createFrameFromBitmap(bitmap, frame.index, frame.tMs);
}

function applySimpleDenoise(data: Uint8ClampedArray, width: number, height: number, amount: number) {
  const blend = Math.min(0.6, amount * 0.5);
  const copy = new Uint8ClampedArray(data);

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = (y * width + x) * 4;
      
      let sumR = 0, sumG = 0, sumB = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nIdx = ((y + dy) * width + (x + dx)) * 4;
          sumR += copy[nIdx];
          sumG += copy[nIdx + 1];
          sumB += copy[nIdx + 2];
        }
      }

      data[idx] = Math.round(data[idx] * (1 - blend) + (sumR / 9) * blend);
      data[idx + 1] = Math.round(data[idx + 1] * (1 - blend) + (sumG / 9) * blend);
      data[idx + 2] = Math.round(data[idx + 2] * (1 - blend) + (sumB / 9) * blend);
    }
  }
}

function applyUnsharpMask(data: Uint8ClampedArray, width: number, height: number, amount: number) {
  const k = amount * 1.5;
  const copy = new Uint8ClampedArray(data);

  for (let y = 1; y < height - 1; y += 2) { // Fast stride for responsiveness
    for (let x = 1; x < width - 1; x += 2) {
      const idx = (y * width + x) * 4;

      const r = copy[idx];
      const g = copy[idx + 1];
      const b = copy[idx + 2];

      const upIdx = ((y - 1) * width + x) * 4;
      const dnIdx = ((y + 1) * width + x) * 4;
      const lfIdx = (y * width + (x - 1)) * 4;
      const rtIdx = (y * width + (x + 1)) * 4;

      const blurR = (copy[upIdx] + copy[dnIdx] + copy[lfIdx] + copy[rtIdx]) / 4;
      const blurG = (copy[upIdx + 1] + copy[dnIdx + 1] + copy[lfIdx + 1] + copy[rtIdx + 1]) / 4;
      const blurB = (copy[upIdx + 2] + copy[dnIdx + 2] + copy[lfIdx + 2] + copy[rtIdx + 2]) / 4;

      data[idx] = Math.min(255, Math.max(0, r + (r - blurR) * k));
      data[idx + 1] = Math.min(255, Math.max(0, g + (g - blurG) * k));
      data[idx + 2] = Math.min(255, Math.max(0, b + (b - blurB) * k));
    }
  }
}

export async function processFilter(frame: Frame, params: FilterParams): Promise<Frame> {
  if (params.preset === 'none' || params.intensity <= 0) return frame;
  if (!isFrameValid(frame)) {
    throw new Error('Frame bitmap is invalid or detached');
  }

  const width = frame.width;
  const height = frame.height;
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  try {
    ctx.drawImage(frame.bitmap, 0, 0);
  } catch {
    throw new Error('Failed to draw frame bitmap in processFilter: detached image source');
  }
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;
  const factor = params.intensity / 100;

  for (let i = 0; i < data.length; i += 4) {
    const origR = data[i];
    const origG = data[i + 1];
    const origB = data[i + 2];

    let targetR = origR;
    let targetG = origG;
    let targetB = origB;

    switch (params.preset) {
      case 'vivid':
        targetR = Math.min(255, origR * 1.2);
        targetG = Math.min(255, origG * 1.15);
        targetB = Math.min(255, origB * 1.25);
        break;
      case 'cinematic':
        targetR = origR * 0.9 + 10;
        targetG = origG * 1.05;
        targetB = origB * 1.2 + 20;
        break;
      case 'vintage':
        targetR = origR * 1.1 + 25;
        targetG = origG * 0.95 + 15;
        targetB = origB * 0.75;
        break;
      case 'bw': {
        const gray = 0.299 * origR + 0.587 * origG + 0.114 * origB;
        targetR = gray;
        targetG = gray;
        targetB = gray;
        break;
      }
      case 'warm':
        targetR = origR * 1.15 + 15;
        targetG = origG * 1.05;
        targetB = origB * 0.85;
        break;
      case 'cool':
        targetR = origR * 0.85;
        targetG = origG * 1.02;
        targetB = origB * 1.2 + 20;
        break;
      case 'noir': {
        const luma = 0.299 * origR + 0.587 * origG + 0.114 * origB;
        const contrast = (luma - 128) * 1.6 + 128;
        const clamped = Math.min(255, Math.max(0, contrast));
        targetR = clamped;
        targetG = clamped;
        targetB = clamped;
        break;
      }
      case 'pastel':
        targetR = origR * 0.8 + 50;
        targetG = origG * 0.8 + 45;
        targetB = origB * 0.8 + 55;
        break;
      case 'film':
        targetR = origR * 1.05 + 10;
        targetG = origG * 0.98 + 5;
        targetB = origB * 0.9 + 15;
        break;
    }

    data[i] = Math.round(origR * (1 - factor) + targetR * factor);
    data[i + 1] = Math.round(origG * (1 - factor) + targetG * factor);
    data[i + 2] = Math.round(origB * (1 - factor) + targetB * factor);
  }

  ctx.putImageData(imgData, 0, 0);
  const bitmap = await createImageBitmap(canvas);
  return createFrameFromBitmap(bitmap, frame.index, frame.tMs);
}

export async function processCrop(frame: Frame, params: CropParams): Promise<Frame> {
  if (!isFrameValid(frame)) {
    throw new Error('Frame bitmap is invalid or detached');
  }
  const origW = frame.width;
  const origH = frame.height;

  // Calculate crop rectangle in source dimensions
  const cropX = Math.round(params.cropX * origW);
  const cropY = Math.round(params.cropY * origH);
  const cropW = Math.max(1, Math.round(params.cropWidth * origW));
  const cropH = Math.max(1, Math.round(params.cropHeight * origH));

  // Determine post-rotation target size
  const isRotated90 = params.rotation === 90 || params.rotation === 270;
  const targetW = isRotated90 ? cropH : cropW;
  const targetH = isRotated90 ? cropW : cropH;

  const canvas = new OffscreenCanvas(targetW, targetH);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  ctx.save();
  ctx.translate(targetW / 2, targetH / 2);

  // Apply rotation
  const rad = ((params.rotation + params.straighten) * Math.PI) / 180;
  ctx.rotate(rad);

  // Apply flip
  ctx.scale(params.flipH ? -1 : 1, params.flipV ? -1 : 1);

  // Draw cropped sub-region
  ctx.drawImage(
    frame.bitmap,
    cropX,
    cropY,
    cropW,
    cropH,
    -cropW / 2,
    -cropH / 2,
    cropW,
    cropH
  );

  ctx.restore();

  const bitmap = await createImageBitmap(canvas);
  return createFrameFromBitmap(bitmap, frame.index, frame.tMs);
}
