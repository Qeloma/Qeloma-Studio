# Qeloma Studio — Development Guide

## Project Overview

**Qeloma Studio** is an in-browser creative suite for photo and video editing. Core features run 100% client-side using WebGPU, WebGL2, Canvas 2D, and WASM (via onnxruntime-web). Zero cost, key-free for users.

**Architecture:** Angular 21 + TypeScript 5.9 strict + Tailwind CSS + IndexedDB persistence  
**Status:** Phase 1 (image editing) 100% complete; Phase 2 (video + cloud broker) 75% complete  
**Deployment:** Vercel (recommended) with GitHub integration  

---

## Tech Stack

| Layer | Technology | Notes |
|-------|-----------|-------|
| **Framework** | Angular 21 SSR | Server-side rendering included |
| **Language** | TypeScript 5.9 strict | No `any` in public APIs |
| **UI** | Tailwind CSS 4.1 | Semantic CSS variables for theming |
| **Build** | @angular/build | Vite-compatible via esbuild |
| **Testing** | Vitest 4.0 | Component & unit tests |
| **Linting** | ESLint 9.39 | TypeScript-ESLint 8.47 |
| **ML** | onnxruntime-web 1.27 | Local ONNX model execution (bg-remove) |
| **Storage** | IndexedDB + localStorage | Client-side persistence; no database |
| **Auth** | Firebase Authentication | Optional; Google Drive integration requires it |
| **Drag-drop** | Native HTML5 | No third-party DnD library |

---

## Architecture

### Directory Structure

```
src/
├── core/                    # Business logic (framework-independent)
│   ├── frame.ts            # Frame abstraction (width/height/bitmap + helpers)
│   ├── edit-graph.ts       # EditNode, Project, GraphHistory (non-destructive ops)
│   ├── registry.ts         # CapabilityRegistry (plugin system)
│   ├── types.ts            # ParamsSchema, RunCtx, shared types
│   ├── timeline.ts         # Video timeline data structures
│   ├── compositor-video.ts # Per-frame edit composition
│   └── runtime/
│       ├── backend.ts      # selectBackend(): 'webgpu' | 'webgl' | 'wasm'
│       ├── gpu.ts          # Pixel processing (enhance, crop, filters)
│       └── worker-host.ts  # Web Worker bootstrap (Comlink)
│
├── capabilities/           # Editing operations (all local in Phase 1)
│   ├── capability.ts       # Capability<P> interface
│   ├── bg-remove/          # Background removal (ONNX segmentation)
│   ├── enhance/            # Auto + manual adjustments (GPU shaders)
│   ├── crop/               # Aspect presets, rotate, flip, straighten
│   ├── filters/            # 10 LUT + intensity presets
│   ├── convert/            # Export (PNG/JPEG/WebP)
│   └── index.ts            # Registry auto-registration
│
├── media/                  # Codec & transport layers
│   ├── image-io.ts         # decode/encode images + Frame creation
│   ├── video-io.ts         # PHASE 2: Video decode/encode + filmstrip
│   └── audio-io.ts         # Audio waveform extraction
│
├── broker/                 # Optional cloud tier (Phase 2)
│   └── broker-client.ts    # STUB: boost(capabilityId, frame, params)
│
├── app/                    # Angular application
│   ├── services/
│   │   ├── document-store.ts      # Zustand-style state (Angular service)
│   │   ├── history-manager.ts     # Undo/redo + action tracking
│   │   ├── ui-store.ts            # Canvas zoom/pan, theme, UI mode
│   │   ├── google-drive.ts        # Drive API + OAuth (optional)
│   │   ├── batch-processor.ts     # Multi-file editing
│   │   └── theme.ts               # Theme persistence (light/dark/system)
│   │
│   ├── components/
│   │   ├── shell/                 # Top-level layout
│   │   │   ├── top-bar.ts        # Logo, project name, export button
│   │   │   ├── tool-rail.ts      # Tool selection + undo/redo
│   │   │   ├── inspector.ts      # Capability param controls
│   │   │   └── timeline.ts       # Video timeline (Phase 2)
│   │   ├── canvas/
│   │   │   ├── canvas-viewport.ts   # Zoom, pan, before/after, grid
│   │   │   └── performance-overlay.ts # FPS, backend indicator
│   │   ├── inspector/
│   │   │   ├── schema-form.ts    # Auto-generates controls from ParamsSchema
│   │   │   ├── layer-manager.ts  # Edit node list + toggles
│   │   │   └── controls/         # Slider, Toggle, ColorPicker, etc.
│   │   ├── common/
│   │   │   ├── toast-container.ts
│   │   │   ├── video-export-modal.ts  # Format/quality/range (Phase 2)
│   │   │   ├── drive-file-picker.ts   # Google Drive picker
│   │   │   ├── batch-processor-modal.ts
│   │   │   └── empty-state.ts    # Drop zone + guidance
│   │   ├── auth/
│   │   │   └── auth-modal.ts     # Firebase sign-in (optional)
│   │   └── admin/
│   │       └── admin-dashboard.ts # Dev tools (debug layer visibility)
│   │
│   ├── app.ts              # Root component
│   ├── app.routes.ts       # Angular routing (SPA + SSR routes)
│   └── app.config.ts       # DI providers
│
├── theme/
│   ├── theme.ts            # setTheme() / getTheme() + FOUC prevention
│   └── styles/             # Semantic CSS variables (--qs-bg, --qs-accent, etc.)
│
├── main.ts                 # Client bootstrap
├── main.server.ts          # SSR server
└── server.ts               # Express app (SSR handler)
```

