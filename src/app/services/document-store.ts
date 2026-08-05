import { Injectable, signal, computed, inject } from '@angular/core';
import { Frame, cloneFrame, disposeFrame } from '../../core/frame';
import { Project, EditNode, createEditNode } from '../../core/edit-graph';
import { decodeImage, encodeImage, downloadBlob } from '../../media/image-io';
import { VideoDecoderHost, encodeVideoFrames } from '../../media/video-io';
import { extractAudioWaveform } from '../../media/audio-io';
import { Timeline, createDefaultTimeline } from '../../core/timeline';
import { compositeVideoFrame } from '../../core/compositor-video';
import { capabilityRegistry } from '../../core/registry';
import { UIStore } from './ui-store';
import { HistoryManagerService } from './history-manager';
import { GoogleDriveService } from './google-drive';
import { VideoExportParams } from '../components/common/video-export-modal';
import '../../capabilities'; // Ensure all capabilities are registered

@Injectable({
  providedIn: 'root',
})
export class DocumentStore {
  readonly uiStore = inject(UIStore);
  readonly historyManager = inject(HistoryManagerService);
  readonly googleDriveService = inject(GoogleDriveService);

  readonly currentProject = signal<Project | null>(null);
  readonly originalFrame = signal<Frame | null>(null);
  readonly workingFrame = signal<Frame | null>(null);
  readonly editNodes = signal<EditNode[]>([]);
  readonly isAutosaved = signal<boolean>(true);
  readonly lastAutosaveTime = signal<Date | null>(null);

  // Video Phase 2 signals
  readonly timeline = signal<Timeline | null>(null);
  readonly isPlaying = signal<boolean>(false);
  readonly filmstrip = signal<string[]>([]);
  readonly audioWaveform = signal<number[]>([]);
  readonly showVideoExportModal = signal<boolean>(false);

  private videoHost: VideoDecoderHost | null = null;
  private videoBlobUrl: string | null = null;
  private animFrameId: number | null = null;
  private lastAnimTime = 0;
  private autosaveTimer: ReturnType<typeof setInterval> | null = null;

  readonly canUndo = computed(() => this.historyManager.canUndo());
  readonly canRedo = computed(() => this.historyManager.canRedo());
  readonly hasProject = computed(() => this.currentProject() !== null);

  constructor() {
    this.startPeriodicAutosave();
  }

  private startPeriodicAutosave(): void {
    if (this.autosaveTimer) clearInterval(this.autosaveTimer);

    // Periodic auto-save every 5 seconds to LocalStorage
    this.autosaveTimer = setInterval(() => {
      if (this.hasProject() && !this.isAutosaved()) {
        this.saveToLocalStorage();
      }
    }, 5000);
  }

  async loadMediaFile(file: File): Promise<void> {
    const isVideo = file.type.startsWith('video/') || /\.(mp4|webm|mov|m4v|mkv|avi)$/i.test(file.name);

    if (isVideo) {
      await this.loadVideoFile(file);
    } else {
      await this.loadImageFile(file);
    }
  }

