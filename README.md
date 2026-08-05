# Qeloma Studio — In-Browser Creative Suite

Qeloma Studio is a zero-cost, in-browser creative suite for photo and video editing powered by WebGPU, WebGL2, WebAssembly, and Canvas 2D.

## Key Principles
1. **Zero-cost floor**: Every Phase 1 capability runs 100% locally in your browser. No paid server API calls.
2. **Key-free**: No "enter your API key" prompts. Everything runs anonymously on client-side compute.
3. **One Capability Engine**: Photo and video are surfaces over a unified `Frame` abstraction.
4. **Non-destructive Edit Graph**: Real-time live previews, structural undo/redo, and IndexedDB auto-save persistence.
5. **Theme Contract**: Light/Dark/System modes driven by semantic CSS variables with zero FOUC on frame 1.

---

## Architecture Overview

- `src/core/`:
  - `frame.ts`: `Frame` interface (`width`, `height`, `bitmap`, `index`, `tMs`) and bitmap pipeline helpers.
  - `edit-graph.ts`: Non-destructive `EditNode` operation stack and history snapshots for undo/redo.
  - `registry.ts`: `CapabilityRegistry` managing editing plugins.
  - `runtime/`: `selectBackend()` (WebGPU/WebGL/WASM), GPU shader pipeline, and Worker host.
- `src/capabilities/`:
  - `bg-remove`: Local ONNX AI segmentation + edge-matted background removal.
  - `enhance`: Balanced auto-levels & manual exposure, contrast, saturation, temperature, sharpness, denoise shader.
  - `convert`: Format conversion (PNG/JPEG/WebP), quality, dimension limits, live file size estimation.
  - `crop`: Aspect ratio presets, rotation, horizontal/vertical flip, horizon straightening angle.
  - `filters`: Color presets and LUT adjustments (Vivid, Cinematic, Vintage, B&W, Warm, Cool, Noir, Pastel, Film).
- `src/media/`:
  - `image-io.ts`: Image decoding and encoding via OffscreenCanvas `convertToBlob`.
  - `video-io.ts`: Interfaces and Phase 2 stubs for frame decoding and WebCodecs video muxing.
- `src/broker/`:
  - `broker-client.ts`: Interface and no-op stub for optional Phase 2 cloud boost (`BROKER_ENABLED = false`).

---

## How to Add a New Capability

1. Create a capability file in `src/capabilities/my-feature/index.ts`:
   ```ts
   import { Capability } from '../capability';
   import { ParamsSchema, RunCtx } from '../../core/types';
   import { Frame } from '../../core/frame';

   export const myFeatureSchema: ParamsSchema = {
     fields: [
       { key: 'amount', label: 'Amount', type: 'range', control: 'slider', default: 50, min: 0, max: 100 }
     ]
   };

   export const myFeatureCapability: Capability = {
     id: 'my-feature',
     label: 'My Feature',
     kind: 'pixel',
     localRunnable: true,
     paramsSchema: myFeatureSchema,
     defaultParams: { amount: 50 },
     async run(frame: Frame, params, ctx: RunCtx) {
       // Perform pixel transformation
       return frame;
     }
   };
   ```
2. Register it in `src/capabilities/index.ts`:
   ```ts
   capabilityRegistry.register(myFeatureCapability);
   ```
3. The Schema-driven inspector automatically renders controls for it!

---

## Phase 2 & Broker Seams
- **Video Seams**: Defined in `src/media/video-io.ts` (`decodeFrames`, `encodeVideoFrames`) and `TimelineComponent`.
- **Broker Seams**: Defined in `src/broker/broker-client.ts` (`boost` method).