### Data Flow

```
User Action (tool select, drag slider)
    ↓
UI Component updates param
    ↓
DocumentStore.editNodes signal updated
    ↓
Reactive: Compositor re-runs graph
    ↓
For each EditNode in graph (if enabled):
  → capability.run(frame, params, ctx)
    ↓
Canvas renders composited result
    ↓
auto-save to localStorage every 5s
```

---

## Key Concepts

### Frame Abstraction
```typescript
interface Frame {
  width: number;
  height: number;
  bitmap: ImageBitmap;  // GPU-backed pixel data
  index: number;        // 0 for photo; frame index for video
  tMs: number;          // 0 for photo; timestamp for video
}
```

**Why:** Decouples capability logic from source (photo/video/test blob). Phase 2 video reuses same capability pipeline with different Frame source.

### Capability Plugin System
```typescript
interface Capability<P = Record<string, unknown>> {
  id: string;
  label: string;
  kind: 'pixel' | 'geometry' | 'codec' | 'overlay';
  localRunnable: true;  // Phase 1: ALL capabilities MUST be local
  paramsSchema: ParamsSchema;  // Drives Inspector UI
  defaultParams: P;
  run(frame, params, ctx): Promise<Frame>;
  preview?(frame, params, ctx): Promise<Frame>;  // Optional fast path
}
```

**To add a new capability:**
1. Create `src/capabilities/my-feature/index.ts`
2. Export a `myFeatureCapability: Capability<MyParams>`
3. Register in `src/capabilities/index.ts` → auto-renders in UI

### Edit Graph (Non-Destructive)
```typescript
interface EditNode {
  id: string;
  capabilityId: string;
  params: Record<string, unknown>;
  range?: { fromMs: number; toMs: number };  // Video trim range
  enabled: boolean;  // Toggle node on/off
}
```

**Undo/Redo:** GraphHistory maintains a stack of EditNode[] snapshots. Toggling a node or adjusting params creates a new history entry.

### Schema-Driven UI
```typescript
interface ParamsSchema {
  fields: [
    { key: 'exposure', label: 'Exposure', type: 'range', min: -2, max: 2, step: 0.1 },
    { key: 'bgColor', label: 'Background', type: 'color' },
    { key: 'format', label: 'Format', type: 'enum', options: ['PNG', 'JPEG'] }
  ]
}
```

