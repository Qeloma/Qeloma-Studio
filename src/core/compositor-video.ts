import { Frame, cloneFrame, disposeFrame } from './frame';
import { EditNode } from './edit-graph';
import { capabilityRegistry } from './registry';
import { ComputeBackend } from './runtime/backend';

export async function compositeVideoFrame(
  baseFrame: Frame,
  tMs: number,
  nodes: EditNode[],
  backend: ComputeBackend = 'webgl',
  onProgress?: (p: number) => void
): Promise<Frame> {
  let currentFrame = await cloneFrame(baseFrame);

  // Filter nodes active at tMs
  const activeNodes = nodes.filter((node) => {
    if (!node.enabled) return false;
    if (!node.range) return true; // whole clip
    return tMs >= node.range.fromMs && tMs <= node.range.toMs;
  });

  if (activeNodes.length === 0) {
    if (onProgress) onProgress(1.0);
    return currentFrame;
  }

  for (let i = 0; i < activeNodes.length; i++) {
    const node = activeNodes[i];
    const cap = capabilityRegistry.get(node.capabilityId);
    if (cap) {
      const nextFrame = await cap.run(currentFrame, node.params, {
        backend,
        onProgress: (p) => {
          if (onProgress) onProgress((i + p) / activeNodes.length);
        },
      });
      disposeFrame(currentFrame);
      currentFrame = nextFrame;
    }
  }

  return currentFrame;
}
