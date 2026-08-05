# Qeloma Studio — AI Studio Build Prompt (End-to-End)

> **How to use this file.** Paste the entire prompt below into Google AI Studio (or any capable code-gen agent) as a single build brief. It is written to produce a working, zero-cost, in-browser photo & video editing web app — Phase 1 (photo cleanup core) fully functional, with the video surface stubbed on the same engine so Phase 2 slots in without a rewrite. Everything runs client-side; **no API key is ever requested from the user.**

---

## 0. Role & Objective

You are a senior frontend architect. Build **Qeloma Studio**, a browser-based creative suite for **photo and video** editing whose core is **free by default and runs entirely in the user's browser** (WASM / WebGPU / Canvas). No login is required to start; no API key is ever pasted by the user. Deliver a clean, production-quality React + TypeScript codebase.

Ship **Phase 1 fully working** (photo: background removal, enhance, convert, crop, filters), and lay the exact seams so **Phase 2 (video)** and an **optional cloud "broker" tier** attach later without refactoring.

**Non-negotiables**
1. Zero-cost floor: every core capability has an in-browser implementation. Nothing in the default path calls a paid server.
2. Key-free for the user: never render an "enter your API key" field. The optional cloud tier (later) uses a server-held key via a broker; anonymous local use always works.
3. One capability engine over a `Frame` abstraction; photo and video are surfaces over it.
4. Non-destructive edit-graph; live preview; undo/redo.
5. Suite theming: 3 modes (Light/Dark/System), semantic CSS variables, no flash of wrong theme.

---

## 1. Tech Stack (use exactly this)

- **React 19 + Vite + TypeScript** (strict).
- **Zustand** (+ immer) for the document/edit-graph store.
- **Tailwind CSS** for layout; **semantic CSS custom properties** for theming (defined once, consumed everywhere).
- **Compute:** WebGPU with **WebGL2 fallback**; **Web Workers** (+ Comlink) for off-main-thread work.
- **ML (background removal):** **onnxruntime-web** running a segmentation model (U²-Net / MODNet-class), lazy-loaded, cached. WebGPU execution provider when available, WASM otherwise.
- **Image codecs:** Canvas / `createImageBitmap`; export via `OffscreenCanvas.convertToBlob` (PNG/JPEG/WebP).
- **Video (Phase 2 seams only in Phase 1):** WebCodecs when available, **ffmpeg.wasm** fallback, `mp4box.js` for demux. Provide interfaces + stubs now; do not implement full transcode in Phase 1.
- **Icons:** lucide-react (outline, 20px).
- **Hosting target:** Vercel Hobby (static SPA). **Persistence:** local-first (IndexedDB); Supabase optional and off by default.

Do **not** add heavyweight editor frameworks. Keep dependencies minimal.

---

## 2. Monorepo / Folder Structure

Create a single Vite app but organize source by architectural layer so packages can be extracted later:

```
src/
  core/
    frame.ts                 # Frame type + helpers (ImageBitmap-backed)
    edit-graph.ts            # Project, EditNode, graph ops (add/toggle/reorder/undo)
    registry.ts              # capability registry (register/get/list)
    runtime/
      backend.ts             # selectBackend(): 'webgpu' | 'webgl' | 'wasm'
      gpu.ts                 # WebGPU/WebGL pipeline helpers (filters/compositing)
      worker-host.ts         # Comlink worker bootstrap
    types.ts
  capabilities/
    capability.ts            # Capability<P> interface + base helpers
    bg-remove/               # local ONNX segmentation
    enhance/                 # shader-based adjustments + one-tap Auto
    convert/                 # export/format/quality/resize
    crop/                    # geometry
    filters/                 # LUT/adjustment presets
    index.ts                 # registers all capabilities
  media/
    image-io.ts              # decode/encode images (Phase 1)
    video-io.ts              # INTERFACES + stubs (Phase 2): decode frames, mux/encode
  ui/
    App.tsx
    shell/
      TopBar.tsx  ToolRail.tsx  Inspector.tsx  Timeline.tsx
    canvas/
      CanvasViewport.tsx     # zoom/pan/overlays/before-after/progress
    inspector/
      SchemaForm.tsx         # renders controls from a capability paramsSchema
      controls/ (Slider, NumberField, Segmented, Toggle, ColorField, DropTarget)
    common/ (Button, Toast, ProgressRing, Panel, EmptyState)
  store/
    useDocument.ts           # zustand: project, activeTool, selection, undo/redo
    useUI.ts                 # panels, theme, toasts
  theme/
    tokens.css               # the theming contract (see §4)
    theme.ts                 # setTheme/getTheme/initTheme (System/Light/Dark) + FOUC script
  broker/
    broker-client.ts         # INTERFACE + no-op stub; feature-flagged OFF
  main.tsx
index.html
```

