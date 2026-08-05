import { Frame } from '../core/frame';
import { ParamsSchema, RunCtx } from '../core/types';

export interface Capability<P = Record<string, unknown>> {
  id: string;                       // 'bg-remove' | 'enhance' | 'convert' | 'crop' | 'filters'
  label: string;
  kind: 'pixel' | 'geometry' | 'codec' | 'overlay';
  localRunnable: true;              // Phase-1 capabilities MUST be locally runnable
  paramsSchema: ParamsSchema;
  defaultParams: P;
  run(frame: Frame, params: P, ctx: RunCtx): Promise<Frame>;
  preview?(frame: Frame, params: P, ctx: RunCtx): Promise<Frame>; // fast/low-res preview
}
