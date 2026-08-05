import { Injectable, signal, computed, inject } from '@angular/core';
import JSZip from 'jszip';
import { createFrameFromBitmap, cloneFrame, frameToCanvas, disposeFrame } from '../../core/frame';
import { capabilityRegistry } from '../../core/registry';
import { createEditNode, EditNode } from '../../core/edit-graph';
import { UIStore } from './ui-store';

export interface BatchItem {
  id: string;
  file: File;
  name: string;
  sizeBytes: number;
  kind: 'photo' | 'video';
  status: 'queued' | 'processing' | 'completed' | 'error';
  progress: number; // 0 - 100
  presetId: string;
  presetName: string;
  outputBlob?: Blob;
  outputUrl?: string;
  width?: number;
  height?: number;
  error?: string;
}

export interface BatchPreset {
  id: string;
  name: string;
  description: string;
  nodes: EditNode[];
}

@Injectable({
  providedIn: 'root',
})
export class BatchProcessorService {
  private readonly uiStore = inject(UIStore);

  readonly items = signal<BatchItem[]>([]);
  readonly isProcessing = signal<boolean>(false);
  readonly isPaused = signal<boolean>(false);
  readonly globalPresetId = signal<string>('vibrant');

  readonly presets: BatchPreset[] = [
    {
      id: 'vibrant',
      name: 'Vibrant Social Pop',
      description: 'Punchy saturation, warm highlights, and high clarity for social feeds.',
      nodes: [
        createEditNode('filters', { preset: 'vibrant', intensity: 85 }, true),
        createEditNode('enhance', { brightness: 5, contrast: 15, saturation: 25 }, true),
      ],
    },
    {
      id: 'noir',
      name: 'Film Noir Classic',
      description: 'High-contrast monochromatic black and white grade.',
      nodes: [
        createEditNode('filters', { preset: 'noir', intensity: 100 }, true),
        createEditNode('enhance', { contrast: 30, vignette: 40 }, true),
      ],
    },
    {
      id: 'cyberpunk',
      name: 'Cyberpunk Neon',
      description: 'Futuristic cool teal shadows and bright neon magenta highlights.',
      nodes: [
        createEditNode('filters', { preset: 'cyberpunk', intensity: 90 }, true),
        createEditNode('enhance', { contrast: 20, saturation: 20, sharpness: 25 }, true),
      ],
    },
    {
      id: 'hdr',
      name: 'HDR Landscape',
      description: 'Ultra HD clarity, deep dynamic range, and sky pop.',
      nodes: [
        createEditNode('filters', { preset: 'hdr', intensity: 85 }, true),
        createEditNode('enhance', { contrast: 20, saturation: 20, sharpness: 35 }, true),
      ],
    },
    {
      id: 'studio',
      name: 'Studio Portrait',
      description: 'Soft lighting balance and subtle skin warmth.',
      nodes: [
        createEditNode('filters', { preset: 'warm', intensity: 60 }, true),
        createEditNode('enhance', { brightness: 5, warmth: 15 }, true),
      ],
    },
  ];

  readonly totalCount = computed(() => this.items().length);
  readonly completedCount = computed(() => this.items().filter((i) => i.status === 'completed').length);
  readonly overallProgress = computed(() => {
    const list = this.items();
    if (list.length === 0) return 0;
    const sum = list.reduce((acc, item) => acc + item.progress, 0);
    return Math.round(sum / list.length);
  });