---

## 3. The Capability Engine (build this first)

### 3.1 Frame

```ts
export interface Frame {
  width: number;
  height: number;
  bitmap: ImageBitmap;   // Phase 1: photo. Phase 2 adds VideoFrame handling.
  index: number;         // 0 for a photo
  tMs: number;           // 0 for a photo
}
```

### 3.2 Capability interface

```ts
export interface RunCtx {
  backend: 'webgpu' | 'webgl' | 'wasm';
  signal?: AbortSignal;
  onProgress?: (p: number) => void; // 0..1
}

export interface Capability<P = Record<string, unknown>> {
  id: string;                       // 'bg-remove' | 'enhance' | 'convert' | 'crop' | 'filters'
  label: string;
  kind: 'pixel' | 'geometry' | 'codec' | 'overlay';
  localRunnable: true;              // Phase-1 capabilities MUST be locally runnable
  paramsSchema: ParamsSchema;       // drives the Inspector UI (see §5)
  defaultParams: P;
  run(frame: Frame, params: P, ctx: RunCtx): Promise<Frame>;
  preview?(frame: Frame, params: P, ctx: RunCtx): Promise<Frame>; // fast/low-res
}
```

- A **registry** holds capabilities by id. The tool rail and inspector are generated from the registry — adding a capability must not require touching the shell.

### 3.3 Edit-graph (non-destructive)

```ts
export interface Project {
  id: string;
  kind: 'photo' | 'video';
  asset: { name: string; type: string; blobUrl: string };
  graph: EditNode[];      // ordered
  createdAt: string; updatedAt: string;
}
export interface EditNode {
  id: string;
  capabilityId: string;
  params: Record<string, unknown>;
  range?: { fromMs: number; toMs: number }; // video only
  enabled: boolean;
}
```

- The canvas renders the **composited result of `graph`** over the original asset, recomputed reactively.
- Toggling any node re-composites instantly (cache intermediate frames where cheap).
- **Undo/redo** = history of graph snapshots (structural sharing via immer).

---

## 4. Theming Contract (implement verbatim)

`theme/tokens.css` — semantic variables, dark default, light override. Components must consume these, never hardcode hex.

```css
:root {
  --qs-bg:#11161C; --qs-surround:#1A2028; --qs-panel:#1E2630;
  --qs-panel-2:#252E3A; --qs-line:#313C49;
  --qs-ink:#E7ECF2; --qs-muted:#9AA6B2; --qs-faint:#6B7683;
  --qs-accent:#C0532E; --qs-accent-weak:#3A2620; --qs-focus:#C0532E;
  --qs-ok:#2E7D5B; --qs-warn:#B08900; --qs-danger:#B23B3B;
  --qs-radius:10px; --qs-radius-sm:7px;
  --qs-ease:cubic-bezier(.2,.7,.2,1); --qs-dur:160ms;
}
[data-theme="light"]{
  --qs-bg:#F2F0ED; --qs-surround:#E7E3DE; --qs-panel:#FFFFFF;
  --qs-panel-2:#FBFAF8; --qs-line:#D8D4CF; --qs-ink:#20262E;
  --qs-muted:#5A636D; --qs-faint:#8A939D; --qs-accent-weak:#F6E7E0;
}
```

- Modes: **System / Light / Dark**. System follows `prefers-color-scheme`.
- **FOUC prevention:** inline a tiny script in `index.html` `<head>` that sets `data-theme` from `localStorage('qs-theme')` or system **before first paint**. The canvas surround must be correct on frame 1.
- Default mode: **Dark**.

---

## 5. Schema-Driven Inspector

