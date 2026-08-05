import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { UIStore, ToolId } from '../../services/ui-store';
import { DocumentStore } from '../../services/document-store';
import { TooltipDirective } from '../../directives/tooltip.directive';

interface ToolItem {
  id: ToolId | 'trim';
  label: string;
  icon: string;
  disabled?: boolean;
  tooltip?: string;
}

@Component({
  selector: 'app-tool-rail',
  standalone: true,
  imports: [CommonModule, MatIconModule, TooltipDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <aside class="w-[56px] bg-qs-panel border-r border-qs-line flex flex-col justify-between items-center py-3 select-none shrink-0 z-20">
      <!-- Capability & Editing Tools -->
      <div class="flex flex-col items-center gap-1.5 w-full">
        @for (tool of tools; track tool.id) {
          <button
            type="button"
            (click)="onSelectTool(tool)"
            [disabled]="tool.disabled"
            [appTooltip]="tool.label"
            tooltipPosition="right"
            class="w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-160 relative qs-btn-spring"
            [ngClass]="{
              'bg-qs-accent-weak text-qs-accent shadow-xs': uiStore.activeTool() === tool.id && !tool.disabled,
              'text-qs-muted hover:text-qs-ink hover:bg-qs-bg': uiStore.activeTool() !== tool.id && !tool.disabled,
              'opacity-40 cursor-not-allowed': tool.disabled
            }"
          >
            <mat-icon class="text-xl">{{ tool.icon }}</mat-icon>

            <!-- Active Tool Indicator Pip -->
            @if (uiStore.activeTool() === tool.id && !tool.disabled) {
              <span class="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r bg-qs-accent"></span>
            }
          </button>
        }
      </div>

      <!-- Quick Action History (Undo / Redo) -->
      <div class="flex flex-col items-center gap-1.5 w-full pt-3 border-t border-qs-line/60">
        <button
          type="button"
          (click)="docStore.undo()"
          [disabled]="!docStore.canUndo()"
          [appTooltip]="docStore.historyManager.undoLabel()"
          tooltipPosition="right"
          class="w-10 h-10 rounded-xl flex items-center justify-center text-qs-muted hover:text-qs-ink hover:bg-qs-bg transition-colors disabled:opacity-30 disabled:cursor-not-allowed qs-btn-spring"
        >
          <mat-icon class="text-xl">undo</mat-icon>
        </button>

        <button
          type="button"
          (click)="docStore.redo()"
          [disabled]="!docStore.canRedo()"
          [appTooltip]="docStore.historyManager.redoLabel()"
          tooltipPosition="right"
          class="w-10 h-10 rounded-xl flex items-center justify-center text-qs-muted hover:text-qs-ink hover:bg-qs-bg transition-colors disabled:opacity-30 disabled:cursor-not-allowed qs-btn-spring"
        >
          <mat-icon class="text-xl">redo</mat-icon>
        </button>
      </div>
    </aside>
  `
})
export class ToolRailComponent {
  readonly uiStore = inject(UIStore);
  readonly docStore = inject(DocumentStore);

  readonly tools: ToolItem[] = [
    { id: 'select', label: 'Select & Move', icon: 'near_me' },
    { id: 'crop', label: 'Crop & Rotate', icon: 'crop' },
    { id: 'bg-remove', label: 'Background Removal', icon: 'auto_fix_high' },
    { id: 'enhance', label: 'Enhance & Adjust', icon: 'tune' },
    { id: 'filters', label: 'Color Filters', icon: 'palette' },
    { id: 'convert', label: 'Export Format', icon: 'output' },
    { id: 'trim', label: 'Trim Clip (Video)', icon: 'content_cut', disabled: true },
  ];

  async onSelectTool(tool: ToolItem): Promise<void> {
    if (tool.disabled) return;

    this.uiStore.setTool(tool.id as ToolId);

    if (this.docStore.hasProject() && tool.id !== 'select') {
      await this.docStore.ensureNodeForCapability(tool.id);
    }
  }
}

