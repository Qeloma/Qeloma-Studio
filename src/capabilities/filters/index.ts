import { Capability } from '../capability';
import { Frame } from '../../core/frame';
import { ParamsSchema, RunCtx } from '../../core/types';
import { FilterParams, processFilter } from '../../core/runtime/gpu';

export const filtersParamsSchema: ParamsSchema = {
  fields: [
    {
      key: 'preset',
      label: 'Filter Preset',
      type: 'enum',
      control: 'select',
      default: 'none',
      options: [
        { label: 'None (Original)', value: 'none' },
        { label: 'Vivid Pop', value: 'vivid' },
        { label: 'Cinematic Blue', value: 'cinematic' },
        { label: 'Vintage Warm', value: 'vintage' },
        { label: 'Monochrome B&W', value: 'bw' },
        { label: 'Golden Warm', value: 'warm' },
        { label: 'Cool Dusk', value: 'cool' },
        { label: 'Noir High-Contrast', value: 'noir' },
        { label: 'Soft Pastel', value: 'pastel' },
        { label: 'Analog Film', value: 'film' },
      ],
    },
    {
      key: 'intensity',
      label: 'Filter Intensity',
      type: 'range',
      control: 'slider',
      default: 80,
      min: 0,
      max: 100,
      step: 1,
      hint: 'Blend percentage with original frame',
    },
  ],
};

export const filtersCapability: Capability<FilterParams> = {
  id: 'filters',
  label: 'Color Filters & LUTs',
  kind: 'pixel',
  localRunnable: true,
  paramsSchema: filtersParamsSchema,
  defaultParams: {
    preset: 'none',
    intensity: 80,
  },

  async run(frame: Frame, params: FilterParams, ctx: RunCtx): Promise<Frame> {
    if (ctx.onProgress) ctx.onProgress(0.2);
    const result = await processFilter(frame, params);
    if (ctx.onProgress) ctx.onProgress(1.0);
    return result;
  },
};
