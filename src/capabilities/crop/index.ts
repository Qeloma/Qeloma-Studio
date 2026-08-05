import { Capability } from '../capability';
import { Frame } from '../../core/frame';
import { ParamsSchema, RunCtx } from '../../core/types';
import { CropParams, processCrop } from '../../core/runtime/gpu';

export const cropParamsSchema: ParamsSchema = {
  fields: [
    {
      key: 'aspect',
      label: 'Aspect Ratio',
      type: 'enum',
      control: 'segmented',
      default: 'free',
      options: [
        { label: 'Free', value: 'free' },
        { label: '1:1', value: '1:1' },
        { label: '4:5', value: '4:5' },
        { label: '16:9', value: '16:9' },
        { label: '9:16', value: '9:16' },
      ],
    },
    {
      key: 'rotation',
      label: 'Rotate',
      type: 'int',
      control: 'stepper',
      default: 0,
      min: 0,
      max: 270,
      step: 90,
    },
    {
      key: 'straighten',
      label: 'Straighten Angle',
      type: 'range',
      control: 'slider',
      default: 0,
      min: -45,
      max: 45,
      step: 0.5,
      hint: 'Adjust horizon angle',
    },
    {
      key: 'flipH',
      label: 'Flip Horizontal',
      type: 'bool',
      control: 'toggle',
      default: false,
    },
    {
      key: 'flipV',
      label: 'Flip Vertical',
      type: 'bool',
      control: 'toggle',
      default: false,
    },
  ],
};

export type ExtendedCropParams = CropParams;

export const cropCapability: Capability<ExtendedCropParams> = {
  id: 'crop',
  label: 'Crop & Geometry',
  kind: 'geometry',
  localRunnable: true,
  paramsSchema: cropParamsSchema,
  defaultParams: {
    aspect: 'free',
    cropX: 0,
    cropY: 0,
    cropWidth: 1,
    cropHeight: 1,
    rotation: 0,
    flipH: false,
    flipV: false,
    straighten: 0,
  },

  async run(frame: Frame, params: ExtendedCropParams, ctx: RunCtx): Promise<Frame> {
    if (ctx.onProgress) ctx.onProgress(0.3);

    // Calculate crop box if aspect preset is selected
    const effectiveParams = { ...params };
    if (params.aspect !== 'free') {
      const [wRatio, hRatio] = params.aspect.split(':').map(Number);
      if (wRatio && hRatio) {
        const frameRatio = frame.width / frame.height;
        const targetRatio = wRatio / hRatio;

        if (frameRatio > targetRatio) {
          // Frame is wider than target
          const newWidth = targetRatio / frameRatio;
          effectiveParams.cropWidth = newWidth;
          effectiveParams.cropHeight = 1;
          effectiveParams.cropX = (1 - newWidth) / 2;
          effectiveParams.cropY = 0;
        } else {
          // Frame is taller than target
          const newHeight = frameRatio / targetRatio;
          effectiveParams.cropWidth = 1;
          effectiveParams.cropHeight = newHeight;
          effectiveParams.cropX = 0;
          effectiveParams.cropY = (1 - newHeight) / 2;
        }
      }
    }

    const result = await processCrop(frame, effectiveParams);
    if (ctx.onProgress) ctx.onProgress(1.0);
    return result;
  },
};
