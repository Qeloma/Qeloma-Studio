import { Component, Output, EventEmitter, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { DocumentStore } from '../../services/document-store';
import { formatTimecode } from '../../../core/timeline';

export interface VideoExportParams {
  format: 'mp4' | 'webm';
  codec: 'h264' | 'vp9';
  resolution: 'source' | '4k' | '1080p' | '720p';
  fps: 24 | 30 | 60 | 120;
  quality: number; // 1 - 100
  bitrateMbps: number; // 1 - 50
  range: 'full' | 'trimmed';
  audioMode: 'keep' | 'mute' | 'trim';
}

@Component({
  selector: 'app-video-export-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-qs-modal-backdrop">
      <div class="w-full max-w-lg bg-qs-panel border border-qs-line rounded-2xl shadow-2xl overflow-hidden flex flex-col text-qs-ink animate-qs-modal-card">
        <!-- Modal Header -->
        <div class="h-14 border-b border-qs-line px-6 flex items-center justify-between bg-qs-panel-2">
          <div class="flex items-center gap-2.5">
            <mat-icon class="text-qs-accent">movie_creation</mat-icon>
            <span class="font-bold text-sm tracking-wide uppercase">Export Video</span>
          </div>
          <button
            type="button"
            (click)="closeModal.emit()"
            class="p-1 rounded-lg text-qs-muted hover:text-qs-ink hover:bg-white/10 transition-colors"
            [disabled]="isExporting()"
          >
            <mat-icon class="text-lg">close</mat-icon>
          </button>
        </div>

        <!-- Body -->
        <div class="p-6 space-y-5 overflow-y-auto max-h-[75vh]">
          @if (!isExporting()) {
            <!-- Container & Format -->
            <div class="space-y-2">
              <span class="text-xs font-semibold text-qs-muted uppercase tracking-wider block">Format & Codec</span>
              <div class="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  (click)="params.format = 'mp4'; params.codec = 'h264'"
                  class="flex flex-col p-3 rounded-xl border text-left transition-all"
                  [ngClass]="{
                    'border-qs-accent bg-qs-accent-weak/50 text-qs-ink': params.format === 'mp4',
                    'border-qs-line bg-qs-panel-2 hover:border-qs-muted/50 text-qs-muted': params.format !== 'mp4'
                  }"
                >
                  <span class="font-bold text-sm">MP4 (H.264)</span>
                  <span class="text-[11px] opacity-70">Universal compatibility</span>
                </button>

                <button
                  type="button"
                  (click)="params.format = 'webm'; params.codec = 'vp9'"
                  class="flex flex-col p-3 rounded-xl border text-left transition-all"
                  [ngClass]="{
                    'border-qs-accent bg-qs-accent-weak/50 text-qs-ink': params.format === 'webm',
                    'border-qs-line bg-qs-panel-2 hover:border-qs-muted/50 text-qs-muted': params.format !== 'webm'
                  }"
                >
                  <span class="font-bold text-sm">WebM (VP9)</span>
                  <span class="text-[11px] opacity-70">Modern web standard</span>
                </button>
              </div>
            </div>

            <!-- Resolution & FPS -->
            <div class="grid grid-cols-2 gap-4">
              <div class="space-y-2">
                <label for="export-res-select" class="text-xs font-semibold text-qs-muted uppercase tracking-wider block">Resolution</label>
                <select
                  id="export-res-select"
                  [(ngModel)]="params.resolution"
                  class="w-full h-10 px-3 bg-qs-panel-2 border border-qs-line rounded-lg text-sm text-qs-ink focus:outline-none focus:border-qs-accent font-medium"
                >
                  <option value="source">Source Native ({{ origWidth }}×{{ origHeight }})</option>
                  <option value="4k">4K Ultra HD (3840×2160)</option>
                  <option value="1080p">1080p Full HD (1920×1080)</option>
                  <option value="720p">720p HD (1280×720)</option>
                </select>
              </div>

              <div class="space-y-2">
                <label for="export-fps-select" class="text-xs font-semibold text-qs-muted uppercase tracking-wider block">Frame Rate</label>
                <select
                  id="export-fps-select"
                  [(ngModel)]="params.fps"
                  class="w-full h-10 px-3 bg-qs-panel-2 border border-qs-line rounded-lg text-sm text-qs-ink focus:outline-none focus:border-qs-accent font-medium"
                >
                  <option [ngValue]="24">24 FPS (Cinematic)</option>
                  <option [ngValue]="30">30 FPS (Standard Web)</option>
                  <option [ngValue]="60">60 FPS (Smooth High-Motion)</option>
                  <option [ngValue]="120">120 FPS (Ultra Smooth)</option>
                </select>
              </div>
            </div>

            <!-- Bitrate Preset Chips & Manual Slider -->
            <div class="space-y-2">
              <div class="flex justify-between items-center text-xs font-semibold">
                <label for="export-bitrate-slider" class="text-qs-muted uppercase tracking-wider">Bitrate Configuration</label>
                <span class="font-mono text-qs-accent font-bold">{{ params.bitrateMbps }} Mbps</span>
              </div>

              <!-- Bitrate Quick Presets -->
              <div class="grid grid-cols-4 gap-2">
                <button
                  type="button"
                  (click)="setBitrate(2)"
                  class="py-1.5 px-2 rounded-lg border text-[11px] font-mono font-semibold transition-all text-center"
                  [ngClass]="{
                    'border-qs-accent bg-qs-accent-weak/50 text-qs-accent': params.bitrateMbps === 2,
                    'border-qs-line bg-qs-panel-2 text-qs-muted hover:text-qs-ink': params.bitrateMbps !== 2
                  }"
                >
                  2 Mbps (Low)
                </button>

                <button
                  type="button"
                  (click)="setBitrate(5)"
                  class="py-1.5 px-2 rounded-lg border text-[11px] font-mono font-semibold transition-all text-center"
                  [ngClass]="{
                    'border-qs-accent bg-qs-accent-weak/50 text-qs-accent': params.bitrateMbps === 5,
                    'border-qs-line bg-qs-panel-2 text-qs-muted hover:text-qs-ink': params.bitrateMbps !== 5
                  }"
                >
                  5 Mbps (Std)
                </button>

                <button
                  type="button"
                  (click)="setBitrate(12)"
                  class="py-1.5 px-2 rounded-lg border text-[11px] font-mono font-semibold transition-all text-center"
                  [ngClass]="{
                    'border-qs-accent bg-qs-accent-weak/50 text-qs-accent': params.bitrateMbps === 12,
                    'border-qs-line bg-qs-panel-2 text-qs-muted hover:text-qs-ink': params.bitrateMbps !== 12
                  }"
                >
                  12 Mbps (High)
                </button>

                <button
                  type="button"
                  (click)="setBitrate(28)"
                  class="py-1.5 px-2 rounded-lg border text-[11px] font-mono font-semibold transition-all text-center"
                  [ngClass]="{
                    'border-qs-accent bg-qs-accent-weak/50 text-qs-accent': params.bitrateMbps === 28,
                    'border-qs-line bg-qs-panel-2 text-qs-muted hover:text-qs-ink': params.bitrateMbps !== 28
                  }"
                >
                  28 Mbps (4K)
                </button>
              </div>

              <!-- Bitrate Slider -->
              <input
                id="export-bitrate-slider"
                type="range"
                min="1"
                max="50"
                step="1"
                [(ngModel)]="params.bitrateMbps"
                class="w-full accent-qs-accent h-1.5 bg-qs-line rounded-lg appearance-none cursor-pointer mt-1"
              />

              <!-- Calculated Output Feedback Bar -->
              <div class="flex justify-between text-[11px] text-qs-faint font-mono bg-qs-panel-2 p-2 rounded-lg border border-qs-line/60 mt-1">
                <span>Est. File Size: <strong class="text-qs-ink">~{{ estimatedSizeMb }} MB</strong></span>
                <span>Total Frames: <strong class="text-qs-ink">{{ totalEstimatedFrames }}</strong></span>
              </div>
            </div>

            <!-- Export Range -->
            <div class="space-y-2">
              <span class="text-xs font-semibold text-qs-muted uppercase tracking-wider block">Export Range</span>
              <div class="grid grid-cols-2 gap-3">
                <label
                  class="flex items-center gap-2 p-3 rounded-xl border cursor-pointer transition-all"
                  [ngClass]="{
                    'border-qs-accent bg-qs-accent-weak/40': params.range === 'full',
                    'border-qs-line bg-qs-panel-2': params.range !== 'full'
                  }"
                >
                  <input type="radio" name="range" value="full" [(ngModel)]="params.range" class="accent-qs-accent" />
                  <div class="flex flex-col text-xs">
                    <span class="font-bold">Full Video</span>
                    <span class="text-[10px] text-qs-muted font-mono">{{ formatTime(durationMs) }}</span>
                  </div>
                </label>

                <label
                  class="flex items-center gap-2 p-3 rounded-xl border cursor-pointer transition-all"
                  [ngClass]="{
                    'border-qs-accent bg-qs-accent-weak/40': params.range === 'trimmed',
                    'border-qs-line bg-qs-panel-2': params.range !== 'trimmed'
                  }"
                >
                  <input type="radio" name="range" value="trimmed" [(ngModel)]="params.range" class="accent-qs-accent" />
                  <div class="flex flex-col text-xs">
                    <span class="font-bold">Trimmed (In–Out)</span>
                    <span class="text-[10px] text-qs-muted font-mono">{{ formatTime(trimmedMs) }}</span>
                  </div>
                </label>
              </div>
            </div>

            <!-- Audio Mode -->
            <div class="space-y-2">
              <span class="text-xs font-semibold text-qs-muted uppercase tracking-wider block">Audio Track</span>
              <div class="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  (click)="params.audioMode = 'keep'"
                  class="py-2 px-3 rounded-lg border text-xs font-bold transition-all"
                  [ngClass]="{
                    'border-qs-accent bg-qs-accent-weak/50 text-qs-accent': params.audioMode === 'keep',
                    'border-qs-line bg-qs-panel-2 text-qs-muted': params.audioMode !== 'keep'
                  }"
                >
                  Keep
                </button>
                <button
                  type="button"
                  (click)="params.audioMode = 'mute'"
                  class="py-2 px-3 rounded-lg border text-xs font-bold transition-all"
                  [ngClass]="{
                    'border-qs-accent bg-qs-accent-weak/50 text-qs-accent': params.audioMode === 'mute',
                    'border-qs-line bg-qs-panel-2 text-qs-muted': params.audioMode !== 'mute'
                  }"
                >
                  Mute
                </button>
                <button
                  type="button"
                  (click)="params.audioMode = 'trim'"
                  class="py-2 px-3 rounded-lg border text-xs font-bold transition-all"
                  [ngClass]="{
                    'border-qs-accent bg-qs-accent-weak/50 text-qs-accent': params.audioMode === 'trim',
                    'border-qs-line bg-qs-panel-2 text-qs-muted': params.audioMode !== 'trim'
                  }"
                >
                  Trim Audio
                </button>
              </div>
            </div>
          } @else {
            <!-- Export Progress State -->
            <div class="py-8 flex flex-col items-center justify-center space-y-6 text-center">
              <div class="relative w-20 h-20 flex items-center justify-center">
                <div class="absolute inset-0 rounded-full border-4 border-qs-line"></div>
                <div
                  class="absolute inset-0 rounded-full border-4 border-qs-accent border-t-transparent animate-spin"
                ></div>
                <mat-icon class="text-qs-accent text-3xl">movie</mat-icon>
              </div>

              <div class="space-y-2">
                <h4 class="font-bold text-base">Encoding Video Frame-by-Frame...</h4>
                <p class="text-xs text-qs-muted font-mono">
                  Frame {{ currentFrame() }} / {{ totalFrames() }} ({{ progressPercent }}%)
                </p>
              </div>

              <div class="w-full bg-qs-panel-2 rounded-full h-3 overflow-hidden border border-qs-line p-0.5">
                <div
                  class="bg-qs-accent h-full rounded-full transition-all duration-200"
                  [style.width.%]="progressPercent"
                ></div>
              </div>

              <div class="flex items-center gap-4 text-xs font-mono text-qs-faint">
                <span>ESTIMATED TIME: ~{{ etaSeconds() }}s</span>
                <span>•</span>
                <span>STATUS: RENDERING</span>
              </div>
            </div>
          }
        </div>

        <!-- Footer Actions -->
        <div class="h-16 border-t border-qs-line px-6 flex items-center justify-between bg-qs-panel-2">
          <div class="flex items-center gap-1.5 text-xs text-qs-faint">
            <mat-icon class="text-sm text-qs-ok">verified</mat-icon>
            <span>100% In-Browser Compute</span>
          </div>

          <div class="flex items-center gap-3">
            @if (!isExporting()) {
              <button
                type="button"
                (click)="closeModal.emit()"
                class="px-4 py-2 rounded-lg text-xs font-bold text-qs-muted hover:text-qs-ink transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                (click)="startExport()"
                class="px-5 py-2 rounded-lg text-xs font-bold bg-qs-accent text-white shadow-lg hover:brightness-110 active:scale-95 transition-all flex items-center gap-1.5"
              >
                <mat-icon class="text-sm">download</mat-icon>
                <span>Start Export</span>
              </button>
            } @else {
              <button
                type="button"
                (click)="cancelExport()"
                class="px-5 py-2 rounded-lg text-xs font-bold bg-qs-danger text-white shadow-lg hover:brightness-110 active:scale-95 transition-all"
              >
                Cancel Export
              </button>
            }
          </div>
        </div>
      </div>
    </div>
  `
})
export class VideoExportModalComponent {
  readonly docStore = inject(DocumentStore);

  @Output() closeModal = new EventEmitter<void>();

  readonly isExporting = signal(false);
  readonly currentFrame = signal(0);
  readonly totalFrames = signal(100);
  readonly etaSeconds = signal(0);

  private isCancelled = false;

  params: VideoExportParams = {
    format: 'mp4',
    codec: 'h264',
    resolution: 'source',
    fps: 30,
    quality: 85,
    bitrateMbps: 8,
    range: 'full',
    audioMode: 'keep',
  };

  setBitrate(mbps: number): void {
    this.params.bitrateMbps = mbps;
  }

  get origWidth(): number {
    return this.docStore.currentProject()?.asset.width || 1280;
  }

  get origHeight(): number {
    return this.docStore.currentProject()?.asset.height || 720;
  }

  get durationMs(): number {
    return this.docStore.timeline()?.durationMs || 10000;
  }

  get trimmedMs(): number {
    const t = this.docStore.timeline();
    if (!t) return 10000;
    return Math.max(1000, t.outMs - t.inMs);
  }

  get totalEstimatedFrames(): number {
    const durationSec = (this.params.range === 'full' ? this.durationMs : this.trimmedMs) / 1000;
    return Math.round(durationSec * this.params.fps);
  }

  get estimatedBitrate(): string {
    return this.params.bitrateMbps.toFixed(1);
  }

  get estimatedSizeMb(): string {
    const durationSec = (this.params.range === 'full' ? this.durationMs : this.trimmedMs) / 1000;
    return ((durationSec * this.params.bitrateMbps) / 8).toFixed(1);
  }

  get progressPercent(): number {
    if (this.totalFrames() === 0) return 0;
    return Math.round((this.currentFrame() / this.totalFrames()) * 100);
  }

  formatTime(ms: number): string {
    return formatTimecode(ms, this.params.fps);
  }

  async startExport(): Promise<void> {
    this.isExporting.set(true);
    this.isCancelled = false;

    try {
      await this.docStore.exportVideo(this.params, (frame, total, eta) => {
        if (this.isCancelled) throw new Error('Export cancelled by user.');
        this.currentFrame.set(frame);
        this.totalFrames.set(total);
        this.etaSeconds.set(eta);
      });

      this.closeModal.emit();
    } catch (err: unknown) {
      this.isExporting.set(false);
      if (!this.isCancelled) {
        const msg = err instanceof Error ? err.message : 'Export failed.';
        this.docStore.uiStore.showToast('danger', 'Export Failed', msg);
      }
    }
  }

  cancelExport(): void {
    this.isCancelled = true;
    this.isExporting.set(false);
    this.docStore.uiStore.showToast('warn', 'Export Cancelled', 'Video export was stopped.');
    this.closeModal.emit();
  }
}
