export type ComputeBackend = 'webgpu' | 'webgl' | 'wasm';

let cachedBackend: ComputeBackend | null = null;

export async function selectBackend(): Promise<ComputeBackend> {
  if (cachedBackend) return cachedBackend;

  const navGpu = (navigator as unknown as { gpu?: { requestAdapter: () => Promise<unknown> } }).gpu;
  if (navGpu) {
    try {
      const adapter = await navGpu.requestAdapter();
      if (adapter) {
        cachedBackend = 'webgpu';
        return 'webgpu';
      }
    } catch {
      // WebGPU requested failed, try WebGL2
    }
  }

  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (gl) {
      cachedBackend = 'webgl';
      return 'webgl';
    }
  }

  cachedBackend = 'wasm';
  return 'wasm';
}
