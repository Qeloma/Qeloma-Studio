export type FieldControl =
  | 'slider'
  | 'stepper'
  | 'segmented'
  | 'select'
  | 'toggle'
  | 'color'
  | 'text'
  | 'asset';

export interface SchemaField {
  key: string;
  label: string;
  type: 'range' | 'int' | 'enum' | 'bool' | 'color' | 'string' | 'asset';
  control: FieldControl;
  default: unknown;
  min?: number;
  max?: number;
  step?: number;
  options?: { label: string; value: string }[];
  advanced?: boolean;
  hint?: string;
}

export interface ParamsSchema {
  fields: SchemaField[];
}

export interface RunCtx {
  backend: 'webgpu' | 'webgl' | 'wasm';
  signal?: AbortSignal;
  onProgress?: (progress: number) => void; // 0 to 1
}

export interface MatteQuality {
  confidence: number; // 0 to 100
  edgesDetained: number;
}
