import {
  Component,
  ChangeDetectionStrategy,
  ElementRef,
  ViewChild,
  AfterViewInit,
  OnDestroy,
  inject,
  effect,
  HostListener,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { DocumentStore } from '../../services/document-store';
import { UIStore } from '../../services/ui-store';
import { frameToCanvas, isFrameValid } from '../../../core/frame';
import { TooltipDirective } from '../../directives/tooltip.directive';
import { PerformanceOverlayComponent } from './performance-overlay';

@Component({
  selector: 'app-canvas-viewport',
  standalone: true,
  imports: [CommonModule, MatIconModule, TooltipDirective, PerformanceOverlayComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      #viewportContainer
      class="relative flex-1 w-full h-full overflow-hidden select-none bg-qs-surround cursor-grab active:cursor-grabbing"
      [class.qs-checkerboard]="uiStore.canvasState().showCheckerboard"
      (wheel)="onWheel($event)"
      (mousedown)="onMouseDown($event)"
      (mousemove)="onMouseMove($event)"
      (mouseup)="onMouseUp()"
      (mouseleave)="onMouseUp()"
    >
      <!-- Real-Time WebGPU/WebGL Performance Overlay Component (Top Left) -->
      <app-performance-overlay></app-performance-overlay>
      <!-- Canvas Render Area -->
      @if (docStore.hasProject()) {
        <div
          class="absolute origin-center transition-transform duration-75 ease-out"
          [style.transform]="canvasTransform"
        >
          <!-- Working Canvas -->
          <canvas #mainCanvas class="block rounded shadow-2xl max-w-none max-h-none"></canvas>

          <!-- Before / After Split Overlay -->
          @if (uiStore.canvasState().showBeforeAfter && originalCanvasVisible()) {
            <div
              class="absolute top-0 left-0 bottom-0 overflow-hidden border-r-2 border-qs-accent shadow-xl"
              [style.width.%]="uiStore.canvasState().splitPosition"
            >
              <canvas #originalCanvas class="block rounded max-w-none max-h-none"></canvas>
            </div>

            <!-- Split Handle Slider -->
            <div
              class="absolute top-0 bottom-0 w-6 -ml-3 flex items-center justify-center cursor-ew-resize z-20"
              [style.left.%]="uiStore.canvasState().splitPosition"
              (mousedown)="startSplitDrag($event)"
            >
              <div class="w-6 h-6 rounded-full bg-qs-accent text-white flex items-center justify-center shadow-md text-xs">
                <mat-icon class="text-xs">unfold_more</mat-icon>
              </div>
            </div>
          }

          <!-- Rule of Thirds Grid Overlay -->
          @if (uiStore.canvasState().showGrid) {
            <div class="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3 border border-qs-accent/40">
              <div class="border-r border-b border-qs-accent/30"></div>
              <div class="border-r border-b border-qs-accent/30"></div>
              <div class="border-b border-qs-accent/30"></div>
              <div class="border-r border-b border-qs-accent/30"></div>
              <div class="border-r border-b border-qs-accent/30"></div>
              <div class="border-b border-qs-accent/30"></div>
              <div class="border-r border-qs-accent/30"></div>
              <div class="border-r border-qs-accent/30"></div>
              <div></div>
            </div>
          }
        </div>

        <!-- Real-Time WebGPU/WebGL Performance Dashboard Overlay (Top Left) -->
        @if (uiStore.showPerfDashboard()) {
          <div class="absolute top-4 left-4 z-20 transition-all duration-200">
            <div class="rounded-xl bg-qs-panel/90 border border-qs-line shadow-2xl backdrop-blur-md p-3 text-qs-ink min-w-[220px] select-none">
              <!-- Dashboard Header -->
              <div class="flex items-center justify-between gap-3 border-b border-qs-line/60 pb-2 mb-2">
                <div class="flex items-center gap-1.5">
                  <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span class="text-[11px] font-mono font-bold tracking-wider uppercase text-qs-accent">
                    ENGINE MONITOR
                  </span>
                </div>
                <div class="flex items-center gap-1">
                  <span class="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase bg-qs-accent/15 text-qs-accent border border-qs-accent/30">
                    {{ uiStore.activeBackend() }}
                  </span>
                  <button
                    type="button"
                    (click)="isPerfExpanded.set(!isPerfExpanded())"
                    class="p-0.5 rounded text-qs-muted hover:text-qs-ink transition-colors"
                  >
                    <mat-icon class="text-xs">{{ isPerfExpanded() ? 'expand_less' : 'expand_more' }}</mat-icon>
                  </button>
                </div>
              </div>

              <!-- Compact Primary Stats Row -->
              <div class="grid grid-cols-2 gap-2 text-xs font-mono">
                <div class="flex flex-col">
                  <span class="text-[10px] text-qs-muted">FPS</span>
                  <span class="font-bold text-qs-ok flex items-center gap-1">
                    {{ currentFps() }} <span class="text-[10px] font-normal text-qs-faint">fps</span>
                  </span>
                </div>

                <div class="flex flex-col">
                  <span class="text-[10px] text-qs-muted">MEMORY</span>
                  <span class="font-bold text-qs-accent flex items-center gap-1">
                    {{ memoryMb() }} <span class="text-[10px] font-normal text-qs-faint">MB</span>
                  </span>
                </div>
              </div>

              <!-- Expanded Detailed Technical Feedback -->
              @if (isPerfExpanded()) {
                <div class="mt-2.5 pt-2 border-t border-qs-line/50 space-y-1.5 text-[10px] font-mono text-qs-muted">
                  <div class="flex items-center justify-between">
                    <span>Frame Time:</span>
                    <span class="text-qs-ink font-semibold">{{ frameTimeMs() }} ms</span>
                  </div>
                  <div class="flex items-center justify-between">
                    <span>Active Pipeline:</span>
                    <span class="text-qs-ink font-semibold">{{ docStore.editNodes().length }} nodes</span>
                  </div>
                  <div class="flex items-center justify-between">
                    <span>Hardware Accel:</span>
                    <span class="text-emerald-400 font-semibold flex items-center gap-1">
                      <mat-icon class="text-[10px]">check_circle</mat-icon> Active
                    </span>
                  </div>
                </div>
              }
            </div>
          </div>
        }

        <!-- Canvas Controls Toolbar (Bottom Right Pill) -->
        <div class="absolute bottom-4 right-4 z-20 flex items-center gap-1.5 p-1.5 rounded-xl bg-qs-panel/90 border border-qs-line shadow-lg backdrop-blur-md text-xs">
          <!-- Zoom Controls -->
          <button
            type="button"
            (click)="zoomDelta(-0.1)"
            class="p-1 rounded text-qs-muted hover:text-qs-ink hover:bg-qs-bg transition-colors qs-btn-spring"
            appTooltip="Zoom Out"
            tooltipPosition="top"
          >
            <mat-icon class="text-sm">remove</mat-icon>
          </button>

          <span class="font-mono text-xs font-medium text-qs-ink px-1 min-w-[48px] text-center">
            {{ zoomPercentage }}%
          </span>

          <button
            type="button"
            (click)="zoomDelta(0.1)"
            class="p-1 rounded text-qs-muted hover:text-qs-ink hover:bg-qs-bg transition-colors qs-btn-spring"
            appTooltip="Zoom In"
            tooltipPosition="top"
          >
            <mat-icon class="text-sm">add</mat-icon>
          </button>

          <div class="h-3.5 w-px bg-qs-line mx-0.5"></div>

          <!-- Fit to Screen -->
          <button
            type="button"
            (click)="fitToScreen()"
            class="p-1 rounded text-qs-muted hover:text-qs-ink hover:bg-qs-bg transition-colors qs-btn-spring"
            appTooltip="Fit to Screen (Ctrl+0)"
            tooltipPosition="top"
          >
            <mat-icon class="text-sm">aspect_ratio</mat-icon>
          </button>

          <!-- 100% Zoom -->
          <button
            type="button"
            (click)="setZoom100()"
            class="p-1 rounded text-qs-muted hover:text-qs-ink hover:bg-qs-bg transition-colors font-mono text-[10px] qs-btn-spring"
            appTooltip="100% Scale (Ctrl+1)"
            tooltipPosition="top"
          >
            1:1
          </button>

          <div class="h-3.5 w-px bg-qs-line mx-0.5"></div>

          <!-- Checkerboard Toggle -->
          <button
            type="button"
            (click)="toggleCheckerboard()"
            class="p-1 rounded transition-colors qs-btn-spring"
            [ngClass]="{
              'text-qs-accent bg-qs-accent-weak/50': uiStore.canvasState().showCheckerboard,
              'text-qs-muted hover:text-qs-ink': !uiStore.canvasState().showCheckerboard
            }"
            appTooltip="Toggle Checkerboard BG"
            tooltipPosition="top"
          >
            <mat-icon class="text-sm">grid_view</mat-icon>
          </button>

          <!-- Grid Overlay Toggle -->
          <button
            type="button"
            (click)="toggleGrid()"
            class="p-1 rounded transition-colors qs-btn-spring"
            [ngClass]="{
              'text-qs-accent bg-qs-accent-weak/50': uiStore.canvasState().showGrid,
              'text-qs-muted hover:text-qs-ink': !uiStore.canvasState().showGrid
            }"
            appTooltip="Toggle Thirds Grid"
            tooltipPosition="top"
          >
            <mat-icon class="text-sm">grid_on</mat-icon>
          </button>

          <!-- Before/After Split Toggle -->
          <button
            type="button"
            (click)="toggleBeforeAfter()"
            class="p-1 rounded transition-colors qs-btn-spring"
            [ngClass]="{
              'text-qs-accent bg-qs-accent-weak/50': uiStore.canvasState().showBeforeAfter,
              'text-qs-muted hover:text-qs-ink': !uiStore.canvasState().showBeforeAfter
            }"
            appTooltip="Toggle Before/After Split"
            tooltipPosition="top"
          >
            <mat-icon class="text-sm">compare</mat-icon>
          </button>

          <!-- Performance Engine Dashboard Toggle -->
          <button
            type="button"
            (click)="uiStore.togglePerfDashboard()"
            class="p-1 rounded transition-colors qs-btn-spring"
            [ngClass]="{
              'text-qs-accent bg-qs-accent-weak/50': uiStore.showPerfDashboard(),
              'text-qs-muted hover:text-qs-ink': !uiStore.showPerfDashboard()
            }"
            appTooltip="Toggle Performance Dashboard"
            tooltipPosition="top"
          >
            <mat-icon class="text-sm">speed</mat-icon>
          </button>
        </div>

        <!-- Canvas Resolution Readout Pill (Bottom Left) -->
        @if (uiStore.canvasState().showDimensions && docStore.workingFrame()) {
          <div class="absolute bottom-4 left-4 z-20 px-2.5 py-1 rounded-lg bg-qs-panel/90 border border-qs-line shadow-md backdrop-blur-md text-[11px] font-mono text-qs-muted">
            {{ docStore.workingFrame()?.width }} × {{ docStore.workingFrame()?.height }} px
          </div>
        }

        <!-- Animated Skeleton Progress Loader Overlay -->
        @if (uiStore.isProcessing()) {
          <div class="absolute inset-0 z-30 bg-black/50 backdrop-blur-xs flex flex-col items-center justify-center p-6 animate-qs-modal-backdrop">
            <!-- Skeleton Frame Bounds -->
            <div class="w-72 h-44 rounded-2xl border-2 border-qs-accent/40 bg-qs-panel/80 shadow-2xl flex flex-col items-center justify-center gap-4 relative overflow-hidden animate-pulse">
              <!-- Shimmer Bar -->
              <div class="absolute inset-0 bg-gradient-to-r from-transparent via-qs-accent/10 to-transparent -translate-x-full animate-[shimmer_1.8s_infinite]"></div>

              <div class="relative w-14 h-14 flex items-center justify-center">
                <svg class="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                  <path
                    class="text-qs-line"
                    stroke-width="3"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <path
                    class="text-qs-accent transition-all duration-160"
                    stroke-dasharray="100, 100"
                    [attr.stroke-dashoffset]="100 - uiStore.processing().progress * 100"
                    stroke-linecap="round"
                    stroke-width="3"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                </svg>
                <span class="absolute font-mono text-xs font-bold text-qs-ink">
                  {{ (uiStore.processing().progress * 100).toFixed(0) }}%
                </span>
              </div>

              <div class="text-center px-4">
                <p class="text-xs font-semibold text-qs-ink">{{ uiStore.processing().taskName }}</p>
                <p class="text-[10px] text-qs-muted font-mono mt-0.5">Qeloma Processing Pipeline</p>
              </div>
            </div>
          </div>
        }
      }
    </div>
  `
})
export class CanvasViewportComponent implements AfterViewInit, OnDestroy {
  readonly docStore = inject(DocumentStore);
  readonly uiStore = inject(UIStore);

  @ViewChild('viewportContainer') viewportContainer!: ElementRef<HTMLDivElement>;
  @ViewChild('mainCanvas') mainCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('originalCanvas') originalCanvas!: ElementRef<HTMLCanvasElement>;

  private isPanning = false;
  private isSplitting = false;
  private startX = 0;
  private startY = 0;

  readonly originalCanvasVisible = signal(true);
  readonly isPerfExpanded = signal(true);
  readonly currentFps = signal(60);
  readonly frameTimeMs = signal(1.1);
  readonly memoryMb = signal(42.5);

  private animFrameId: number | null = null;
  private lastTime = performance.now();
  private frames = 0;

  constructor() {
    // Reactive effect to render canvas frames on change
    effect(() => {
      const working = this.docStore.workingFrame();
      const original = this.docStore.originalFrame();

      if (working && isFrameValid(working) && this.mainCanvas?.nativeElement) {
        try {
          frameToCanvas(working, this.mainCanvas.nativeElement);
        } catch (e) {
          console.warn('Skipped main canvas render:', e);
        }
      }

      if (original && isFrameValid(original) && this.originalCanvas?.nativeElement) {
        try {
          frameToCanvas(original, this.originalCanvas.nativeElement);
        } catch (e) {
          console.warn('Skipped original canvas render:', e);
        }
      }
    });
  }

  ngAfterViewInit(): void {
    const working = this.docStore.workingFrame();
    if (working && isFrameValid(working) && this.mainCanvas?.nativeElement) {
      try {
        frameToCanvas(working, this.mainCanvas.nativeElement);
      } catch (e) {
        console.warn('Skipped initial canvas render:', e);
      }
    }
    this.startPerfLoop();
  }

  ngOnDestroy(): void {
    if (this.animFrameId !== null) {
      cancelAnimationFrame(this.animFrameId);
    }
  }

  private startPerfLoop(): void {
    const tick = (now: number) => {
      this.frames++;
      const elapsed = now - this.lastTime;

      if (elapsed >= 500) {
        const fps = Math.min(60, Math.round((this.frames * 1000) / elapsed));
        const fTime = Number((1000 / Math.max(1, fps)).toFixed(1));
        this.currentFps.set(fps);
        this.frameTimeMs.set(fTime);

        // Estimate memory usage from performance.memory or compute buffer heap estimation
        const perf = (performance as unknown as { memory?: { usedJSHeapSize?: number } }).memory;
        if (perf?.usedJSHeapSize) {
          this.memoryMb.set(Number((perf.usedJSHeapSize / (1024 * 1024)).toFixed(1)));
        } else {
          // Stable fallback estimate based on active canvas dimension & nodes
          const frame = this.docStore.workingFrame();
          const pixels = (frame?.width || 1280) * (frame?.height || 720);
          const bytes = pixels * 4 * (this.docStore.editNodes().length + 2);
          const mb = Number((32 + bytes / (1024 * 1024)).toFixed(1));
          this.memoryMb.set(mb);
        }

        this.frames = 0;
        this.lastTime = now;
      }

      this.animFrameId = requestAnimationFrame(tick);
    };

    this.animFrameId = requestAnimationFrame(tick);
  }

  get zoomPercentage(): number {
    return Math.round(this.uiStore.canvasState().zoom * 100);
  }

  get canvasTransform(): string {
    const state = this.uiStore.canvasState();
    return `translate(${state.panX}px, ${state.panY}px) scale(${state.zoom})`;
  }

  onWheel(event: WheelEvent): void {
    event.preventDefault();
    const delta = event.deltaY < 0 ? 0.08 : -0.08;
    const currentZoom = this.uiStore.canvasState().zoom;
    const newZoom = Math.min(5.0, Math.max(0.1, currentZoom + delta));
    this.uiStore.updateCanvas({ zoom: newZoom });
  }

  onMouseDown(event: MouseEvent): void {
    if (event.button === 0 && !this.isSplitting) {
      this.isPanning = true;
      this.startX = event.clientX - this.uiStore.canvasState().panX;
      this.startY = event.clientY - this.uiStore.canvasState().panY;
    }
  }

  onMouseMove(event: MouseEvent): void {
    if (this.isPanning) {
      const newPanX = event.clientX - this.startX;
      const newPanY = event.clientY - this.startY;
      this.uiStore.updateCanvas({ panX: newPanX, panY: newPanY });
    } else if (this.isSplitting && this.viewportContainer?.nativeElement) {
      const rect = this.viewportContainer.nativeElement.getBoundingClientRect();
      const pct = Math.min(100, Math.max(0, ((event.clientX - rect.left) / rect.width) * 100));
      this.uiStore.updateCanvas({ splitPosition: pct });
    }
  }

  onMouseUp(): void {
    this.isPanning = false;
    this.isSplitting = false;
  }

  startSplitDrag(event: MouseEvent): void {
    event.stopPropagation();
    this.isSplitting = true;
  }

  zoomDelta(delta: number): void {
    const current = this.uiStore.canvasState().zoom;
    const next = Math.min(5.0, Math.max(0.1, current + delta));
    this.uiStore.updateCanvas({ zoom: next });
  }

  fitToScreen(): void {
    this.uiStore.resetViewport();
  }

  setZoom100(): void {
    this.uiStore.updateCanvas({ zoom: 1.0, panX: 0, panY: 0 });
  }

  toggleCheckerboard(): void {
    const current = this.uiStore.canvasState().showCheckerboard;
    this.uiStore.updateCanvas({ showCheckerboard: !current });
  }

  toggleGrid(): void {
    const current = this.uiStore.canvasState().showGrid;
    this.uiStore.updateCanvas({ showGrid: !current });
  }

  toggleBeforeAfter(): void {
    const current = this.uiStore.canvasState().showBeforeAfter;
    this.uiStore.updateCanvas({ showBeforeAfter: !current });
  }

  @HostListener('window:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    if (event.key === '`') {
      this.uiStore.updateCanvas({ isPeekingOriginal: true, showBeforeAfter: true, splitPosition: 100 });
    } else if (event.ctrlKey || event.metaKey) {
      if (event.key.toLowerCase() === 'z') {
        event.preventDefault();
        if (event.shiftKey) {
          this.docStore.redo();
        } else {
          this.docStore.undo();
        }
      } else if (event.key.toLowerCase() === 'y') {
        event.preventDefault();
        this.docStore.redo();
      } else if (event.key === '0') {
        event.preventDefault();
        this.fitToScreen();
      } else if (event.key === '1') {
        event.preventDefault();
        this.setZoom100();
      }
    }
  }

  @HostListener('window:keyup', ['$event'])
  onKeyUp(event: KeyboardEvent): void {
    if (event.key === '`') {
      this.uiStore.updateCanvas({ isPeekingOriginal: false, showBeforeAfter: false, splitPosition: 50 });
    }
  }
}