Each capability's `paramsSchema` describes its controls; `SchemaForm` renders them. Support these field types:

| type | control |
|------|---------|
| `range` (min/max/step) | Slider + mono NumberField (synced) |
| `int` (discrete) | Stepper / NumberField |
| `enum` (≤4) | Segmented control |
| `enum` (>4) | Select |
| `bool` | Toggle |
| `color` | Swatch + picker |
| `string` | Text field / textarea |
| `asset` | Drop target |

Rules:
- Primary params first (2–4), then a collapsible **Advanced** group.
- Live preview on change (debounce heavy ops; use `preview()` while dragging, `run()` on release).
- Panel header: capability label + **reset-to-default** + **enable/disable node** toggle.
- **Empty state:** if no media or no params apply, show a one-line hint + next action — never a blank panel.

---

## 6. The Editor Shell (layout)

Five fixed regions, fluid canvas:

```
A. TOP BAR: logo · project name (editable) · Photo|Video pill · undo/redo · theme toggle · Save · [Export]
B. TOOL RAIL (left, 56px): Select · Crop · Background · Enhance · Filters · (Trim—video, disabled in Phase 1)
C. CANVAS VIEWPORT (center, fills space)
D. INSPECTOR (right, 300px, collapsible): SchemaForm for active tool
E. TIMELINE (bottom): hidden in photo mode; present in video mode (Phase 2)
```

- **Export** is the only terracotta (`--qs-accent`) button. Active tool icon = accent.
- Everything is keyboard reachable; visible accent focus ring.