  private async loadImageFile(file: File): Promise<void> {
    try {
      this.uiStore.startProcessing('Decoding image...');
      this.stopPlayback();

      const { frame, asset } = await decodeImage(file);

      const oldOrig = this.originalFrame();
      const oldWork = this.workingFrame();

      const initialGraph: EditNode[] = [];
      this.historyManager.reset(initialGraph);

      const project: Project = {
        id: `proj_${Date.now()}`,
        name: file.name.replace(/\.[^/.]+$/, ''),
        kind: 'photo',
        asset,
        graph: initialGraph,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      this.currentProject.set(project);
      this.timeline.set(null);
      this.originalFrame.set(frame);
      this.editNodes.set(initialGraph);

      const initialWorking = await cloneFrame(frame);
      this.workingFrame.set(initialWorking);

      if (oldOrig && oldOrig !== frame && oldOrig !== initialWorking) disposeFrame(oldOrig);
      if (oldWork && oldWork !== frame && oldWork !== initialWorking) disposeFrame(oldWork);

      this.uiStore.mode.set('photo');
      this.uiStore.resetViewport();
      this.uiStore.stopProcessing();
      this.uiStore.showToast('ok', 'Photo Loaded', `Loaded ${asset.name} (${asset.width}×${asset.height}px)`);

      this.saveToLocalStorage();
    } catch (err: unknown) {
      this.uiStore.stopProcessing();
      const msg = err instanceof Error ? err.message : 'Unable to decode image file.';
      this.uiStore.showToast('danger', 'Decode Failed', msg);
    }
  }

  private async loadVideoFile(file: File): Promise<void> {
    try {
      this.uiStore.startProcessing('Demuxing video stream...');
      this.stopPlayback();

      if (this.videoBlobUrl) {
        URL.revokeObjectURL(this.videoBlobUrl);
      }
      this.videoBlobUrl = URL.createObjectURL(file);

      if (this.videoHost) {
        this.videoHost.dispose();
      }
      this.videoHost = new VideoDecoderHost();
      const meta = await this.videoHost.load(this.videoBlobUrl);

      // Extract first frame at t=0ms
      const initialFrame = await this.videoHost.seekFrame(0, 0);

      const oldOrig = this.originalFrame();
      const oldWork = this.workingFrame();

      const initialGraph: EditNode[] = [];
      this.historyManager.reset(initialGraph);

      const asset = {
        name: file.name,
        type: file.type || 'video/mp4',
        blobUrl: this.videoBlobUrl,
        width: meta.width,
        height: meta.height,
        sizeBytes: file.size,
      };

      const defaultTimeline = createDefaultTimeline(meta.durationMs, meta.fps);

      const project: Project = {
        id: `proj_${Date.now()}`,
        name: file.name.replace(/\.[^/.]+$/, ''),
        kind: 'video',
        asset,
        graph: initialGraph,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      this.currentProject.set(project);
      this.timeline.set(defaultTimeline);
      this.originalFrame.set(initialFrame);
      this.editNodes.set(initialGraph);

      const initialWorking = await cloneFrame(initialFrame);
      this.workingFrame.set(initialWorking);

      if (oldOrig && oldOrig !== initialFrame && oldOrig !== initialWorking) disposeFrame(oldOrig);
      if (oldWork && oldWork !== initialFrame && oldWork !== initialWorking) disposeFrame(oldWork);

      this.uiStore.mode.set('video');
      this.uiStore.resetViewport();
      this.uiStore.stopProcessing();

      // Extract filmstrip and audio waveform lazily
      this.videoHost.generateFilmstrip(12).then((thumbs) => this.filmstrip.set(thumbs));
      extractAudioWaveform(this.videoBlobUrl).then((wf) => this.audioWaveform.set(wf));

      this.uiStore.showToast('ok', 'Video Loaded', `Loaded ${asset.name} (${meta.width}×${meta.height}px, ${(meta.durationMs / 1000).toFixed(1)}s)`);
      this.saveToLocalStorage();
    } catch (err: unknown) {
      this.uiStore.stopProcessing();
      const msg = err instanceof Error ? err.message : 'Unable to decode video file.';
      this.uiStore.showToast('danger', 'Video Decode Failed', msg);
    }
  }

  // Video Playback Controls
  togglePlayback(): void {
    if (this.isPlaying()) {
      this.pause();
    } else {
      this.play();
    }
  }

  play(): void {
    const t = this.timeline();
    if (!t || !this.videoHost) return;

    if (t.playheadMs >= t.outMs) {
      this.seekTo(t.inMs);
    }

    this.isPlaying.set(true);
    this.lastAnimTime = performance.now();
    this.playbackStep();
  }

  pause(): void {
    this.stopPlayback();
  }

  private stopPlayback(): void {
    this.isPlaying.set(false);
    if (this.animFrameId !== null) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
  }

  private playbackStep = (): void => {
    if (!this.isPlaying()) return;

    const now = performance.now();
    const delta = now - this.lastAnimTime;
    this.lastAnimTime = now;

    const t = this.timeline();
    if (!t) {
      this.pause();
      return;
    }

    let nextMs = t.playheadMs + delta;
    if (nextMs >= t.outMs) {
      nextMs = t.inMs; // Loop inside trim
    }

    this.seekTo(nextMs, false).then(() => {
      if (this.isPlaying()) {
        this.animFrameId = requestAnimationFrame(this.playbackStep);
      }
    });
  };

  async seekTo(targetMs: number, stopLoop = true): Promise<void> {
    if (stopLoop) {
      this.pause();
    }

    const t = this.timeline();
    if (!t || !this.videoHost) return;

    const boundedMs = Math.max(0, Math.min(targetMs, t.durationMs));
    this.timeline.set({ ...t, playheadMs: boundedMs });

    try {
      const baseFrame = await this.videoHost.seekFrame(boundedMs);
      const composited = await compositeVideoFrame(baseFrame, boundedMs, this.editNodes(), this.uiStore.activeBackend());
      disposeFrame(baseFrame);

      const oldWork = this.workingFrame();
      this.workingFrame.set(composited);
      if (oldWork && oldWork !== composited) {
        disposeFrame(oldWork);
      }
    } catch {
      // Ignore seek interruptions during rapid scrubbing
    }
  }

  stepFrames(count: number): void {
    const t = this.timeline();
    if (!t) return;
    const stepMs = (1000 / t.fps) * count;
    this.seekTo(t.playheadMs + stepMs);
  }

  setInPoint(tMs?: number): void {
    const t = this.timeline();
    if (!t) return;
    const inMs = Math.max(0, Math.min(tMs ?? t.playheadMs, t.outMs - 200));
    this.timeline.set({ ...t, inMs });
    this.saveToLocalStorage();
  }

  setOutPoint(tMs?: number): void {
    const t = this.timeline();
    if (!t) return;
    const outMs = Math.min(t.durationMs, Math.max(tMs ?? t.playheadMs, t.inMs + 200));
    this.timeline.set({ ...t, outMs });
    this.saveToLocalStorage();
  }

  setAudioMode(mode: 'keep' | 'mute' | 'trim'): void {
    const t = this.timeline();
    if (!t) return;
    this.timeline.set({ ...t, audio: { ...t.audio, mode } });
    this.saveToLocalStorage();
  }

  async setProjectName(newName: string): Promise<void> {
    const proj = this.currentProject();
    if (!proj) return;
    const updated = { ...proj, name: newName, updatedAt: new Date().toISOString() };
    this.currentProject.set(updated);
    this.saveToLocalStorage();
  }

  async applyPresetTemplate(newGraph: EditNode[], templateName: string): Promise<void> {
    await this.updateGraph(newGraph, 'TEMPLATE_PRESET', `Applied template: ${templateName}`);
    this.uiStore.showToast('ok', 'Template Applied', `Applied style preset "${templateName}"`);
  }

  private async updateGraph(newGraph: EditNode[], type = 'EDIT', description = 'Modified edit graph'): Promise<void> {
    const oldNodes = this.editNodes();
    this.historyManager.recordAction(type, description, oldNodes, newGraph);
    this.editNodes.set(newGraph);
    this.isAutosaved.set(false);

    await this.recompositeGraph();
    this.saveToLocalStorage();
  }

  async ensureNodeForCapability(capabilityId: string): Promise<EditNode> {
    const nodes = this.editNodes();
    let existing = nodes.find((n) => n.capabilityId === capabilityId);
    const cap = capabilityRegistry.get(capabilityId);
    const capName = cap ? cap.label : capabilityId;

    if (!existing) {
      if (!cap) throw new Error(`Capability ${capabilityId} not registered`);

      const t = this.timeline();
      // Default to time range if in video mode and range is trimmed
      const range = t && (t.inMs > 0 || t.outMs < t.durationMs) ? { fromMs: t.inMs, toMs: t.outMs } : undefined;

      existing = createEditNode(capabilityId, cap.defaultParams, true);
      existing.range = range;

      const updatedNodes = [...nodes, existing];
      this.updateGraph(updatedNodes, 'ADD_CAPABILITY', `Added ${capName}`);
    } else if (!existing.enabled) {
      this.toggleNode(existing.id);
    }

    return existing;
  }

  async updateNodeParams(nodeId: string, params: Record<string, unknown>): Promise<void> {
    const nodes = this.editNodes();
    const targetNode = nodes.find((n) => n.id === nodeId);
    const cap = targetNode ? capabilityRegistry.get(targetNode.capabilityId) : null;
    const capName = cap ? cap.label : 'capability';

    const updatedNodes = nodes.map((node) => {
      if (node.id === nodeId) {
        return {
          ...node,
          params: { ...node.params, ...params },
        };
      }
      return node;
    });

    this.updateGraph(updatedNodes, 'UPDATE_PARAMS', `Adjusted ${capName} settings`);
  }

  async updateNodeRange(nodeId: string, range?: { fromMs: number; toMs: number }): Promise<void> {
    const nodes = this.editNodes();
    const targetNode = nodes.find((n) => n.id === nodeId);
    const cap = targetNode ? capabilityRegistry.get(targetNode.capabilityId) : null;
    const capName = cap ? cap.label : 'capability';

    const updatedNodes = nodes.map((node) => {
      if (node.id === nodeId) {
        return {
          ...node,
          range: range ? { ...range } : undefined,
        };
      }
      return node;
    });

    this.updateGraph(updatedNodes, 'UPDATE_RANGE', `Updated trim range for ${capName}`);
  }

  async toggleNode(nodeId: string): Promise<void> {
    const nodes = this.editNodes();
    const targetNode = nodes.find((n) => n.id === nodeId);
    const cap = targetNode ? capabilityRegistry.get(targetNode.capabilityId) : null;
    const capName = targetNode?.customName || cap?.label || 'capability';
    const state = targetNode?.enabled ? 'Disabled' : 'Enabled';

    const updatedNodes = nodes.map((node) => {
      if (node.id === nodeId) {
        return { ...node, enabled: !node.enabled };
      }
      return node;
    });

    this.updateGraph(updatedNodes, 'TOGGLE_NODE', `${state} ${capName}`);
  }

  async toggleLockNode(nodeId: string): Promise<void> {
    const nodes = this.editNodes();
    const targetNode = nodes.find((n) => n.id === nodeId);
    if (!targetNode) return;

    const cap = capabilityRegistry.get(targetNode.capabilityId);
    const label = targetNode.customName || cap?.label || 'Layer';
    const state = targetNode.locked ? 'Unlocked' : 'Locked';

    const updatedNodes = nodes.map((node) => {
      if (node.id === nodeId) {
        return { ...node, locked: !node.locked };
      }
      return node;
    });

    await this.updateGraph(updatedNodes, 'TOGGLE_LOCK', `${state} layer "${label}"`);
  }

  async moveNodeOrder(nodeId: string, direction: 'up' | 'down'): Promise<void> {
    const nodes = [...this.editNodes()];
    const index = nodes.findIndex((n) => n.id === nodeId);
    if (index === -1) return;

    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= nodes.length) return;

    const [moved] = nodes.splice(index, 1);
    nodes.splice(targetIndex, 0, moved);

    const cap = capabilityRegistry.get(moved.capabilityId);
    const label = moved.customName || cap?.label || 'Layer';

    await this.updateGraph(nodes, 'REORDER_LAYER', `Moved "${label}" ${direction}`);
  }

  async removeNode(nodeId: string): Promise<void> {
    const nodes = this.editNodes();
    const targetNode = nodes.find((n) => n.id === nodeId);
    if (!targetNode) return;

    if (targetNode.locked) {
      this.uiStore.showToast('warn', 'Layer Locked', 'Unlock this layer before removing it.');
      return;
    }

    const updatedNodes = nodes.filter((n) => n.id !== nodeId);
    const cap = capabilityRegistry.get(targetNode.capabilityId);
    const label = targetNode.customName || cap?.label || 'Layer';

    await this.updateGraph(updatedNodes, 'REMOVE_LAYER', `Removed layer "${label}"`);
  }

  async renameNode(nodeId: string, newName: string): Promise<void> {
    const nodes = this.editNodes();
    const updatedNodes = nodes.map((node) => {
      if (node.id === nodeId) {
        return { ...node, customName: newName.trim() || undefined };
      }
      return node;
    });

    await this.updateGraph(updatedNodes, 'RENAME_LAYER', `Renamed layer to "${newName}"`);
  }

  async resetNodeParams(nodeId: string): Promise<void> {
    const nodes = this.editNodes();
    const targetNode = nodes.find((n) => n.id === nodeId);
    if (!targetNode) return;

    const cap = capabilityRegistry.get(targetNode.capabilityId);
    if (!cap) return;

    this.updateNodeParams(nodeId, cap.defaultParams);
  }

  async undo(): Promise<void> {
    const prevGraph = this.historyManager.undo();
    if (prevGraph !== null) {
      this.editNodes.set(prevGraph);
      this.isAutosaved.set(false);
      await this.recompositeGraph();
      this.saveToLocalStorage();
      this.uiStore.showToast('ok', 'Undo', this.historyManager.undoLabel());
    }
  }

  async redo(): Promise<void> {
    const nextGraph = this.historyManager.redo();
    if (nextGraph !== null) {
      this.editNodes.set(nextGraph);
      this.isAutosaved.set(false);
      await this.recompositeGraph();
      this.saveToLocalStorage();
      this.uiStore.showToast('ok', 'Redo', this.historyManager.redoLabel());
    }
  }

  private async recompositeGraph(): Promise<void> {
    const proj = this.currentProject();
    if (proj?.kind === 'video') {
      const t = this.timeline();
      if (t) {
        await this.seekTo(t.playheadMs, false);
      }
      return;
    }

    const orig = this.originalFrame();
    if (!orig) return;

    try {
      this.uiStore.startProcessing('Recompositing canvas...');

      let currentFrame = await cloneFrame(orig);
      const nodes = this.editNodes();
      const enabledNodes = nodes.filter((n) => n.enabled);

      for (let i = 0; i < enabledNodes.length; i++) {
        const node = enabledNodes[i];
        const cap = capabilityRegistry.get(node.capabilityId);
        if (cap) {
          const nextFrame = await cap.run(currentFrame, node.params, {
            backend: 'webgl',
            onProgress: (p) => this.uiStore.updateProgress((i + p) / enabledNodes.length),
          });
          disposeFrame(currentFrame);
          currentFrame = nextFrame;
        }
      }

      const oldWork = this.workingFrame();
      this.workingFrame.set(currentFrame);
      if (oldWork && oldWork !== currentFrame) {
        disposeFrame(oldWork);
      }
      this.uiStore.stopProcessing();
    } catch (err: unknown) {
      this.uiStore.stopProcessing();
      const msg = err instanceof Error ? err.message : 'Failed to composite edit graph.';
      this.uiStore.showToast('danger', 'Processing Error', msg);
    }
  }

  async exportResult(): Promise<void> {
    const proj = this.currentProject();
    if (!proj) return;

    if (proj.kind === 'video') {
      this.showVideoExportModal.set(true);
      return;
    }

    const current = this.workingFrame();
    if (!current) return;

    try {
      this.uiStore.startProcessing('Exporting image...');

      const convertNode = this.editNodes().find((n) => n.capabilityId === 'convert');
      const format = (convertNode?.params['format'] as 'PNG' | 'JPEG' | 'WebP') || 'PNG';
      const quality = (convertNode?.params['quality'] as number) || 90;

      const blob = await encodeImage(current, format, quality);
      const ext = format.toLowerCase();
      const fileName = `${proj.name || 'edited_photo'}.${ext}`;

      downloadBlob(blob, fileName);

      this.uiStore.stopProcessing();
      this.uiStore.showToast('ok', 'Export Complete', `Saved ${fileName} (${(blob.size / 1024).toFixed(1)} KB)`);
    } catch (err: unknown) {
      this.uiStore.stopProcessing();
      const msg = err instanceof Error ? err.message : 'Unable to export media.';
      this.uiStore.showToast('danger', 'Export Failed', msg);
    }
  }

  async exportVideo(
    params: VideoExportParams,
    onProgress: (frame: number, total: number, eta: number) => void
  ): Promise<void> {
    const proj = this.currentProject();
    const t = this.timeline();
    if (!proj || proj.kind !== 'video' || !t || !this.videoHost || !this.videoBlobUrl) return;

    this.pause();

    const range = params.range === 'trimmed' ? { fromMs: t.inMs, toMs: t.outMs } : { fromMs: 0, toMs: t.durationMs };

    const exportHost = new VideoDecoderHost();
    await exportHost.load(this.videoBlobUrl);

    let targetWidth = proj.asset.width;
    let targetHeight = proj.asset.height;

    if (params.resolution === '4k') {
      targetWidth = 3840;
      targetHeight = 2160;
    } else if (params.resolution === '1080p') {
      targetWidth = 1920;
      targetHeight = 1080;
    } else if (params.resolution === '720p') {
      targetWidth = 1280;
      targetHeight = 720;
    }

    const bitrateKbps = (params.bitrateMbps || 8) * 1000;

    const blob = await encodeVideoFrames(
      async (tMs) => {
        const rawFrame = await exportHost.seekFrame(tMs);
        const composite = await compositeVideoFrame(rawFrame, tMs, this.editNodes(), this.uiStore.activeBackend());
        disposeFrame(rawFrame);
        return composite;
      },
      {
        container: params.format,
        codec: params.codec,
        fps: params.fps,
        bitrateKbps,
        width: targetWidth,
        height: targetHeight,
        range,
        audioMode: params.audioMode,
      },
      onProgress
    );

    exportHost.dispose();

    const ext = params.format;
    const fileName = `${proj.name || 'edited_video'}_processed.${ext}`;
    downloadBlob(blob, fileName);

    this.uiStore.showToast('ok', 'Video Export Complete', `Saved ${fileName} (${(blob.size / (1024 * 1024)).toFixed(1)} MB)`);
  }

  private driveDebounceTimer: ReturnType<typeof setTimeout> | null = null;

  saveToLocalStorage(): void {
    const proj = this.currentProject();
    if (!proj) return;

    try {
      const projData = {
        ...proj,
        timeline: this.timeline(),
        graph: this.editNodes(),
        updatedAt: new Date().toISOString(),
      };
      const json = JSON.stringify(projData);
      localStorage.setItem(`qs_proj_${proj.id}`, json);
      localStorage.setItem('qs_autosave_latest', json);
      this.isAutosaved.set(true);
      this.lastAutosaveTime.set(new Date());

      // Debounced sync to Google Drive if connected
      if (this.googleDriveService.isConnected()) {
        if (this.driveDebounceTimer) clearTimeout(this.driveDebounceTimer);
        this.driveDebounceTimer = setTimeout(() => {
          this.googleDriveService.saveProjectJson(`${proj.name || 'qeloma_project'}_autosave`, projData);
        }, 2000);
      }
    } catch {
      // Ignore local storage quota limits
    }
  }

  async saveToGoogleDrive(): Promise<void> {
    const proj = this.currentProject();
    if (!proj) {
      this.uiStore.showToast('warn', 'No Project', 'Open or create a project first before saving to Google Drive.');
      return;
    }

    const projData = {
      ...proj,
      timeline: this.timeline(),
      graph: this.editNodes(),
      updatedAt: new Date().toISOString(),
    };

    const fileName = `${proj.name || 'qeloma_project'}_${Date.now()}`;
    const success = await this.googleDriveService.saveProjectJson(fileName, projData);
    if (success) {
      this.uiStore.showToast('ok', 'Saved to Drive', `Project saved as ${fileName}.json in 'Qeloma Studio' folder.`);
    } else {
      this.uiStore.showToast('danger', 'Drive Save Failed', 'Failed to save project file to Google Drive.');
    }
  }

  closeProject(): void {
    this.stopPlayback();
    if (this.videoHost) {
      this.videoHost.dispose();
      this.videoHost = null;
    }
    if (this.videoBlobUrl) {
      URL.revokeObjectURL(this.videoBlobUrl);
      this.videoBlobUrl = null;
    }

    disposeFrame(this.originalFrame());
    disposeFrame(this.workingFrame());
    this.originalFrame.set(null);
    this.workingFrame.set(null);
    this.currentProject.set(null);
    this.timeline.set(null);
    this.editNodes.set([]);
    this.historyManager.reset([]);
  }
}
