import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { GoogleDriveService } from '../../services/google-drive';
import { DocumentStore } from '../../services/document-store';
import { TooltipDirective } from '../../directives/tooltip.directive';

@Component({
  selector: 'app-sync-status-indicator',
  standalone: true,
  imports: [CommonModule, MatIconModule, TooltipDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex items-center gap-1.5">
      <!-- Drive Sync Status Badge -->
      @if (driveService.isConnected()) {
        <div
          class="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono font-medium border transition-all cursor-pointer"
          [ngClass]="{
            'bg-emerald-500/10 text-emerald-400 border-emerald-500/30': driveService.syncStatus() === 'synced',
            'bg-amber-500/10 text-amber-400 border-amber-500/30 animate-pulse': driveService.syncStatus() === 'saving',
            'bg-rose-500/10 text-rose-400 border-rose-500/30': driveService.syncStatus() === 'error',
            'bg-qs-bg text-qs-muted border-qs-line': driveService.syncStatus() === 'idle'
          }"
          (click)="triggerManualSave()"
          [appTooltip]="getTooltipText()"
          tooltipPosition="bottom"
        >
          <mat-icon class="text-xs h-3.5 w-3.5 flex items-center justify-center">
            @if (driveService.syncStatus() === 'synced') { cloud_done }
            @else if (driveService.syncStatus() === 'saving') { sync }
            @else if (driveService.syncStatus() === 'error') { cloud_off }
            @else { cloud_queue }
          </mat-icon>

          <span class="font-semibold">
            @if (driveService.syncStatus() === 'synced') { Drive Synced }
            @else if (driveService.syncStatus() === 'saving') { Saving to Drive... }
            @else if (driveService.syncStatus() === 'error') { Drive Sync Error }
            @else { Drive Ready }
          </span>
        </div>

        <!-- Manual Save Button -->
        <button
          type="button"
          (click)="triggerManualSave()"
          [disabled]="driveService.syncStatus() === 'saving' || !docStore.hasProject()"
          class="p-1 rounded-lg bg-qs-bg hover:bg-qs-panel-2 border border-qs-line text-qs-muted hover:text-qs-accent transition-colors disabled:opacity-40 cursor-pointer qs-btn-spring"
          appTooltip="Save Project to 'Qeloma Studio' Folder in Google Drive"
          tooltipPosition="bottom"
        >
          <mat-icon class="text-sm">add_to_drive</mat-icon>
        </button>
      } @else {
        <!-- Connect Google Drive Prompt Button -->
        <button
          type="button"
          (click)="connectDrive()"
          class="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-qs-bg hover:bg-qs-panel-2 border border-qs-line text-qs-muted hover:text-qs-ink text-[11px] font-mono transition-all cursor-pointer qs-btn-spring"
          appTooltip="Connect Google Drive to auto-sync projects to 'Qeloma Studio' folder"
          tooltipPosition="bottom"
        >
          <mat-icon class="text-xs text-amber-500">cloud_queue</mat-icon>
          <span>Connect Drive</span>
        </button>
      }
    </div>
  `
})
export class SyncStatusIndicatorComponent {
  readonly driveService = inject(GoogleDriveService);
  readonly docStore = inject(DocumentStore);

  getTooltipText(): string {
    const status = this.driveService.syncStatus();
    if (status === 'synced') return 'Project auto-synced to Google Drive ("Qeloma Studio" folder)';
    if (status === 'saving') return 'Uploading project state to Google Drive...';
    if (status === 'error') return 'Failed to save to Drive. Click to retry manual save.';
    return 'Click to save project snapshot to Google Drive';
  }

  async connectDrive(): Promise<void> {
    await this.driveService.signIn();
  }

  async triggerManualSave(): Promise<void> {
    if (!this.docStore.hasProject()) return;
    await this.docStore.saveToGoogleDrive();
  }
}