### Canvas viewport requirements
- Zoom to cursor (scroll), pan (space-drag), fit (⌘/Ctrl+0), 100% (⌘/Ctrl+1); zoom % in a mono pill.
- **Checkerboard** behind transparency (needed for background removal); optional colour matte preview.
- **Before/after:** draggable split handle + hold **`** (backtick) to peek original.
- Toggleable overlays: rule-of-thirds grid, pixel-dimensions readout (mono). None baked into export.
- Heavy ops: non-blocking **progress ring** on canvas with **cancel**; UI stays responsive (Worker).

---

## 7. Phase-1 Capabilities (implement fully, all local)

### 7.1 `bg-remove` (background removal)
- On tool select, run local ONNX segmentation (onnxruntime-web) on the current frame.
- **First use** lazy-downloads the model once (show a warn chip: "Preparing background tool… one time"), then cache in browser (Cache Storage / IndexedDB).
- Params: `feather` (range), `background` (enum: transparent | color | image), `bgColor` (color, when color), `bgImage` (asset, when image), `spillSuppress` (bool, advanced).
- Output has alpha; canvas shows it on checkerboard. Show a mono **matte-quality %** readout.
- Provide a `refine` brush stub (add/erase) wired to params but simple in v1.
- **No broker call.** (Leave a disabled "Hi-fi matte" affordance that does nothing yet.)

### 7.2 `enhance`
- **Auto** button: balanced auto-levels + white-balance + mild denoise + sharpen (shader/WebGL).
- Manual params (all `range`): exposure, contrast, saturation, temperature, sharpness, denoise.
- All live via GPU; instant before/after.

### 7.3 `convert` (export)
- Params: `format` (enum PNG|JPEG|WebP), `quality` (range, when lossy), `maxDimension` (int, optional), `keepTransparency` (bool).
- Live **output-size estimate** (mono). Export = composite graph → `OffscreenCanvas.convertToBlob` → download.

### 7.4 `crop`
- Aspect presets (free, 1:1, 4:5, 16:9, 9:16, custom), rotate 90°, flip H/V, straighten (range).
- Grid overlay while dragging; geometry only, GPU/canvas.

### 7.5 `filters`
- Horizontal strip of **live thumbnails** (LUT/adjustment presets), plus an `intensity` range.
- Applies as an edit-node like everything else.

---

## 8. States & Feedback (implement all)

- **Empty/first load:** centered drop zone — "Drop a photo or video, or click to browse" + supported formats + "Works offline — nothing is uploaded."
- **Model downloading:** one-time warn chip with size; cached afterwards.
- **Processing:** canvas progress ring + cancel; UI interactive (Worker).
- **Unsupported file / decode fail:** danger toast with the specific reason + suggested next step. No silent failures.
- **Export success:** success toast + file downloads; offer "Edit again."
- **Autosave:** persist the edit-graph (tiny JSON) to IndexedDB every few seconds; show "Saved" in the top bar.

---

## 9. Video Seams (Phase 2 — stub now, don't implement transcode)

- `media/video-io.ts`: export **interfaces** — `decodeFrames(range): AsyncIterable<Frame>`, `encode(frames, opts): Promise<Blob>` — plus a stub that throws "Phase 2".
- `Timeline.tsx`: render the region and a disabled state in Phase 1 ("Video timeline — coming in Phase 2"); wire the Photo|Video pill so switching to Video shows it.
- Capabilities already accept `Frame`, so **no capability changes** are needed for video later — prove this by keeping every `run()` frame-based and range-agnostic.

---

## 10. Broker Seam (optional cloud tier — stub now, OFF)

- `broker/broker-client.ts`: interface `boost(capabilityId, frame, params): Promise<Frame>` + a **no-op stub** behind a feature flag `BROKER_ENABLED = false`.
- UI shows "boost" affordances as **disabled** with a tooltip ("Cloud boost — coming soon"). **Never** render a key input.
- Architectural rule to enforce in code review: any capability with `localRunnable: true` must run to completion without the broker.

---

## 11. Accessibility & Responsive

- WCAG AA contrast in both themes (verify terracotta on dark).
- Full keyboard operability; visible accent focus ring; `aria-live` announcements for slider value changes ("Exposure 0.4").
- `prefers-reduced-motion`: disable non-essential motion; non-spinning progress fallback.
- Hit targets ≥ 36px; enlarged invisible hit areas on small handles.
- Breakpoints: full shell ≥1280; inspector overlay 1024–1280; tool rail → bottom bar + inspector → bottom sheet on tablet; mobile supports photo editing via single-tool bottom sheets.
- Status never by colour alone (icon + text).

---

## 12. Motion Budget

- Transitions use `--qs-dur` (160ms) / `--qs-ease`; nothing exceeds 240ms.
- Tool switch cross-fades inspector params (120ms); active icon fills with accent.
- Apply/bake: brief accent pulse on the affected edit-node row.

---

## 13. Deliverables & Acceptance

Deliver a runnable repo with:
1. `npm install && npm run dev` starts the editor; `npm run build` produces a static bundle (Vercel-ready).
2. Drag-drop or browse a photo → it appears on the canvas.
3. **Background removal** works fully locally (after one-time model download); result shows on checkerboard with a matte-quality readout; export as transparent PNG works.
4. **Enhance** (Auto + manual sliders), **Crop**, **Filters**, **Convert/Export** all work and are non-destructive (toggle any edit node on/off and the canvas updates instantly).
5. **Undo/redo** works across all edits.
6. Theme toggle (System/Light/Dark) with **no flash** of the wrong theme on load.
7. No "API key" field anywhere. No network call is required for any Phase-1 capability after the model is cached.
8. Timeline + broker are visibly **stubbed** (disabled), not missing — proving the seams.

**Code quality:** TypeScript strict, no `any` in public interfaces, capabilities isolated from UI, components read theming variables (no hardcoded colours). Include a short `README.md` documenting the architecture, how to add a new capability (register + schema, get a panel for free), and the Phase-2/broker seams.

---

## 14. Build Order (follow this sequence)

1. Theme tokens + FOUC bootstrap + shell layout (empty regions).
2. `core`: Frame, edit-graph, registry, backend selection, worker host.
3. Canvas viewport (load image, zoom/pan, checkerboard, before/after).
4. Inspector `SchemaForm` + controls.
5. Capabilities in order: **convert → crop → filters → enhance → bg-remove** (convert first so you can export from the start; bg-remove last as the heaviest).
6. States (empty, processing, errors, autosave, toasts).
7. Undo/redo + project persistence (IndexedDB).
8. Stubs: video-io interfaces + Timeline disabled; broker-client no-op + disabled boost affordances.
9. Accessibility pass + responsive pass + motion polish.
10. README.

Build Phase 1 to completion. Keep every capability frame-based so video attaches later with zero capability rewrites.
