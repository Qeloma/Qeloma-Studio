import { Capability } from '../capability';
import { Frame } from '../../core/frame';
import { ParamsSchema, RunCtx } from '../../core/types';
import { EnhanceParams, processEnhance } from '../../core/runtime/gpu';

export const enhanceParamsSchema: ParamsSchema = {
  fields: [
    {
      key: 'auto',
      label: 'Auto Enhancement',
      type: 'bool',
      control: 'toggle',
      default: false,
      hint: 'One-tap balanced levels, white-balance & sharpness',
    },
    {
      key: 'exposure',
      label: 'Exposure',
      type: 'range',
      control: 'slider',
      default: 0,
      min: -1.0,
      max: 1.0,
      step: 0.05,
    },
    {
      key: 'contrast',
      label: 'Contrast',
      type: 'range',
      control: 'slider',
      default: 0,
      min: -1.0,
      max: 1.0,
      step: 0.05,
    },
    {
      key: 'saturation',
      label: 'Saturation',
      type: 'range',
      control: 'slider',
      default: 0,
      min: -1.0,
      max: 1.0,
      step: 0.05,
    },
    {
      key: 'temperature',
      label: 'Temperature (WB)',
      type: 'range',
      control: 'slider',
      default: 0,
      min: -1.0,
      max: 1.0,
      step: 0.05,
      hint: 'Cool (blue) to Warm (amber)',
    },
    {
      key: 'sharpness',
      label: 'Sharpness',
      type: 'range',
      control: 'slider',
      default: 0,
      min: 0,
      max: 1.0,
      step: 0.05,
      advanced: true,
    },
    {
      key: 'denoise',
      label: 'Denoise',
      type: 'range',
      control: 'slider',
      default: 0,
      min: 0,
      max: 1.0,
      step: 0.05,
      advanced: true,
    },
  ],
};

export const enhanceCapability: Capability<EnhanceParams> = {
  id: 'enhance',
  label: 'Enhance & Adjust',
  kind: 'pixel',
  localRunnable: true,
  paramsSchema: enhanceParamsSchema,
  defaultParams: {
    auto: false,
    exposure: 0,
    contrast: 0,
    saturation: 0,
    temperature: 0,
    sharpness: 0,
    denoise: 0,
  },

  async run(frame: Frame, params: EnhanceParams, ctx: RunCtx): Promise<Frame> {
    if (ctx.onProgress) ctx.onProgress(0.2);
    const result = await processEnhance(frame, params);
    if (ctx.onProgress) ctx.onProgress(1.0);
    return result;
  },
};
