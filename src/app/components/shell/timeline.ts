import { Component, ChangeDetectionStrategy, inject, HostListener, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { UIStore } from '../../services/ui-store';
import { DocumentStore } from '../../services/document-store';
import { formatTimecode } from '../../../core/timeline';

export interface TimelineRangeSpan {
  id: string;
  label: string;
  startPct: number;
  widthPct: number;
}

@Component({
  selector: 'app-timeline',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (uiStore.mode() === 'video' || docStore.currentProject()?.kind === 'video') {
      <div class="h-44 bg-qs-panel border-t border-qs-line flex flex-col justify-between p-2.5 select-none shrink-0 z-20 transition-all duration-200 animate-qs-slide-up">
        <!-- Transport Controls & Timecode Header -->
        <div class="flex items-center justify-between text-xs border-b border-qs-line/60 pb-2">
          <!-- Left Transport Controls -->
          <div class="flex items-center gap-2">
            <button
              type="button"
              (click)="docStore.togglePlayback()"
              class="w-8 h-8 rounded-lg bg-qs-accent text-white flex items-center justify-center shadow-md hover:brightness-110 active:scale-95 transition-all"
              [title]="docStore.isPlaying() ? 'Pause (Space)' : 'Play (Space)'"
            >
              <mat-icon class="text-lg">{{ docStore.isPlaying() ? 'pause' : 'play_arrow' }}</mat-icon>
            </button>

            <button
              type="button"
              (click)="docStore.stepFrames(-1)"
              class="w-7 h-7 rounded-lg bg-qs-bg hover:bg-qs-panel-2 border border-qs-line flex items-center justify-center text-qs-muted hover:text-qs-ink transition-colors"
              title="Step Backward 1 Frame (←)"
            >
              <mat-icon class="text-sm">skip_previous</mat-icon>
            </button>

            <button
              type="button"
              (click)="docStore.stepFrames(1)"
              class="w-7 h-7 rounded-lg bg-qs-bg hover:bg-qs-panel-2 border border-qs-line flex items-center justify-center text-qs-muted hover:text-qs-ink transition-colors"
              title="Step Forward 1 Frame (→)"
            >
              <mat-icon class="text-sm">skip_next</mat-icon>
            </button>

            <div class="h-4 w-px bg-qs-line mx-1"></div>

            <button
              type="button"
              (click)="docStore.setInPoint()"
              class="px-2 py-1 rounded bg-qs-bg hover:bg-qs-panel-2 border border-qs-line text-[11px] font-mono text-qs-muted hover:text-qs-accent transition-colors flex items-center gap-1"
              title="Set In Point at Playhead (I)"
            >
              <span class="font-bold">I</span>
              <span class="text-[10px] opacity-70">IN</span>
            </button>

            <button
              type="button"
              (click)="docStore.setOutPoint()"
              class="px-2 py-1 rounded bg-qs-bg hover:bg-qs-panel-2 border border-qs-line text-[11px] font-mono text-qs-muted hover:text-qs-accent transition-colors flex items-center gap-1"
              title="Set Out Point at Playhead (O)"
            >
              <span class="font-bold">O</span>
              <span class="text-[10px] opacity-70">OUT</span>
            </button>

            <!-- Timecode Readout -->
            <div class="ml-2 font-mono text-xs text-qs-ink bg-qs-bg px-2.5 py-1 rounded border border-qs-line/80 flex items-center gap-1.5">
              <span class="text-qs-accent font-bold">{{ currentTimecode }}</span>
              <span class="text-qs-faint">/</span>
              <span class="text-qs-muted">{{ durationTimecode }}</span>
            </div>
          </div>

          <!-- Right Status & Audio Controls -->
          <div class="flex items-center gap-3">
            <button
              type="button"
              (click)="showAudioLane.set(!showAudioLane())"
              class="px-2.5 py-1 rounded text-[11px] font-semibold border flex items-center gap-1.5 transition-all"
              [ngClass]="{
                'bg-qs-accent-weak/50 border-qs-accent text-qs-accent': showAudioLane(),
                'bg-qs-bg border-qs-line text-qs-muted hover:text-qs-ink': !showAudioLane()
              }"
            >
              <mat-icon class="text-sm">graphic_eq</mat-icon>
              <span>Audio Lane</span>
            </button>

            <div class="flex items-center bg-qs-bg rounded-lg border border-qs-line p-0.5 text-[11px]">
              <button
                type="button"
                (click)="docStore.setAudioMode('keep')"
                class="px-2 py-0.5 rounded font-medium transition-colors"
                [ngClass]="{ 'bg-qs-accent text-white': audioMode === 'keep', 'text-qs-faint hover:text-qs-ink': audioMode !== 'keep' }"
              >
                Keep
              </button>
              <button
                type="button"
                (click)="docStore.setAudioMode('mute')"
                class="px-2 py-0.5 rounded font-medium transition-colors"
                [ngClass]="{ 'bg-qs-accent text-white': audioMode === 'mute', 'text-qs-faint hover:text-qs-ink': audioMode !== 'mute' }"
              >
                Mute
              </button>
            </div>

            <!-- Zoom Controls -->
            <div class="flex items-center gap-1 bg-qs-bg rounded-lg border border-qs-line px-1.5 py-0.5">
              <button (click)="zoomOut()" class="text-qs-muted hover:text-qs-ink px-1 text-xs">-</button>
              <span class="text-[10px] font-mono text-qs-faint px-1">{{ zoomLevel() }}x</span>
              <button (click)="zoomIn()" class="text-qs-muted hover:text-qs-ink px-1 text-xs">+</button>
            </div>
          </div>
        </div>

        <!-- Interactive Track Viewport Surface -->
        <div
          class="flex-1 my-1.5 rounded-xl bg-qs-bg border border-qs-line relative overflow-hidden flex flex-col justify-between cursor-pointer select-none"
          (mousedown)="onTrackMouseDown($event)"
          #trackSurface
        >
          <!-- Ruler & Time Markers -->
          <div class="h-5 bg-qs-panel-2 border-b border-qs-line/60 flex items-center justify-between px-2 text-[9px] font-mono text-qs-faint">
            <span>00:00:00</span>
            <span>{{ formatMs(durationMs * 0.25) }}</span>
            <span>{{ formatMs(durationMs * 0.5) }}</span>
            <span>{{ formatMs(durationMs * 0.75) }}</span>
            <span>{{ formatMs(durationMs) }}</span>
          </div>

          <!-- Video Clip Block with Filmstrip -->
          <div class="flex-1 relative flex items-center mx-2 my-1 bg-qs-panel border border-qs-line/80 rounded-lg overflow-hidden">
            <!-- Filmstrip Thumbnails -->
            <div class="absolute inset-0 flex items-center opacity-70 pointer-events-none overflow-hidden">
              @for (thumb of docStore.filmstrip(); track $index) {
                <img [src]="thumb" class="h-full object-cover shrink-0 border-r border-black/20" alt="filmstrip frame" />
              } @empty {
                <div class="w-full h-full bg-qs-accent-weak/20 animate-pulse flex items-center justify-center text-[10px] text-qs-faint font-mono">
                  Rendering lazy filmstrip...
                </div>
              }
            </div>

            <!-- Dimmed Excluded Region Outside In/Out Trim -->
            <div
              class="absolute top-0 bottom-0 left-0 bg-black/60 backdrop-blur-[1px] pointer-events-none"
              [style.width.%]="inPercent"
            ></div>
            <div
              class="absolute top-0 bottom-0 right-0 bg-black/60 backdrop-blur-[1px] pointer-events-none"
              [style.width.%]="100 - outPercent"
            ></div>

            <!-- In / Out Trim Markers & Active Range Border -->
            <div
              class="absolute top-0 bottom-0 border-l-2 border-qs-accent bg-qs-accent/20 z-10 pointer-events-none"
              [style.left.%]="inPercent"
              [style.width.%]="outPercent - inPercent"
            >
              <div class="absolute top-0 -left-1.5 w-3 h-3 bg-qs-accent rounded-br text-[8px] font-bold text-white flex items-center justify-center shadow">
                I
              </div>
              <div class="absolute bottom-0 -right-1.5 w-3 h-3 bg-qs-accent rounded-tl text-[8px] font-bold text-white flex items-center justify-center shadow">
                O
              </div>
            </div>

            <!-- Per-Range Edit Nodes Underlays -->
            @for (rangeSpan of rangeSpans; track rangeSpan.id) {
              <div
                class="absolute bottom-0 h-1.5 rounded-full bg-qs-accent z-10 shadow-sm opacity-90"
                [style.left.%]="rangeSpan.startPct"
                [style.width.%]="rangeSpan.widthPct"
                [title]="rangeSpan.label"
              ></div>
            }
          </div>

          <!-- Optional Collapsible Audio Waveform Lane -->
          @if (showAudioLane()) {
            <div class="h-6 bg-qs-panel-2 border-t border-qs-line px-2 flex items-center gap-0.5 overflow-hidden">
              @for (bar of docStore.audioWaveform(); track $index) {
                <div
                  class="flex-1 bg-qs-accent/60 rounded-full transition-all"
                  [style.height.%]="bar * 100"
                ></div>
              }
            </div>
          }

          <!-- Playhead Needle -->
          <div
            class="absolute top-0 bottom-0 w-0.5 bg-red-500 z-30 pointer-events-none transition-transform duration-75"
            [style.left.%]="playheadPercent"
          >
            <div class="w-3 h-3 bg-red-500 rounded-full -translate-x-1.25 -top-1 absolute shadow-md border border-white"></div>
          </div>
        </div>
      </div>
    }
  `
})
export class TimelineComponent {
  readonly uiStore = inject(UIStore);
  readonly docStore = inject(DocumentStore);

  readonly showAudioLane = signal(true);
  readonly zoomLevel = signal(1);

  get durationMs(): number {
    return this.docStore.timeline()?.durationMs || 10000;
  }

  get playheadMs(): number {
    return this.docStore.timeline()?.playheadMs || 0;
  }

  get inMs(): number {
    return this.docStore.timeline()?.inMs || 0;
  }

  get outMs(): number {
    return this.docStore.timeline()?.outMs || this.durationMs;
  }

  get audioMode(): string {
    return this.docStore.timeline()?.audio.mode || 'keep';
  }

  get currentTimecode(): string {
    return formatTimecode(this.playheadMs, this.docStore.timeline()?.fps || 30);
  }

  get durationTimecode(): string {
    return formatTimecode(this.durationMs, this.docStore.timeline()?.fps || 30);
  }

  get playheadPercent(): number {
    if (!this.durationMs) return 0;
    return Math.min(100, Math.max(0, (this.playheadMs / this.durationMs) * 100));
  }

  get inPercent(): number {
    if (!this.durationMs) return 0;
    return Math.min(100, Math.max(0, (this.inMs / this.durationMs) * 100));
  }

  get outPercent(): number {
    if (!this.durationMs) return 100;
    return Math.min(100, Math.max(0, (this.outMs / this.durationMs) * 100));
  }

  get rangeSpans(): TimelineRangeSpan[] {
    const nodes = this.docStore.editNodes();
    const spans: TimelineRangeSpan[] = [];

    for (const node of nodes) {
      if (node.enabled && node.range && this.durationMs > 0) {
        const startPct = (node.range.fromMs / this.durationMs) * 100;
        const endPct = (node.range.toMs / this.durationMs) * 100;
        spans.push({
          id: node.id,
          label: `${node.capabilityId} (${formatTimecode(node.range.fromMs)} - ${formatTimecode(node.range.toMs)})`,
          startPct,
          widthPct: Math.max(1, endPct - startPct),
        });
      }
    }

    return spans;
  }

  formatMs(ms: number): string {
    return formatTimecode(ms).slice(3, 8); // MM:SS
  }

  zoomIn(): void {
    this.zoomLevel.set(Math.min(4, this.zoomLevel() + 0.5));
  }

  zoomOut(): void {
    this.zoomLevel.set(Math.max(1, this.zoomLevel() - 0.5));
  }

  onTrackMouseDown(event: MouseEvent): void {
    const target = event.currentTarget as HTMLElement;
    const rect = target.getBoundingClientRect();
    const clickX = event.clientX - rect.left;
    const pct = Math.max(0, Math.min(1, clickX / rect.width));

    const targetMs = pct * this.durationMs;
    this.docStore.seekTo(targetMs);
  }

  @HostListener('window:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    if (this.uiStore.mode() !== 'video' && this.docStore.currentProject()?.kind !== 'video') {
      return;
    }

    // Ignore keyboard shortcuts if focus is inside input elements
    const activeEl = document.activeElement;
    if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || activeEl.tagName === 'SELECT')) {
      return;
    }

    if (event.code === 'Space') {
      event.preventDefault();
      this.docStore.togglePlayback();
    } else if (event.code === 'ArrowLeft') {
      event.preventDefault();
      const count = event.shiftKey ? -30 : -1;
      this.docStore.stepFrames(count);
    } else if (event.code === 'ArrowRight') {
      event.preventDefault();
      const count = event.shiftKey ? 30 : 1;
      this.docStore.stepFrames(count);
    } else if (event.code === 'KeyI') {
      event.preventDefault();
      this.docStore.setInPoint();
    } else if (event.code === 'KeyO') {
      event.preventDefault();
      this.docStore.setOutPoint();
    } else if (event.code === 'Home') {
      event.preventDefault();
      this.docStore.seekTo(this.inMs);
    } else if (event.code === 'End') {
      event.preventDefault();
      this.docStore.seekTo(this.outMs);
    }
  }
}
