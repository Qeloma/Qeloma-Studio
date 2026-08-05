import { Capability } from '../capability';
import { Frame, createFrameFromBitmap, isFrameValid } from '../../core/frame';
import { ParamsSchema, RunCtx } from '../../core/types';

export interface ConvertParams {
  format: 'PNG' | 'JPEG' | 'WebP';
  quality: number; // 1 to 100
  maxDimension: number; // 0 for original
  keepTransparency: boolean;
}

export const convertParamsSchema: ParamsSchema = {
  fields: [
    {
      key: 'format',
      label: 'File Format',
      type: 'enum',
      control: 'segmented',
      default: 'PNG',
      options: [
        { label: 'PNG', value: 'PNG' },
        { label: 'JPEG', value: 'JPEG' },
        { label: 'WebP', value: 'WebP' },
      ],
    },
    {
      key: 'quality',
      label: 'Image Quality',
      type: 'range',
      control: 'slider',
      default: 90,
      min: 10,
      max: 100,
      step: 1,
      hint: 'Lossy quality compression level',
    },
    {
      key: 'maxDimension',
      label: 'Max Dimension (px)',
      type: 'int',
      control: 'stepper',
      default: 0,
      min: 0,
      max: 8192,
      step: 100,
      hint: '0 retains original image dimensions',
    },
    {
      key: 'keepTransparency',
      label: 'Keep Transparency',
      type: 'bool',
      control: 'toggle',
      default: true,
      hint: 'Applies to PNG and WebP formats',
    },
  ],
};

export const convertCapability: Capability<ConvertParams> = {
  id: 'convert',
  label: 'Convert & Export',
  kind: 'codec',
  localRunnable: true,
  paramsSchema: convertParamsSchema,
  defaultParams: {
    format: 'PNG',
    quality: 90,
    maxDimension: 0,
    keepTransparency: true,
  },

  async run(frame: Frame, params: ConvertParams, ctx: RunCtx): Promise<Frame> {
    if (ctx.onProgress) ctx.onProgress(0.2);

    let targetW = frame.width;
    let targetH = frame.height;

    if (params.maxDimension > 0) {
      const maxDim = Math.max(targetW, targetH);
      if (maxDim > params.maxDimension) {
        const scale = params.maxDimension / maxDim;
        targetW = Math.round(targetW * scale);
        targetH = Math.round(targetH * scale);
      }
    }

    const canvas = new OffscreenCanvas(targetW, targetH);
    const canvasCtx = canvas.getContext('2d');
    if (!canvasCtx) throw new Error('OffscreenCanvas 2D context failed');

    // Fill white background if transparency is disabled or format is JPEG
    if (!params.keepTransparency || params.format === 'JPEG') {
      canvasCtx.fillStyle = '#FFFFFF';
      canvasCtx.fillRect(0, 0, targetW, targetH);
    }

    if (!isFrameValid(frame)) {
      throw new Error('Frame bitmap is invalid or detached');
    }

    canvasCtx.drawImage(frame.bitmap, 0, 0, targetW, targetH);

    if (ctx.onProgress) ctx.onProgress(0.8);

    const bitmap = await createImageBitmap(canvas);
    if (ctx.onProgress) ctx.onProgress(1.0);

    return createFrameFromBitmap(bitmap, frame.index, frame.tMs);
  },
};

export function estimateOutputSize(width: number, height: number, format: 'PNG' | 'JPEG' | 'WebP', quality: number): string {
  const pixels = width * height;
  let bytesPerPixel = 3.0; // PNG default
  if (format === 'JPEG') {
    bytesPerPixel = 0.2 + (quality / 100) * 0.8;
  } else if (format === 'WebP') {
    bytesPerPixel = 0.15 + (quality / 100) * 0.55;
  }

  const estBytes = pixels * bytesPerPixel;
  if (estBytes > 1024 * 1024) {
    return `~${(estBytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `~${Math.round(estBytes / 1024)} KB`;
}
