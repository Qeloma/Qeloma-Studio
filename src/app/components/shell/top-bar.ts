import { Component, ChangeDetectionStrategy, inject, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { DocumentStore } from '../../services/document-store';
import { UIStore } from '../../services/ui-store';
import { TooltipDirective } from '../../directives/tooltip.directive';
import { SyncStatusIndicatorComponent } from './sync-status-indicator';
import { DriveFilePickerComponent } from '../common/drive-file-picker';

@Component({
  selector: 'app-top-bar',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, TooltipDirective, SyncStatusIndicatorComponent, DriveFilePickerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="h-[52px] bg-qs-panel border-b border-qs-line flex items-center justify-between px-3 md:px-4 select-none shrink-0 z-30 relative">
      <!-- Left: Logo, Project Title & Auto-Save Status -->
      <div class="flex items-center gap-2.5 min-w-0">
        <!-- Logo & Title -->
        <button
          type="button"
          (click)="uiStore.setView('suite-hub')"
          class="flex items-center gap-2 hover:opacity-80 transition-opacity qs-btn-spring"
          appTooltip="Open Qeloma Suite Hub"
          tooltipPosition="bottom"
        >
          <div class="w-7 h-7 rounded-lg bg-qs-accent flex items-center justify-center text-white font-bold text-sm shadow-sm shrink-0">
            Q
          </div>
          <span class="font-semibold text-sm tracking-tight text-qs-ink hidden sm:inline">
            Qeloma<span class="text-qs-accent font-normal">Studio</span>
          </span>
        </button>

        <!-- Divider -->
        <div class="h-4 w-px bg-qs-line mx-0.5 hidden sm:block"></div>

        <!-- Generic Project Title & Git Tag -->
        <div class="flex items-center gap-2 min-w-0">
          <div class="flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-qs-bg border border-qs-line text-xs font-mono font-medium text-qs-ink">
            <span class="w-1.5 h-1.5 rounded-full bg-qs-accent"></span>
            <span class="truncate max-w-[120px] md:max-w-[180px]">qeloma-lens-studio</span>
            <span class="text-[10px] text-qs-faint">v2.5</span>
          </div>

          <!-- Google Drive Sync Status Indicator Component -->
          <app-sync-status-indicator class="hidden sm:block"></app-sync-status-indicator>
        </div>
      </div>

      <!-- Center: Navigation View Segment (Editor | Cover Studio | Suite Hub) -->
      <div class="hidden md:flex items-center bg-qs-bg p-0.5 rounded-xl border border-qs-line text-xs font-medium">
        <button
          type="button"
          (click)="uiStore.setView('editor')"
          [class.bg-qs-panel]="uiStore.activeView() === 'editor'"
          [class.text-qs-ink]="uiStore.activeView() === 'editor'"
          [class.shadow-xs]="uiStore.activeView() === 'editor'"
          [class.text-qs-muted]="uiStore.activeView() !== 'editor'"
          class="flex items-center gap-1.5 px-3 py-1 rounded-lg transition-all qs-btn-spring"
        >
          <mat-icon class="text-sm">auto_fix_high</mat-icon>
          <span>Editor</span>
        </button>

        <button
          type="button"
          (click)="uiStore.setView('cover-studio')"
          [class.bg-qs-panel]="uiStore.activeView() === 'cover-studio'"
          [class.text-qs-ink]="uiStore.activeView() === 'cover-studio'"
          [class.shadow-xs]="uiStore.activeView() === 'cover-studio'"
          [class.text-qs-muted]="uiStore.activeView() !== 'cover-studio'"
          class="flex items-center gap-1.5 px-3 py-1 rounded-lg transition-all qs-btn-spring"
        >
          <mat-icon class="text-sm">art_track</mat-icon>
          <span>Cover Studio</span>
        </button>

        <button
          type="button"
          (click)="uiStore.setView('suite-hub')"
          [class.bg-qs-panel]="uiStore.activeView() === 'suite-hub'"
          [class.text-qs-ink]="uiStore.activeView() === 'suite-hub'"
          [class.shadow-xs]="uiStore.activeView() === 'suite-hub'"
          [class.text-qs-muted]="uiStore.activeView() !== 'suite-hub'"
          class="flex items-center gap-1.5 px-3 py-1 rounded-lg transition-all qs-btn-spring"
        >
          <mat-icon class="text-sm">apps</mat-icon>
          <span>Suite Hub</span>
        </button>

        <button
          type="button"
          (click)="uiStore.setView('admin')"
          [class.bg-qs-panel]="uiStore.activeView() === 'admin'"
          [class.text-qs-ink]="uiStore.activeView() === 'admin'"
          [class.shadow-xs]="uiStore.activeView() === 'admin'"
          [class.text-qs-muted]="uiStore.activeView() !== 'admin'"
          class="flex items-center gap-1.5 px-3 py-1 rounded-lg transition-all qs-btn-spring"
        >
          <mat-icon class="text-sm">admin_panel_settings</mat-icon>
          <span>Admin</span>
        </button>
      </div>

      <!-- Right: Actions, Auth Profile, Theme -->
      <div class="flex items-center gap-2 shrink-0">
        <!-- Undo / Redo Header Quick Actions -->
        @if (uiStore.activeView() === 'editor' && docStore.hasProject()) {
          <div class="flex items-center gap-1 pr-1 border-r border-qs-line/60">
            <button
              type="button"
              (click)="docStore.undo()"
              [disabled]="!docStore.canUndo()"
              [appTooltip]="docStore.historyManager.undoLabel()"
              tooltipPosition="bottom"
              class="p-1.5 rounded-lg text-qs-muted hover:text-qs-ink hover:bg-qs-bg transition-colors disabled:opacity-30 disabled:cursor-not-allowed qs-btn-spring"
            >
              <mat-icon class="text-base">undo</mat-icon>
            </button>

            <button
              type="button"
              (click)="docStore.redo()"
              [disabled]="!docStore.canRedo()"
              [appTooltip]="docStore.historyManager.redoLabel()"
              tooltipPosition="bottom"
              class="p-1.5 rounded-lg text-qs-muted hover:text-qs-ink hover:bg-qs-bg transition-colors disabled:opacity-30 disabled:cursor-not-allowed qs-btn-spring"
            >
              <mat-icon class="text-base">redo</mat-icon>
            </button>
          </div>
        }

        <!-- Single Sign-On Profile Button -->
        <button
          type="button"
          (click)="uiStore.openAuthModal()"
          class="flex items-center gap-2 px-2.5 py-1 rounded-xl bg-qs-bg hover:bg-qs-panel-2 border border-qs-line text-xs font-medium text-qs-ink transition-all qs-btn-spring"
          appTooltip="Manage SSO Account & Key"
          tooltipPosition="bottom"
        >
          <div class="w-5 h-5 rounded-full bg-qs-accent text-white font-bold text-[10px] flex items-center justify-center shrink-0">
            {{ uiStore.currentUser()?.name?.slice(0,1) || 'Q' }}
          </div>
          <span class="hidden xl:inline text-xs truncate max-w-[100px]">
            {{ uiStore.currentUser()?.name || 'Sign In' }}
          </span>
          <span class="text-[9px] font-mono px-1.5 py-0.2 rounded bg-qs-accent/20 text-qs-accent font-bold hidden sm:inline">
            PRO
          </span>
        </button>

        <!-- Theme Toggle -->
        <button
          type="button"
          (click)="toggleTheme()"
          class="p-1.5 rounded-lg text-qs-muted hover:text-qs-ink hover:bg-qs-bg transition-colors qs-btn-spring"
          [appTooltip]="'Theme Mode: ' + uiStore.themeMode()"
          tooltipPosition="bottom"
        >
          <mat-icon class="text-base">
            {{ uiStore.themeMode() === 'light' ? 'light_mode' : uiStore.themeMode() === 'dark' ? 'dark_mode' : 'hdr_auto' }}
          </mat-icon>
        </button>

        <!-- Templates Gallery Button -->
        @if (uiStore.activeView() === 'editor') {
          <button
            type="button"
            (click)="uiStore.openTemplatesModal()"
            class="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-qs-bg hover:bg-qs-panel-2 border border-qs-line text-qs-ink font-medium text-xs transition-colors qs-btn-spring"
            appTooltip="Open Presets & Templates Gallery"
            tooltipPosition="bottom"
          >
            <mat-icon class="text-sm text-qs-accent">auto_awesome</mat-icon>
            <span class="hidden lg:inline">Templates</span>
          </button>

          <!-- Batch Processing Queue Button -->
          <button
            type="button"
            (click)="uiStore.openBatchModal()"
            class="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-qs-bg hover:bg-qs-panel-2 border border-qs-line text-qs-ink font-medium text-xs transition-colors qs-btn-spring"
            appTooltip="Open Batch Media Queue"
            tooltipPosition="bottom"
          >
            <mat-icon class="text-sm text-qs-accent">queue_play_next</mat-icon>
            <span class="hidden lg:inline">Batch Queue</span>
          </button>
        }

        <!-- Inspector Drawer Toggle (Only in Editor Mode) -->
        @if (uiStore.activeView() === 'editor') {
          <button
            type="button"
            (click)="uiStore.toggleInspector()"
            class="p-1.5 rounded-lg text-qs-muted hover:text-qs-ink hover:bg-qs-bg transition-colors qs-btn-spring"
            [ngClass]="{ 'text-qs-accent': !uiStore.inspectorCollapsed() }"
            appTooltip="Toggle Inspector Panel"
            tooltipPosition="bottom"
          >
            <mat-icon class="text-base">tune</mat-icon>
          </button>
        }

        <!-- Google Drive Import/Browse Button -->
        <button
          type="button"
          (click)="drivePicker.open()"
          class="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-qs-bg hover:bg-qs-panel-2 border border-qs-line text-qs-ink font-medium text-xs transition-colors qs-btn-spring"
          appTooltip="Open Google Drive Cloud Picker"
          tooltipPosition="bottom"
        >
          <mat-icon class="text-sm text-amber-500">add_to_drive</mat-icon>
          <span class="hidden lg:inline">Google Drive</span>
        </button>

        <!-- Import Media Button & File Picker -->
        <input
          #fileInput
          type="file"
          accept="image/png, image/jpeg, image/webp, image/gif, video/mp4, video/webm, video/quicktime, video/m4v"
          class="hidden"
          (change)="onFileSelected($event)"
        />
        <button
          type="button"
          (click)="fileInput.click()"
          class="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-qs-bg hover:bg-qs-panel-2 border border-qs-line text-qs-ink font-medium text-xs transition-colors qs-btn-spring"
          appTooltip="Import Desktop Media"
          tooltipPosition="bottom"
        >
          <mat-icon class="text-sm text-qs-accent">file_upload</mat-icon>
          <span class="hidden md:inline">Import</span>
        </button>

        <!-- Export Action -->
        <button
          type="button"
          (click)="docStore.exportResult()"
          [disabled]="!docStore.hasProject() || uiStore.isProcessing()"
          class="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-qs-accent hover:opacity-90 active:scale-97 text-white font-semibold text-xs shadow-sm disabled:opacity-40 disabled:pointer-events-none transition-all qs-btn-spring"
          appTooltip="Export Processed Media"
          tooltipPosition="bottom"
        >
          <mat-icon class="text-sm">download</mat-icon>
          <span>Export</span>
        </button>
      </div>
    </header>

    <!-- Google Drive Cloud Asset & Project Picker Modal -->
    <app-drive-file-picker #drivePicker></app-drive-file-picker>
  `
})
export class TopBarComponent {
  @ViewChild('drivePicker') drivePicker!: DriveFilePickerComponent;
  readonly docStore = inject(DocumentStore);
  readonly uiStore = inject(UIStore);

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.docStore.loadMediaFile(input.files[0]);
    }
  }

  toggleTheme(): void {
    const current = this.uiStore.themeMode();
    const next = current === 'dark' ? 'light' : current === 'light' ? 'system' : 'dark';
    this.uiStore.setTheme(next);
  }
}