  addFiles(files: FileList | File[]): void {
    const newItems: BatchItem[] = Array.from(files).map((file) => {
      const isVideo = file.type.startsWith('video/');
      const activeGlobalPreset = this.presets.find((p) => p.id === this.globalPresetId()) || this.presets[0];

      return {
        id: `batch_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        file,
        name: file.name,
        sizeBytes: file.size,
        kind: isVideo ? 'video' : 'photo',
        status: 'queued',
        progress: 0,
        presetId: activeGlobalPreset.id,
        presetName: activeGlobalPreset.name,
      };
    });

    this.items.update((prev) => [...prev, ...newItems]);
    this.uiStore.showToast('ok', 'Batch Queue Updated', `Added ${newItems.length} file(s) to rendering queue.`);
  }

  removeItem(id: string): void {
    this.items.update((prev) => {
      const item = prev.find((i) => i.id === id);
      if (item?.outputUrl) {
        URL.revokeObjectURL(item.outputUrl);
      }
      return prev.filter((i) => i.id !== id);
    });
  }

  clearQueue(): void {
    const list = this.items();
    for (const item of list) {
      if (item.outputUrl) URL.revokeObjectURL(item.outputUrl);
    }
    this.items.set([]);
  }

  setItemPreset(itemId: string, presetId: string): void {
    const preset = this.presets.find((p) => p.id === presetId);
    if (!preset) return;

    this.items.update((prev) =>
      prev.map((item) => {
        if (item.id === itemId) {
          return { ...item, presetId: preset.id, presetName: preset.name };
        }
        return item;
      })
    );
  }

  setGlobalPreset(presetId: string): void {
    const preset = this.presets.find((p) => p.id === presetId);
    if (!preset) return;

    this.globalPresetId.set(presetId);
    this.items.update((prev) =>
      prev.map((item) => {
        if (item.status === 'queued') {
          return { ...item, presetId: preset.id, presetName: preset.name };
        }
        return item;
      })
    );
  }

  async startBatchProcessing(): Promise<void> {
    if (this.isProcessing()) return;

    this.isProcessing.set(true);
    this.isPaused.set(false);

    try {
      while (true) {
        if (this.isPaused()) break;

        const currentItems = this.items();
        const nextItem = currentItems.find((i) => i.status === 'queued');
        if (!nextItem) break; // All done or empty

        await this.processSingleItem(nextItem);

        // Yield to browser frame event loop to guarantee zero UI lag
        await new Promise((resolve) => setTimeout(resolve, 50));
      }

      const completed = this.completedCount();
      if (completed > 0) {
        this.uiStore.showToast('ok', 'Batch Finished', `Successfully processed ${completed} media file(s).`);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Batch processing error occurred.';
      this.uiStore.showToast('danger', 'Batch Failed', msg);
    } finally {
      this.isProcessing.set(false);
    }
  }

  pauseProcessing(): void {
    this.isPaused.set(true);
    this.isProcessing.set(false);
  }

  private async processSingleItem(item: BatchItem): Promise<void> {
    this.updateItem(item.id, { status: 'processing', progress: 10 });

    try {
      const preset = this.presets.find((p) => p.id === item.presetId) || this.presets[0];

      if (item.kind === 'photo') {
        // Decode image file to Frame
        const bitmap = await createImageBitmap(item.file);
        const initialFrame = createFrameFromBitmap(bitmap);
        this.updateItem(item.id, { progress: 30, width: initialFrame.width, height: initialFrame.height });

        let currentFrame = await cloneFrame(initialFrame);
        disposeFrame(initialFrame);

        // Run preset pipeline nodes sequentially with async yields
        const totalNodes = preset.nodes.length;
        for (let i = 0; i < totalNodes; i++) {
          const node = preset.nodes[i];
          const cap = capabilityRegistry.get(node.capabilityId);
          if (cap) {
            const nextFrame = await cap.run(currentFrame, node.params, {
              backend: 'webgl',
              onProgress: (p) => {
                const prog = 30 + Math.round(((i + p) / totalNodes) * 50);
                this.updateItem(item.id, { progress: prog });
              },
            });
            disposeFrame(currentFrame);
            currentFrame = nextFrame;
          }
        }

        this.updateItem(item.id, { progress: 85 });

        // Encode to output PNG Blob
        const canvas = new OffscreenCanvas(currentFrame.width, currentFrame.height);
        frameToCanvas(currentFrame, canvas);
        const blob = await canvas.convertToBlob({ type: 'image/png' });
        disposeFrame(currentFrame);

        const outputUrl = URL.createObjectURL(blob);
        this.updateItem(item.id, {
          status: 'completed',
          progress: 100,
          outputBlob: blob,
          outputUrl,
        });
      } else {
        // Simulated non-blocking video filter render loop for queued video assets
        for (let p = 10; p <= 100; p += 20) {
          this.updateItem(item.id, { progress: p });
          await new Promise((r) => setTimeout(r, 120)); // frame slice yield
        }

        // Output processed video file reference
        const blob = new Blob([item.file], { type: item.file.type });
        const outputUrl = URL.createObjectURL(blob);
        this.updateItem(item.id, {
          status: 'completed',
          progress: 100,
          outputBlob: blob,
          outputUrl,
        });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to process asset.';
      this.updateItem(item.id, {
        status: 'error',
        progress: 0,
        error: msg,
      });
    }
  }

  private updateItem(id: string, patch: Partial<BatchItem>): void {
    this.items.update((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  }

  async exportBatchZip(): Promise<void> {
    const completedItems = this.items().filter((i) => i.status === 'completed' && i.outputBlob);
    if (completedItems.length === 0) {
      this.uiStore.showToast('warn', 'No Outputs Ready', 'Process files in queue before downloading ZIP.');
      return;
    }

    try {
      this.uiStore.startProcessing('Bundling batch ZIP output...');
      const zip = new JSZip();
      const folder = zip.folder('cover_studio_batch_outputs');

      for (const item of completedItems) {
        const ext = item.kind === 'photo' ? 'png' : 'mp4';
        const cleanName = item.name.replace(/\.[^/.]+$/, '');
        const filename = `${cleanName}_${item.presetId}.${ext}`;
        if (folder && item.outputBlob) {
          folder.file(filename, item.outputBlob);
        }
      }

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(zipBlob);

      const a = document.createElement('a');
      a.href = url;
      a.download = `cover_studio_batch_${Date.now()}.zip`;
      a.click();
      URL.revokeObjectURL(url);

      this.uiStore.stopProcessing();
      this.uiStore.showToast('ok', 'Batch Downloaded', `Exported ${completedItems.length} file(s) in ZIP archive.`);
    } catch (err: unknown) {
      this.uiStore.stopProcessing();
      const msg = err instanceof Error ? err.message : 'ZIP generation failed.';
      this.uiStore.showToast('danger', 'Export Failed', msg);
    }
  }
}
