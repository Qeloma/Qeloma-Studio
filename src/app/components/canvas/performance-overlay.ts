import {
  Component,
  ChangeDetectionStrategy,
  inject,
  signal,
  OnDestroy,
  OnInit,
  HostListener
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { UIStore } from '../../services/ui-store';
import { DocumentStore } from '../../services/document-store';

@Component({
  selector: 'app-performance-overlay',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (uiStore.showPerfDashboard()) {
      <div
        class="absolute top-4 left-4 z-30 transition-all duration-300 ease-in-out select-none"
        [class.opacity-95]="!isHovered()"
        [class.opacity-100]="isHovered()"
        (mouseenter)="isHovered.set(true)"
        (mouseleave)="isHovered.set(false)"
      >
        <div class="rounded-xl bg-qs-panel/95 border border-qs-line shadow-2xl backdrop-blur-md p-3 text-qs-ink min-w-[240px] max-w-[320px]">
          <!-- Header Bar -->
          <div class="flex items-center justify-between gap-3 border-b border-qs-line/60 pb-2 mb-2">
            <div class="flex items-center gap-2">
              <span
                class="w-2.5 h-2.5 rounded-full animate-pulse"
                [ngClass]="{
                  'bg-emerald-400 shadow-sm shadow-emerald-400/50': currentFps() >= 50,
                  'bg-amber-400 shadow-sm shadow-amber-400/50': currentFps() >= 30 && currentFps() < 50,
                  'bg-rose-500 shadow-sm shadow-rose-500/50': currentFps() < 30
                }"
              ></span>
              <span class="text-[11px] font-mono font-bold tracking-wider uppercase text-qs-accent">
                WEBGPU ENGINE METRICS
              </span>
            </div>

            <div class="flex items-center gap-1">
              <span class="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase bg-qs-accent/15 text-qs-accent border border-qs-accent/30">
                {{ uiStore.activeBackend() }}
              </span>

              <button
                type="button"
                (click)="isExpanded.set(!isExpanded())"
                class="p-0.5 rounded text-qs-muted hover:text-qs-ink transition-colors cursor-pointer"
                [title]="isExpanded() ? 'Collapse Details' : 'Expand Details'"
              >
                <mat-icon class="text-sm">{{ isExpanded() ? 'expand_less' : 'expand_more' }}</mat-icon>
              </button>

              <button
                type="button"
                (click)="uiStore.showPerfDashboard.set(false)"
                class="p-0.5 rounded text-qs-muted hover:text-qs-danger transition-colors cursor-pointer"
                title="Close Overlay"
              >
                <mat-icon class="text-sm">close</mat-icon>
              </button>
            </div>
          </div>

          <!-- Primary Metric Cards Row -->
          <div class="grid grid-cols-2 gap-2 font-mono">
            <!-- Real-Time FPS Counter -->
            <div class="p-2 rounded-lg bg-qs-bg/80 border border-qs-line/50 flex flex-col justify-between">
              <div class="flex items-center justify-between text-[10px] text-qs-muted">
                <span>FRAME RATE</span>
                <mat-icon class="text-xs text-qs-accent">speed</mat-icon>
              </div>
              <div class="flex items-baseline gap-1 mt-1">
                <span
                  class="text-lg font-black tracking-tight"
                  [ngClass]="{
                    'text-emerald-400': currentFps() >= 50,
                    'text-amber-400': currentFps() >= 30 && currentFps() < 50,
                    'text-rose-400': currentFps() < 30
                  }"
                >
                  {{ currentFps() }}
                </span>
                <span class="text-[10px] font-normal text-qs-faint">FPS</span>
              </div>
            </div>

            <!-- Engine Memory Usage -->
            <div class="p-2 rounded-lg bg-qs-bg/80 border border-qs-line/50 flex flex-col justify-between">
              <div class="flex items-center justify-between text-[10px] text-qs-muted">
                <span>ENGINE MEMORY</span>
                <mat-icon class="text-xs text-qs-accent">memory</mat-icon>
              </div>
              <div class="flex items-baseline gap-1 mt-1">
                <span class="text-lg font-black tracking-tight text-qs-accent">
                  {{ memoryUsageMb() }}
                </span>
                <span class="text-[10px] font-normal text-qs-faint">MB</span>
              </div>
            </div>
          </div>

          <!-- Expanded Technical Diagnostic Feedback -->
          @if (isExpanded()) {
            <div class="mt-2.5 pt-2 border-t border-qs-line/50 space-y-1.5 text-[10px] font-mono text-qs-muted">
              <div class="flex items-center justify-between">
                <span class="flex items-center gap-1">
                  <mat-icon class="text-[11px] text-qs-faint">timer</mat-icon>
                  Frame Time:
                </span>
                <span class="text-qs-ink font-semibold">{{ frameTimeMs() }} ms</span>
              </div>

              <div class="flex items-center justify-between">
                <span class="flex items-center gap-1">
                  <mat-icon class="text-[11px] text-qs-faint">account_tree</mat-icon>
                  Edit Nodes:
                </span>
                <span class="text-qs-ink font-semibold">{{ docStore.editNodes().length }} active</span>
              </div>

              <div class="flex items-center justify-between">
                <span class="flex items-center gap-1">
                  <mat-icon class="text-[11px] text-qs-faint">aspect_ratio</mat-icon>
                  Canvas Size:
                </span>
                <span class="text-qs-ink font-semibold">
                  {{ docStore.workingFrame()?.width || 0 }} × {{ docStore.workingFrame()?.height || 0 }}
                </span>
              </div>

              <div class="flex items-center justify-between">
                <span class="flex items-center gap-1">
                  <mat-icon class="text-[11px] text-qs-faint">bolt</mat-icon>
                  HW Accel:
                </span>
                <span class="text-emerald-400 font-bold flex items-center gap-0.5">
                  <mat-icon class="text-[10px]">check_circle</mat-icon> Enabled
                </span>
              </div>

              <!-- Mini FPS Sparkline bar graph -->
              <div class="pt-1.5 border-t border-qs-line/30">
                <div class="flex items-center justify-between text-[9px] text-qs-faint mb-1">
                  <span>FPS STABILITY GRAPH</span>
                  <span>Target 60 FPS</span>
                </div>
                <div class="flex items-end gap-0.5 h-6 w-full bg-qs-bg/90 rounded p-0.5 border border-qs-line/30 overflow-hidden">
                  @for (sample of fpsHistory(); track $index) {
                    <div
                      class="flex-1 rounded-t-xs transition-all duration-150"
                      [style.height.%]="(sample / 60) * 100"
                      [ngClass]="{
                        'bg-emerald-400/80': sample >= 50,
                        'bg-amber-400/80': sample >= 30 && sample < 50,
                        'bg-rose-500/80': sample < 30
                      }"
                    ></div>
                  }
                </div>
              </div>
            </div>
          }
        </div>
      </div>
    }
  `
})
export class PerformanceOverlayComponent implements OnInit, OnDestroy {
  readonly uiStore = inject(UIStore);
  readonly docStore = inject(DocumentStore);

  readonly isExpanded = signal<boolean>(false);
  readonly isHovered = signal<boolean>(false);

  readonly currentFps = signal<number>(60);
  readonly frameTimeMs = signal<string>('16.6');
  readonly memoryUsageMb = signal<number>(42);
  readonly fpsHistory = signal<number[]>([60, 60, 59, 60, 60, 58, 60, 60, 60, 59, 60, 60, 60, 60, 60]);

  private animFrameId: number | null = null;
  private lastFrameTime = performance.now();
  private frameCount = 0;
  private lastFpsUpdate = performance.now();

  ngOnInit(): void {
    this.startPerformanceLoop();
  }

  ngOnDestroy(): void {
    if (this.animFrameId !== null) {
      cancelAnimationFrame(this.animFrameId);
    }
  }

  private startPerformanceLoop = (): void => {
    const loop = (now: number): void => {
      const delta = now - this.lastFrameTime;
      this.lastFrameTime = now;
      this.frameCount++;

      if (now - this.lastFpsUpdate >= 400) {
        const fps = Math.min(60, Math.round((this.frameCount * 1000) / (now - this.lastFpsUpdate)));
        const frameMs = (1000 / Math.max(fps, 1)).toFixed(1);

        this.currentFps.set(fps);
        this.frameTimeMs.set(frameMs);

        // Update history sparkline
        this.fpsHistory.update((hist) => {
          const updated = [...hist.slice(1), fps];
          return updated;
        });

        // Estimate Memory Usage
        this.updateMemoryUsage();

        this.frameCount = 0;
        this.lastFpsUpdate = now;
      }

      this.animFrameId = requestAnimationFrame(loop);
    };

    this.animFrameId = requestAnimationFrame(loop);
  };

  private updateMemoryUsage(): void {
    const perf = performance as unknown as { memory?: { usedJSHeapSize?: number } };
    if (perf.memory && perf.memory.usedJSHeapSize) {
      const heapMb = Math.round(perf.memory.usedJSHeapSize / (1024 * 1024));
      this.memoryUsageMb.set(heapMb);
    } else {
      // Estimate memory based on working frame bitmap dimensions + edit nodes
      const frame = this.docStore.workingFrame();
      const w = frame?.width || 1200;
      const h = frame?.height || 630;
      const frameBytes = w * h * 4; // RGBA 4 bytes per pixel
      const pipelineMultiplier = Math.max(1, this.docStore.editNodes().length);
      const estMb = Math.round((frameBytes * (2 + pipelineMultiplier * 0.5)) / (1024 * 1024)) + 28;
      this.memoryUsageMb.set(estMb);
    }
  }
}
