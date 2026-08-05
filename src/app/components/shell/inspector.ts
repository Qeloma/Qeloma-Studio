import { Component, ChangeDetectionStrategy, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { UIStore } from '../../services/ui-store';
import { DocumentStore } from '../../services/document-store';
import { capabilityRegistry } from '../../../core/registry';
import { SchemaFormComponent } from '../inspector/schema-form';
import { LayerManagerComponent } from '../inspector/layer-manager';
import { estimateOutputSize } from '../../../capabilities/convert';
import { computeMatteQuality } from '../../../capabilities/bg-remove';
import { formatTimecode } from '../../../core/timeline';
import { TooltipDirective } from '../../directives/tooltip.directive';

@Component({
  selector: 'app-inspector',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, SchemaFormComponent, LayerManagerComponent, TooltipDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <aside
      class="w-[300px] bg-qs-panel border-l border-qs-line flex flex-col h-full select-none shrink-0 z-20 transition-all duration-200 animate-qs-drawer-right"
      [class.hidden]="uiStore.inspectorCollapsed()"
    >
      @if (docStore.hasProject()) {
        <!-- Layer Manager Composition Panel -->
        <app-layer-manager />

        @if (activeCapability()) {
          <!-- Panel Header -->
          <div class="p-3 border-b border-qs-line flex items-center justify-between bg-qs-panel">
          <div class="flex items-center gap-2">
            <h3 class="text-xs font-semibold uppercase tracking-wider text-qs-ink">
              {{ activeCapability()?.label }}
            </h3>
            @if (activeNode()) {
              <span class="w-2 h-2 rounded-full" [ngClass]="activeNode()?.enabled ? 'bg-qs-ok' : 'bg-qs-faint'"></span>
            }
          </div>

          <div class="flex items-center gap-1">
            <!-- Reset Button -->
            <button
              type="button"
              (click)="resetParams()"
              class="p-1 rounded text-qs-muted hover:text-qs-ink hover:bg-qs-bg transition-colors qs-btn-spring"
              appTooltip="Reset parameters to defaults"
              tooltipPosition="left"
            >
              <mat-icon class="text-sm">restart_alt</mat-icon>
            </button>

            <!-- Node Enable/Disable Toggle -->
            @if (activeNode()) {
              <button
                type="button"
                (click)="toggleNode()"
                class="p-1 rounded text-qs-muted hover:text-qs-ink hover:bg-qs-bg transition-colors qs-btn-spring"
                [ngClass]="{ 'text-qs-accent': activeNode()?.enabled }"
                [appTooltip]="activeNode()?.enabled ? 'Disable effect node' : 'Enable effect node'"
                tooltipPosition="left"
              >
                <mat-icon class="text-sm">
                  {{ activeNode()?.enabled ? 'visibility' : 'visibility_off' }}
                </mat-icon>
              </button>
            }
          </div>
        </div>

        <!-- Panel Body with SchemaForm or Processing Skeleton Loader -->
        <div class="flex-1 overflow-y-auto p-4 space-y-5">
          @if (uiStore.isProcessing()) {
            <!-- Animated Parameter Skeleton Loader -->
            <div class="space-y-4 animate-pulse">
              <div class="h-4 bg-qs-line/40 rounded w-1/3"></div>
              <div class="p-3 rounded-xl bg-qs-bg/60 border border-qs-line space-y-3">
                <div class="h-3 bg-qs-line/50 rounded w-1/2"></div>
                <div class="h-8 bg-qs-line/30 rounded-lg w-full"></div>
              </div>

              <div class="space-y-3 pt-2">
                <div class="flex justify-between items-center">
                  <div class="h-3 bg-qs-line/40 rounded w-1/4"></div>
                  <div class="h-3 bg-qs-line/40 rounded w-1/6"></div>
                </div>
                <div class="h-2 bg-qs-line/30 rounded-full w-full"></div>
              </div>

              <div class="space-y-3 pt-2">
                <div class="flex justify-between items-center">
                  <div class="h-3 bg-qs-line/40 rounded w-1/3"></div>
                  <div class="h-3 bg-qs-line/40 rounded w-1/6"></div>
                </div>
                <div class="h-2 bg-qs-line/30 rounded-full w-full"></div>
              </div>

              <div class="h-10 bg-qs-line/30 rounded-xl w-full"></div>
            </div>
          } @else if (activeNode()) {
            <!-- Video Mode: "Applies to" Time Range Control -->
            @if (isVideoMode()) {
              <div class="p-3 rounded-xl bg-qs-bg border border-qs-line space-y-3">
                <div class="flex items-center justify-between text-xs">
                  <span class="font-semibold text-qs-muted uppercase tracking-wider">Applies To</span>
                  <span class="text-[10px] font-mono text-qs-accent">
                    {{ activeNode()?.range ? 'Time Span' : 'Whole Clip' }}
                  </span>
                </div>

                <div class="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    (click)="setNodeRange(undefined)"
                    class="py-1.5 px-2 rounded-lg border text-xs font-bold transition-all qs-btn-spring"
                    [ngClass]="{
                      'border-qs-accent bg-qs-accent-weak/50 text-qs-accent': !activeNode()?.range,
                      'border-qs-line bg-qs-panel text-qs-muted hover:text-qs-ink': activeNode()?.range
                    }"
                  >
                    Whole Clip
                  </button>

                  <button
                    type="button"
                    (click)="setToCurrentTrimRange()"
                    class="py-1.5 px-2 rounded-lg border text-xs font-bold transition-all qs-btn-spring"
                    [ngClass]="{
                      'border-qs-accent bg-qs-accent-weak/50 text-qs-accent': activeNode()?.range,
                      'border-qs-line bg-qs-panel text-qs-muted hover:text-qs-ink': !activeNode()?.range
                    }"
                  >
                    Time Range
                  </button>
                </div>

                @if (activeNode()?.range) {
                  <div class="pt-2 border-t border-qs-line/60 space-y-2">
                    <div class="flex items-center justify-between text-[11px] font-mono text-qs-muted">
                      <span>Range:</span>
                      <span class="text-qs-ink">
                        {{ formatTime(activeNode()!.range!.fromMs) }} – {{ formatTime(activeNode()!.range!.toMs) }}
                      </span>
                    </div>

                    <button
                      type="button"
                      (click)="setToCurrentTrimRange()"
                      class="w-full py-1 bg-qs-panel hover:bg-qs-panel-2 border border-qs-line rounded text-[11px] font-medium text-qs-muted hover:text-qs-ink transition-colors flex items-center justify-center gap-1 qs-btn-spring"
                    >
                      <mat-icon class="text-xs text-qs-accent">content_cut</mat-icon>
                      <span>Bind to Current In/Out Trim</span>
                    </button>
                  </div>
                }
              </div>
            }

            <!-- Capability Schema Parameters Form -->
            <app-schema-form
              [schema]="activeCapability()!.paramsSchema"
              [values]="activeNode()!.params"
              (valuesChange)="onParamsChange($event)"
            />

            <!-- Special Tool Readouts -->
            @if (uiStore.activeTool() === 'bg-remove') {
              <div class="p-3 rounded-xl bg-qs-bg border border-qs-line flex items-center justify-between">
                <span class="text-xs text-qs-muted">Matte Precision:</span>
                <span class="font-mono text-xs font-semibold text-qs-ok">
                  {{ matteQuality().label }}
                </span>
              </div>
            }

            @if (uiStore.activeTool() === 'convert') {
              <div class="p-3 rounded-xl bg-qs-bg border border-qs-line flex items-center justify-between">
                <span class="text-xs text-qs-muted">Est. Output Size:</span>
                <span class="font-mono text-xs font-semibold text-qs-accent">
                  {{ estimatedSize() }}
                </span>
              </div>
            }

            <!-- Cloud Boost Affordance (Phase 2 Local Engine Active) -->
            <div class="pt-4 border-t border-qs-line/60">
              <button
                type="button"
                disabled
                class="w-full flex items-center justify-center gap-2 p-2.5 rounded-xl border border-qs-line bg-qs-bg text-qs-faint cursor-not-allowed opacity-60 text-xs font-medium"
              >
                <mat-icon class="text-sm text-qs-warn">bolt</mat-icon>
                <span>Local Engine Active</span>
                <span class="text-[9px] px-1.5 py-0.5 rounded bg-qs-ok/20 text-qs-ok font-mono">Zero-Cost</span>
              </button>
            </div>
          }
        </div>
        } @else {
          <!-- Select layer hint -->
          <div class="p-4 text-center text-xs text-qs-faint">
            Click a layer above or select a tool on the left to edit parameters.
          </div>
        }
      } @else {
        <!-- Empty State -->
        <div class="flex-1 flex flex-col items-center justify-center p-6 text-center text-qs-muted">
          <div class="w-12 h-12 rounded-2xl bg-qs-bg border border-qs-line flex items-center justify-center text-qs-faint mb-3">
            <mat-icon class="text-2xl">auto_fix_high</mat-icon>
          </div>
          <h4 class="text-xs font-semibold uppercase tracking-wider text-qs-ink mb-1">Inspector</h4>
          <p class="text-xs text-qs-muted max-w-[200px] leading-relaxed">
            Select an editing tool from the left rail to view and adjust parameters.
          </p>
        </div>
      }
    </aside>
  `
})
export class InspectorComponent {
  readonly uiStore = inject(UIStore);
  readonly docStore = inject(DocumentStore);

  readonly activeCapability = computed(() => {
    const toolId = this.uiStore.activeTool();
    if (toolId === 'select') return null;
    return capabilityRegistry.get(toolId);
  });

  readonly activeNode = computed(() => {
    const cap = this.activeCapability();
    if (!cap) return null;
    return this.docStore.editNodes().find((n) => n.capabilityId === cap.id) || null;
  });

  readonly isVideoMode = computed(() => {
    return this.uiStore.mode() === 'video' || this.docStore.currentProject()?.kind === 'video';
  });

  readonly matteQuality = computed(() => computeMatteQuality());

  readonly estimatedSize = computed(() => {
    const node = this.activeNode();
    const orig = this.docStore.originalFrame();
    if (!node || !orig) return '~0 KB';
    const fmt = (node.params['format'] as 'PNG' | 'JPEG' | 'WebP') || 'PNG';
    const qual = (node.params['quality'] as number) || 90;
    return estimateOutputSize(orig.width, orig.height, fmt, qual);
  });

  formatTime(ms: number): string {
    return formatTimecode(ms);
  }

  setNodeRange(range?: { fromMs: number; toMs: number }): void {
    const node = this.activeNode();
    if (node) {
      this.docStore.updateNodeRange(node.id, range);
    }
  }

  setToCurrentTrimRange(): void {
    const node = this.activeNode();
    const t = this.docStore.timeline();
    if (node && t) {
      this.docStore.updateNodeRange(node.id, { fromMs: t.inMs, toMs: t.outMs });
    }
  }

  onParamsChange(newParams: Record<string, unknown>): void {
    const node = this.activeNode();
    if (node) {
      this.docStore.updateNodeParams(node.id, newParams);
    }
  }

  toggleNode(): void {
    const node = this.activeNode();
    if (node) {
      this.docStore.toggleNode(node.id);
    }
  }

  resetParams(): void {
    const node = this.activeNode();
    if (node) {
      this.docStore.resetNodeParams(node.id);
    }
  }
}
