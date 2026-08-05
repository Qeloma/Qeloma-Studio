import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { DocumentStore } from '../../services/document-store';
import { UIStore, ToolId } from '../../services/ui-store';
import { capabilityRegistry } from '../../../core/registry';
import { TooltipDirective } from '../../directives/tooltip.directive';

@Component({
  selector: 'app-layer-manager',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, TooltipDirective],
  template: `
    <div class="border-b border-qs-line bg-qs-panel-2 p-3 space-y-3 select-none">
      <!-- Section Header -->
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-1.5">
          <mat-icon class="text-qs-accent text-sm">layers</mat-icon>
          <span class="text-xs font-bold uppercase tracking-wider text-qs-ink">
            Layer Composition
          </span>
          <span class="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-qs-bg text-qs-muted border border-qs-line font-semibold">
            {{ docStore.editNodes().length }}
          </span>
        </div>

        <!-- Add Layer / Capability Dropdown -->
        <div class="relative">
          <button
            type="button"
            (click)="showAddMenu.set(!showAddMenu())"
            class="px-2 py-1 rounded-lg bg-qs-accent hover:brightness-110 text-white font-bold text-[11px] flex items-center gap-1 shadow-xs transition-all qs-btn-spring"
            appTooltip="Add new effect or filter layer"
            tooltipPosition="left"
          >
            <mat-icon class="text-xs">add</mat-icon>
            <span>Add Layer</span>
          </button>

          <!-- Add Layer Menu Dropdown -->
          @if (showAddMenu()) {
            <div class="absolute right-0 top-full mt-1.5 w-48 bg-qs-panel border border-qs-line rounded-xl shadow-xl z-30 py-1.5 text-xs text-qs-ink animate-qs-fade-in">
              <div class="px-3 py-1 text-[10px] font-mono uppercase text-qs-faint border-b border-qs-line/60 mb-1">
                Select Capability
              </div>
              @for (cap of availableCapabilities; track cap.id) {
                <button
                  type="button"
                  (click)="addCapabilityLayer(cap.id)"
                  class="w-full px-3 py-1.5 flex items-center justify-between hover:bg-qs-accent-weak/50 hover:text-qs-accent transition-colors text-left"
                >
                  <span class="font-medium">{{ cap.label }}</span>
                  <mat-icon class="text-xs text-qs-faint">add_circle_outline</mat-icon>
                </button>
              }
            </div>
          }
        </div>
      </div>

      <!-- Layer Stack List -->
      <div class="space-y-1.5 max-h-56 overflow-y-auto pr-1 scrollbar-none">
        @for (node of docStore.editNodes(); track node.id; let idx = $index; let first = $first; let last = $last) {
          @let cap = getCap(node.capabilityId);
          @let isSelected = uiStore.activeTool() === node.capabilityId;

          <div
            class="group relative rounded-xl border p-2 flex items-center justify-between gap-2 transition-all duration-150"
            [ngClass]="{
              'border-qs-accent bg-qs-accent-weak/30 shadow-xs': isSelected,
              'border-qs-line bg-qs-bg/60 hover:border-qs-muted hover:bg-qs-bg': !isSelected,
              'opacity-50': !node.enabled
            }"
          >
            <!-- Left Info: Selection & Name -->
            <div
              tabindex="0"
              class="flex items-center gap-2 flex-1 min-w-0 cursor-pointer focus:outline-none"
              (click)="selectLayer(node.capabilityId)"
              (keydown.enter)="selectLayer(node.capabilityId)"
              (keydown.space)="selectLayer(node.capabilityId)"
            >
              <!-- Capability Icon / Reorder Handle -->
              <div class="w-6 h-6 rounded-lg bg-qs-panel border border-qs-line flex items-center justify-center shrink-0 text-qs-accent">
                <mat-icon class="text-xs">
                  {{ cap?.id === 'enhance' ? 'tune' : cap?.id === 'filters' ? 'auto_awesome' : cap?.id === 'crop' ? 'crop' : cap?.id === 'bg-remove' ? 'content_cut' : 'layers' }}
                </mat-icon>
              </div>

              <!-- Name & Status -->
              <div class="flex flex-col min-w-0 flex-1">
                <div class="flex items-center gap-1.5">
                  @if (editingNodeId() === node.id) {
                    <input
                      type="text"
                      [value]="node.customName || cap?.label || 'Layer'"
                      (blur)="finishRename(node.id, $event)"
                      (keydown.enter)="finishRename(node.id, $event)"
                      class="px-1 py-0.5 rounded bg-qs-panel border border-qs-accent text-xs font-semibold text-qs-ink w-full focus:outline-none"
                      #renameInput
                    />
                  } @else {
                    <span
                      class="text-xs font-bold text-qs-ink truncate hover:text-qs-accent"
                      (dblclick)="startRename(node.id)"
                      [appTooltip]="'Double click to rename'"
                      tooltipPosition="top"
                    >
                      {{ node.customName || cap?.label || 'Layer' }}
                    </span>
                  }

                  @if (node.locked) {
                    <mat-icon class="text-[11px] text-qs-warn" appTooltip="Locked Layer">lock</mat-icon>
                  }
                </div>

                <div class="flex items-center gap-2 text-[10px] font-mono text-qs-faint">
                  <span>#{{ idx + 1 }}</span>
                  <span>{{ node.enabled ? 'Active' : 'Disabled' }}</span>
                  @if (node.range) {
                    <span class="text-qs-accent">Trimmed</span>
                  }
                </div>
              </div>
            </div>

            <!-- Right Controls: Reorder, Lock, Visibility, Remove -->
            <div class="flex items-center gap-0.5 shrink-0">
              <!-- Reorder Up -->
              <button
                type="button"
                [disabled]="first"
                (click)="docStore.moveNodeOrder(node.id, 'up')"
                class="p-1 rounded text-qs-faint hover:text-qs-ink disabled:opacity-20 hover:bg-qs-panel transition-colors"
                appTooltip="Move Layer Up"
                tooltipPosition="top"
              >
                <mat-icon class="text-xs">arrow_upward</mat-icon>
              </button>

              <!-- Reorder Down -->
              <button
                type="button"
                [disabled]="last"
                (click)="docStore.moveNodeOrder(node.id, 'down')"
                class="p-1 rounded text-qs-faint hover:text-qs-ink disabled:opacity-20 hover:bg-qs-panel transition-colors"
                appTooltip="Move Layer Down"
                tooltipPosition="top"
              >
                <mat-icon class="text-xs">arrow_downward</mat-icon>
              </button>

              <!-- Lock Toggle -->
              <button
                type="button"
                (click)="docStore.toggleLockNode(node.id)"
                class="p-1 rounded transition-colors"
                [ngClass]="{
                  'text-qs-warn bg-qs-warn/10': node.locked,
                  'text-qs-faint hover:text-qs-ink hover:bg-qs-panel': !node.locked
                }"
                [appTooltip]="node.locked ? 'Unlock layer' : 'Lock layer'"
                tooltipPosition="top"
              >
                <mat-icon class="text-xs">{{ node.locked ? 'lock' : 'lock_open' }}</mat-icon>
              </button>

              <!-- Hide / Show Toggle -->
              <button
                type="button"
                (click)="docStore.toggleNode(node.id)"
                class="p-1 rounded transition-colors"
                [ngClass]="{
                  'text-qs-accent': node.enabled,
                  'text-qs-faint hover:text-qs-ink hover:bg-qs-panel': !node.enabled
                }"
                [appTooltip]="node.enabled ? 'Hide layer' : 'Show layer'"
                tooltipPosition="top"
              >
                <mat-icon class="text-xs">{{ node.enabled ? 'visibility' : 'visibility_off' }}</mat-icon>
              </button>

              <!-- Remove Layer -->
              <button
                type="button"
                [disabled]="node.locked"
                (click)="docStore.removeNode(node.id)"
                class="p-1 rounded text-qs-faint hover:text-qs-danger hover:bg-qs-danger/10 disabled:opacity-20 transition-colors"
                appTooltip="Remove layer"
                tooltipPosition="top"
              >
                <mat-icon class="text-xs">delete</mat-icon>
              </button>
            </div>
          </div>
        } @empty {
          <div class="py-4 text-center text-xs text-qs-faint border border-dashed border-qs-line rounded-xl">
            No active layers in graph. Click "Add Layer" above.
          </div>
        }
      </div>
    </div>
  `
})
export class LayerManagerComponent {
  readonly docStore = inject(DocumentStore);
  readonly uiStore = inject(UIStore);

  readonly showAddMenu = signal(false);
  readonly editingNodeId = signal<string | null>(null);

  readonly availableCapabilities = [
    { id: 'enhance', label: 'Color & Clarity' },
    { id: 'filters', label: 'Visual Filters' },
    { id: 'crop', label: 'Crop & Rotate' },
    { id: 'bg-remove', label: 'Background Removal' },
    { id: 'convert', label: 'Format & Export' },
  ];

  getCap(capabilityId: string) {
    return capabilityRegistry.get(capabilityId);
  }

  selectLayer(capabilityId: string): void {
    this.uiStore.setTool(capabilityId as ToolId);
  }

  async addCapabilityLayer(capabilityId: string): Promise<void> {
    this.showAddMenu.set(false);
    await this.docStore.ensureNodeForCapability(capabilityId);
    this.uiStore.setTool(capabilityId as ToolId);
  }

  startRename(nodeId: string): void {
    this.editingNodeId.set(nodeId);
  }

  finishRename(nodeId: string, event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input && input.value !== undefined) {
      this.docStore.renameNode(nodeId, input.value);
    }
    this.editingNodeId.set(null);
  }
}