**SchemaForm** reads this and renders controls automatically. No need to write UI for every parameter.

---

## How to Add a Feature

### Example: Add a "Blur" Capability

1. **Create file** `src/capabilities/blur/index.ts`:
```typescript
import { Capability } from '../capability';
import { Frame } from '../../core/frame';
import { RunCtx } from '../../core/types';

export const blurCapability: Capability<{ radius: number }> = {
  id: 'blur',
  label: 'Blur',
  kind: 'pixel',
  localRunnable: true,
  paramsSchema: {
    fields: [
      { key: 'radius', label: 'Radius', type: 'range', min: 0, max: 50, step: 1, default: 5 }
    ]
  },
  defaultParams: { radius: 5 },
  async run(frame, params, ctx) {
    // Implement blur using GPU shader or Canvas API
    return frame;  // Return modified frame
  }
};
```

2. **Register in** `src/capabilities/index.ts`:
```typescript
import { blurCapability } from './blur';
// ...
export function registerAllCapabilities(): void {
  capabilityRegistry.register(blurCapability);  // Add this line
  // ... other registrations
}
```

3. **Use in app:** Tool rail auto-detects new capability; inspector auto-renders Radius slider.

---

## Development Workflow

### Local Setup
```bash
git clone <repo>
cd "Qeloma Studio"
npm install --legacy-peer-deps
cp .env.example .env
npm run dev  # http://localhost:3000
```

### Making Changes

1. **Edit code** in VS Code / IDE
2. **HMR reload** automatic (or manual refresh)
3. **Test locally** before commit

### Before Commit

```bash
npm run lint      # Fix ESLint issues
npm run build     # Verify production build succeeds
npm run test      # Run tests
git add .
git commit -m "Descriptive message"
git push origin main
```

### TypeScript Strict Mode

All code must pass `noImplicitAny`, `noImplicitOverride`, `strictNullChecks`, etc. No `any` in public APIs.

```typescript
// ✗ BAD
function processCapability(cap: any) { ... }

// ✓ GOOD
function processCapability(cap: Capability) { ... }
```

---

## Theming

### CSS Variables (Semantic Contract)

File: `src/styles.css` (or theme tokens file)

```css
:root {
  --qs-bg: #11161C;              /* Primary background */
  --qs-accent: #C0532E;          /* Terracotta for export button */
  --qs-radius: 10px;             /* Border radius */
  --qs-ease: cubic-bezier(...);  /* Easing function */
  /* ...more variables */
}

[data-theme="light"] {
  --qs-bg: #F2F0ED;
  /* Override for light mode */
}
```

**Rule:** Components consume these, never hardcode `#fff` or `rgb()`.

```typescript
// ✗ BAD
template: `<div style="background: #fff">...</div>`

// ✓ GOOD
template: `<div style="background: var(--qs-bg)">...</div>`
```

### Theme Modes

1. **System** (default): Follow `prefers-color-scheme`
2. **Light:** Always light
3. **Dark:** Always dark

Set via `themeService.setTheme('dark')` → persists to localStorage → sets `data-theme` attribute.

---

## Performance Considerations

### GPU vs Canvas vs WASM

In `src/core/runtime/backend.ts`:

```typescript
selectBackend(): 'webgpu' | 'webgl' | 'wasm'
```

- **WebGPU:** Preferred (if available). Fast pixel processing.
- **WebGL2:** Fallback for older browsers. ~70% WebGPU speed.
- **WASM:** Ultimate fallback. ~10x slower but universal.

Capabilities accept `ctx.backend` and adapt.

### Preventing Bitmap Leaks

ImageBitmap consumes GPU memory. Always call `frame.bitmap.close()` or use `disposeFrame(frame)` when done:

```typescript
// ✗ BAD
const oldFrame = this.workingFrame();
this.workingFrame.set(newFrame);  // oldFrame bitmap leaks!

// ✓ GOOD
const oldFrame = this.workingFrame();
this.workingFrame.set(newFrame);
if (oldFrame) disposeFrame(oldFrame);
```

### Caching

- ONNX model (bg-remove): Cached after first download
- Filmstrip thumbnails: Generated once, stored in memory
- Edit graph: Persisted to localStorage (tiny JSON)

---

## Testing

### Unit Tests (Vitest)

```bash
npm run test
```

Place tests next to source: `capability.spec.ts`, `frame.spec.ts`, etc.

```typescript
import { describe, it, expect } from 'vitest';
import { createFrameFromBitmap } from './frame';

describe('Frame', () => {
  it('should create a frame from bitmap', async () => {
    const bitmap = await createImageBitmap(canvas);
    const frame = createFrameFromBitmap(bitmap);
    expect(frame.width).toBe(100);
  });
});
```

---

## Debugging

### Browser DevTools

1. **Canvas viewport:** Inspect element, check canvas size and styling
2. **Performance:** DevTools → Performance tab → record → check GPU usage
3. **Network:** Confirm no external API calls (except model download, GCS upload if Phase 2 cloud enabled)
4. **Console:** Should be clean (no errors in Phase 1)

### Admin Dashboard

Accessible at (if implemented): `http://localhost:3000/admin`
- Toggle layer visibility
- Inspect capability registry
- View performance metrics

---

## Known Limitations (Phase 1)

1. **Video playback:** Not yet rendered (timeline + data structures ready; decode ✓, render ✗)
2. **Cloud boost:** Broker stubbed; local-only (feature flag `BROKER_ENABLED = false`)
3. **Model download:** First bg-remove use downloads ~40MB ONNX model (cached after)
4. **Browser compatibility:** WebGPU only on Chrome/Edge 113+; fallback to WebGL2
5. **File size:** No streaming for files >500MB (loads into memory)

---

## Phase 2 Seams (Ready for Implementation)

### Cloud Broker

File: `src/broker/broker-client.ts`

When ready to implement:
1. Enable `BROKER_ENABLED = true` (feature flag)
2. Replace StubBrokerClient with real HTTP client
3. Wire to Phase 2 backend API
4. Capabilities call `broker.boost(capabilityId, frame, params)` if high-quality needed

### Video Playback

File: `src/app/components/canvas/canvas-viewport.ts`

Currently renders Frame.bitmap. For video:
1. Add `Timeline` UI state (play/pause/scrub)
2. Decode frames via `decodeFrames(range)` from `video-io.ts`
3. Render current Frame to canvas on playhead update
4. Apply edit graph per-frame (compositor already frame-agnostic)

---

## Common Tasks

### Build Production Bundle
```bash
npm run build
# Output: dist/app/ (SSR + browser bundle)
```

### Deploy to Vercel
```bash
git push origin main
# Vercel auto-builds and deploys
```

### Debug SSR Rendering
```bash
npm run build
npm run serve:ssr:app
# Open http://localhost:4200
# Check Network tab for initial HTML
```

### Add a Keyboard Shortcut

Edit component that needs it (e.g., `canvas-viewport.ts`):
```typescript
@HostListener('window:keydown', ['$event'])
onKeyDown(e: KeyboardEvent) {
  if (e.ctrlKey && e.key === 'e') {
    this.export();  // Ctrl+E
  }
}
```

---

## Useful Resources

- [Angular Docs](https://angular.dev)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Canvas API](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API)
- [WebGPU Spec](https://www.w3.org/TR/webgpu/)
- [onnxruntime-web Docs](https://github.com/microsoft/onnxruntime/tree/main/js)

---

## Questions?

Ask in code comments or raise an issue. Keep this doc up-to-date as the project evolves.
