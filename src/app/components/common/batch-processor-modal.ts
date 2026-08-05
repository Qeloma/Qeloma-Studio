import { Component, ChangeDetectionStrategy, inject, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { BatchProcessorService } from '../../services/batch-processor';
import { TooltipDirective } from '../../directives/tooltip.directive';

@Component({
  selector: 'app-batch-processor-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, TooltipDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-qs-fade-in select-none">
      <div class="relative w-full max-w-4xl bg-qs-panel border border-qs-line rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <!-- Modal Header -->
        <div class="px-6 py-4 border-b border-qs-line flex items-center justify-between bg-qs-panel-2">
          <div class="flex items-center gap-3">
            <div class="w-9 h-9 rounded-xl bg-qs-accent/15 border border-qs-accent/30 flex items-center justify-center text-qs-accent">
              <mat-icon class="text-xl">queue_play_next</mat-icon>
            </div>
            <div>
              <h3 class="text-sm font-bold uppercase tracking-wider text-qs-ink">Batch Processing Queue</h3>
              <p class="text-xs text-qs-muted">Process multiple media assets sequentially with zero UI blocking.</p>
            </div>
          </div>

          <button
            type="button"
            (click)="closeModal.emit()"
            class="p-1.5 rounded-lg text-qs-muted hover:text-qs-ink hover:bg-qs-bg transition-colors"
          >
            <mat-icon class="text-lg">close</mat-icon>
          </button>
        </div>

        <!-- Modal Content Body -->
        <div class="flex-1 overflow-y-auto p-6 space-y-6">
          <!-- Drop Area & Preset Bar -->
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <!-- Dropzone Area -->
            <div
              tabindex="0"
              class="md:col-span-2 border-2 border-dashed border-qs-line hover:border-qs-accent rounded-2xl p-6 bg-qs-bg/50 hover:bg-qs-accent-weak/20 transition-all flex flex-col items-center justify-center text-center group cursor-pointer focus:outline-none focus:ring-1 focus:ring-qs-accent"
              (click)="fileInput.click()"
              (keydown.enter)="fileInput.click()"
              (keydown.space)="fileInput.click()"
              (dragover)="$event.preventDefault()"
              (drop)="onDropFiles($event)"
            >
              <input
                #fileInput
                type="file"
                multiple
                accept="image/*,video/*"
                class="hidden"
                (change)="onFileSelected($event)"
              />
              <div class="w-12 h-12 rounded-2xl bg-qs-panel border border-qs-line flex items-center justify-center text-qs-accent group-hover:scale-110 transition-transform mb-3">
                <mat-icon class="text-2xl">file_upload</mat-icon>
              </div>
              <h4 class="text-xs font-bold text-qs-ink mb-1">Click or Drop Media Files Here</h4>
              <p class="text-[11px] text-qs-muted">Supports JPG, PNG, WEBP, MP4, WEBM (Select multiple files)</p>
            </div>

            <!-- Global Preset Selection Box -->
            <div class="p-4 rounded-2xl bg-qs-bg border border-qs-line flex flex-col justify-between">
              <div>
                <label for="batch-preset-select" class="text-xs font-bold uppercase tracking-wider text-qs-muted mb-2 block">
                  Global Preset Filter
                </label>
                <select
                  id="batch-preset-select"
                  [ngModel]="batchService.globalPresetId()"
                  (ngModelChange)="batchService.setGlobalPreset($event)"
                  class="w-full h-10 px-3 bg-qs-panel border border-qs-line rounded-xl text-xs font-semibold text-qs-ink focus:outline-none focus:border-qs-accent"
                >
                  @for (preset of batchService.presets; track preset.id) {
                    <option [value]="preset.id">{{ preset.name }}</option>
                  }
                </select>
                <p class="text-[11px] text-qs-faint mt-2 leading-relaxed">
                  {{ selectedPresetDesc }}
                </p>
              </div>

              <div class="pt-3 border-t border-qs-line/60 flex items-center justify-between text-xs text-qs-muted">
                <span>Items in Queue:</span>
                <span class="font-mono font-bold text-qs-accent">{{ batchService.totalCount() }}</span>
              </div>
            </div>
          </div>

          <!-- Overall Batch Progress Bar -->
          @if (batchService.totalCount() > 0) {
            <div class="p-4 rounded-2xl bg-qs-panel-2 border border-qs-line space-y-2">
              <div class="flex justify-between items-center text-xs font-mono">
                <span class="text-qs-muted font-bold">OVERALL QUEUE PROGRESS</span>
                <span class="text-qs-accent font-bold">
                  {{ batchService.completedCount() }} / {{ batchService.totalCount() }} Completed ({{ batchService.overallProgress() }}%)
                </span>
              </div>
              <div class="w-full bg-qs-line h-2 rounded-full overflow-hidden">
                <div
                  class="bg-qs-accent h-full transition-all duration-300"
                  [style.width.%]="batchService.overallProgress()"
                ></div>
              </div>
            </div>
          }

          <!-- Queue Items Table / List -->
          <div class="space-y-2">
            <div class="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-qs-muted px-1">
              <span>Queued Media Assets</span>
              @if (batchService.totalCount() > 0) {
                <button
                  type="button"
                  (click)="batchService.clearQueue()"
                  class="text-[11px] text-qs-faint hover:text-qs-danger transition-colors"
                >
                  Clear Queue
                </button>
              }
            </div>

            <div class="space-y-2 max-h-72 overflow-y-auto pr-1">
              @for (item of batchService.items(); track item.id) {
                <div class="p-3 rounded-xl border bg-qs-bg/80 border-qs-line flex items-center justify-between gap-4">
                  <!-- File Icon & Details -->
                  <div class="flex items-center gap-3 min-w-0 flex-1">
                    <div class="w-10 h-10 rounded-xl bg-qs-panel border border-qs-line flex items-center justify-center shrink-0 text-qs-accent">
                      <mat-icon class="text-lg">
                        {{ item.kind === 'photo' ? 'image' : 'movie' }}
                      </mat-icon>
                    </div>

                    <div class="min-w-0 flex-1">
                      <div class="flex items-center gap-2">
                        <span class="text-xs font-bold text-qs-ink truncate">{{ item.name }}</span>
                        <span class="px-1.5 py-0.2 rounded text-[9px] font-mono uppercase bg-qs-panel border border-qs-line text-qs-faint">
                          {{ formatBytes(item.sizeBytes) }}
                        </span>
                      </div>

                      <div class="flex items-center gap-3 mt-1 text-[11px]">
                        <!-- Per-item Preset selector -->
                        <select
                          [ngModel]="item.presetId"
                          [disabled]="item.status !== 'queued'"
                          (ngModelChange)="batchService.setItemPreset(item.id, $event)"
                          class="bg-qs-panel border border-qs-line rounded px-1.5 py-0.5 text-[10px] font-mono text-qs-muted focus:outline-none"
                        >
                          @for (preset of batchService.presets; track preset.id) {
                            <option [value]="preset.id">{{ preset.name }}</option>
                          }
                        </select>

                        <!-- Progress indicator -->
                        <span class="font-mono text-qs-faint text-[10px]">
                          {{ item.progress }}%
                        </span>
                      </div>
                    </div>
                  </div>

                  <!-- Status Badge -->
                  <div class="shrink-0 flex items-center gap-3">
                    @if (item.status === 'queued') {
                      <span class="px-2 py-1 rounded-full text-[10px] font-mono uppercase font-bold bg-qs-panel text-qs-muted border border-qs-line">
                        Queued
                      </span>
                    } @else if (item.status === 'processing') {
                      <span class="px-2 py-1 rounded-full text-[10px] font-mono uppercase font-bold bg-qs-accent/20 text-qs-accent border border-qs-accent/30 animate-pulse flex items-center gap-1">
                        <mat-icon class="text-xs animate-spin">sync</mat-icon> Processing
                      </span>
                    } @else if (item.status === 'completed') {
                      <span class="px-2 py-1 rounded-full text-[10px] font-mono uppercase font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                        <mat-icon class="text-xs">check_circle</mat-icon> Done
                      </span>
                    } @else {
                      <span class="px-2 py-1 rounded-full text-[10px] font-mono uppercase font-bold bg-qs-danger/20 text-qs-danger border border-qs-danger/30">
                        Error
                      </span>
                    }

                    <!-- Item Actions: Download / Preview / Delete -->
                    <div class="flex items-center gap-1">
                      @if (item.outputUrl) {
                        <a
                          [href]="item.outputUrl"
                          [download]="'processed_' + item.name"
                          class="p-1.5 rounded-lg text-qs-accent hover:bg-qs-accent/15 transition-colors"
                          appTooltip="Download processed file"
                          tooltipPosition="top"
                        >
                          <mat-icon class="text-base">download</mat-icon>
                        </a>
                      }

                      <button
                        type="button"
                        [disabled]="item.status === 'processing'"
                        (click)="batchService.removeItem(item.id)"
                        class="p-1.5 rounded-lg text-qs-faint hover:text-qs-danger hover:bg-qs-danger/10 disabled:opacity-20 transition-colors"
                        appTooltip="Remove from queue"
                        tooltipPosition="top"
                      >
                        <mat-icon class="text-base">delete</mat-icon>
                      </button>
                    </div>
                  </div>
                </div>
              } @empty {
                <div class="py-10 text-center text-xs text-qs-faint border border-dashed border-qs-line rounded-2xl">
                  No items in queue. Upload images or videos above to begin batch processing.
                </div>
              }
            </div>
          </div>
        </div>

        <!-- Modal Footer Actions -->
        <div class="px-6 py-4 border-t border-qs-line bg-qs-panel-2 flex items-center justify-between gap-4">
          <button
            type="button"
            (click)="batchService.exportBatchZip()"
            [disabled]="batchService.completedCount() === 0"
            class="px-4 py-2 rounded-xl bg-qs-bg hover:bg-qs-panel border border-qs-line text-qs-ink font-semibold text-xs disabled:opacity-30 transition-colors flex items-center gap-2 qs-btn-spring"
          >
            <mat-icon class="text-base text-qs-accent">folder_zip</mat-icon>
            <span>Download ZIP ({{ batchService.completedCount() }})</span>
          </button>

          <div class="flex items-center gap-3">
            @if (batchService.isProcessing()) {
              <button
                type="button"
                (click)="batchService.pauseProcessing()"
                class="px-4 py-2 rounded-xl bg-qs-warn/20 text-qs-warn border border-qs-warn/30 font-semibold text-xs transition-colors flex items-center gap-2 qs-btn-spring"
              >
                <mat-icon class="text-base">pause</mat-icon>
                <span>Pause Batch</span>
              </button>
            } @else {
              <button
                type="button"
                [disabled]="batchService.totalCount() === 0"
                (click)="batchService.startBatchProcessing()"
                class="px-5 py-2.5 rounded-xl bg-qs-accent hover:brightness-110 text-white font-bold text-xs shadow-md disabled:opacity-30 transition-all flex items-center gap-2 qs-btn-spring"
              >
                <mat-icon class="text-base">play_arrow</mat-icon>
                <span>Start Batch Processing</span>
              </button>
            }
          </div>
        </div>
      </div>
    </div>
  `
})
export class BatchProcessorModalComponent {
  readonly batchService = inject(BatchProcessorService);
  @Output() closeModal = new EventEmitter<void>();

  get selectedPresetDesc(): string {
    const p = this.batchService.presets.find((pr) => pr.id === this.batchService.globalPresetId());
    return p ? p.description : '';
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.batchService.addFiles(input.files);
    }
  }

  onDropFiles(event: DragEvent): void {
    event.preventDefault();
    if (event.dataTransfer?.files && event.dataTransfer.files.length > 0) {
      this.batchService.addFiles(event.dataTransfer.files);
    }
  }

  formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
}
