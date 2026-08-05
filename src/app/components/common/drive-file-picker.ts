import { Component, ChangeDetectionStrategy, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { GoogleDriveService, DriveFileItem } from '../../services/google-drive';
import { DocumentStore } from '../../services/document-store';
import { UIStore } from '../../services/ui-store';

@Component({
  selector: 'app-drive-file-picker',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (isOpen()) {
      <div
        class="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 transition-all animate-qs-modal-backdrop"
        (click)="close()"
        (keyup.escape)="close()"
        tabindex="0"
        role="dialog"
      >
        <div
          class="w-full max-w-3xl bg-qs-panel border border-qs-line rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] relative animate-qs-modal-card"
          (click)="$event.stopPropagation()"
          (keyup)="$event.stopPropagation()"
          tabindex="-1"
        >
          <!-- Header -->
          <div class="p-5 border-b border-qs-line bg-qs-panel-2 flex items-center justify-between shrink-0">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-500 flex items-center justify-center font-bold">
                <mat-icon class="text-xl">add_to_drive</mat-icon>
              </div>
              <div>
                <h2 class="text-base font-bold text-qs-ink flex items-center gap-2">
                  <span>Google Drive Assets & Projects</span>
                  <span class="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    QELOMA STUDIO FOLDER
                  </span>
                </h2>
                <p class="text-xs text-qs-muted">Browse, import, and manage cloud assets directly from Drive</p>
              </div>
            </div>

            <button
              type="button"
              (click)="close()"
              class="p-1.5 rounded-lg text-qs-muted hover:text-qs-ink hover:bg-qs-line/50 transition-colors"
            >
              <mat-icon class="text-base">close</mat-icon>
            </button>
          </div>

          <!-- Controls Bar: Filter & Refresh -->
          <div class="p-4 border-b border-qs-line bg-qs-bg flex flex-wrap items-center justify-between gap-3 shrink-0">
            <!-- Search Input -->
            <div class="relative flex-1 min-w-[200px]">
              <mat-icon class="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-qs-faint">search</mat-icon>
              <input
                type="text"
                [(ngModel)]="searchQuery"
                placeholder="Search files in Drive..."
                class="w-full pl-9 pr-3 py-1.5 rounded-xl bg-qs-panel border border-qs-line text-xs text-qs-ink placeholder:text-qs-faint focus:outline-none focus:border-qs-accent"
              />
            </div>

            <!-- Category Filter Pills -->
            <div class="flex items-center gap-1.5 text-xs font-mono">
              <button
                type="button"
                (click)="filterType.set('all')"
                [class.bg-qs-accent]="filterType() === 'all'"
                [class.text-white]="filterType() === 'all'"
                [class.bg-qs-panel]="filterType() !== 'all'"
                [class.text-qs-muted]="filterType() !== 'all'"
                class="px-2.5 py-1 rounded-lg border border-qs-line transition-all"
              >
                All
              </button>
              <button
                type="button"
                (click)="filterType.set('images')"
                [class.bg-qs-accent]="filterType() === 'images'"
                [class.text-white]="filterType() === 'images'"
                [class.bg-qs-panel]="filterType() !== 'images'"
                [class.text-qs-muted]="filterType() !== 'images'"
                class="px-2.5 py-1 rounded-lg border border-qs-line transition-all"
              >
                Images
              </button>
            </div>

            <button
              type="button"
              (click)="refreshDriveFiles()"
              [disabled]="driveService.isLoading()"
              class="px-3 py-1.5 rounded-xl bg-qs-panel hover:bg-qs-panel-2 border border-qs-line text-qs-ink text-xs font-semibold flex items-center gap-1.5 transition-all"
            >
              <mat-icon class="text-sm" [class.animate-spin]="driveService.isLoading()">refresh</mat-icon>
              <span>Refresh</span>
            </button>
          </div>

          <!-- File Grid / List Content -->
          <div class="p-5 overflow-y-auto flex-1 min-h-[280px]">
            @if (!driveService.isConnected()) {
              <div class="flex flex-col items-center justify-center py-12 text-center">
                <div class="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-500 flex items-center justify-center mb-4">
                  <mat-icon class="text-3xl">cloud_off</mat-icon>
                </div>
                <h3 class="text-sm font-bold text-qs-ink mb-1">Google Drive Not Connected</h3>
                <p class="text-xs text-qs-muted max-w-sm mb-4">Connect your Google account to access cloud banners, assets, and auto-saved projects.</p>
                <button
                  type="button"
                  (click)="connectDrive()"
                  class="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-lg shadow-amber-500/20 transition-all cursor-pointer"
                >
                  <mat-icon class="text-base">add_to_drive</mat-icon>
                  <span>Connect Google Drive</span>
                </button>
              </div>
            } @else if (driveService.isLoading()) {
              <div class="flex flex-col items-center justify-center py-16 text-center text-qs-muted">
                <mat-icon class="text-3xl animate-spin text-qs-accent mb-3">sync</mat-icon>
                <span class="text-xs font-mono">Fetching Google Drive assets...</span>
              </div>
            } @else if (filteredFiles().length === 0) {
              <div class="flex flex-col items-center justify-center py-12 text-center text-qs-muted">
                <mat-icon class="text-4xl text-qs-faint mb-2">folder_open</mat-icon>
                <span class="text-xs font-semibold text-qs-ink">No files found</span>
                <span class="text-[11px] text-qs-faint mt-1">Upload files or save a project to see items here.</span>
              </div>
            } @else {
              <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                @for (file of filteredFiles(); track file.id) {
                  <div
                    class="group relative rounded-xl border border-qs-line bg-qs-panel hover:border-qs-accent hover:bg-qs-panel-2 p-3 transition-all flex flex-col justify-between overflow-hidden shadow-sm"
                  >
                    <!-- File Thumbnail / Icon -->
                    <div class="w-full h-24 rounded-lg bg-qs-bg border border-qs-line/50 overflow-hidden flex items-center justify-center relative mb-2">
                      @if (file.thumbnailLink) {
                        <img [src]="file.thumbnailLink" [alt]="file.name" class="w-full h-full object-cover" referrerpolicy="no-referrer" />
                      } @else {
                        <mat-icon class="text-3xl text-qs-accent">
                          {{ file.mimeType.includes('image') ? 'image' : 'description' }}
                        </mat-icon>
                      }

                      <div class="absolute inset-0 bg-qs-bg/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                        <button
                          type="button"
                          (click)="importFile(file)"
                          class="px-2.5 py-1 rounded-lg bg-qs-accent text-white font-bold text-[10px] flex items-center gap-1 shadow-md hover:scale-105 transition-transform"
                        >
                          <mat-icon class="text-xs">download</mat-icon>
                          <span>Import</span>
                        </button>
                      </div>
                    </div>

                    <!-- File Details -->
                    <div class="min-w-0">
                      <span class="text-xs font-semibold text-qs-ink truncate block group-hover:text-qs-accent transition-colors">
                        {{ file.name }}
                      </span>
                      <span class="text-[10px] font-mono text-qs-faint uppercase block mt-0.5">
                        {{ file.mimeType.split('/')[1] || 'file' }}
                      </span>
                    </div>
                  </div>
                }
              </div>
            }
          </div>

          <!-- Footer Bar -->
          <div class="p-4 border-t border-qs-line bg-qs-panel-2 flex items-center justify-between shrink-0 text-xs font-mono text-qs-muted">
            <span>
              Connected as: <strong class="text-qs-ink">{{ driveService.currentUser()?.email || 'Authenticated' }}</strong>
            </span>

            <div class="flex items-center gap-2">
              <button
                type="button"
                (click)="close()"
                class="px-3 py-1.5 rounded-xl bg-qs-panel border border-qs-line hover:border-qs-ink text-qs-ink font-semibold transition-all"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    }
  `
})
export class DriveFilePickerComponent {
  readonly driveService = inject(GoogleDriveService);
  readonly docStore = inject(DocumentStore);
  readonly uiStore = inject(UIStore);

  readonly isOpen = signal<boolean>(false);
  readonly searchQuery = signal<string>('');
  readonly filterType = signal<'all' | 'images'>('all');

  readonly filteredFiles = computed(() => {
    const files = this.driveService.driveFiles();
    const query = this.searchQuery().toLowerCase().trim();
    const filter = this.filterType();

    return files.filter((f) => {
      const matchesQuery = !query || f.name.toLowerCase().includes(query);
      const matchesFilter = filter === 'all' || (filter === 'images' && f.mimeType.includes('image'));
      return matchesQuery && matchesFilter;
    });
  });

  open(): void {
    this.isOpen.set(true);
    if (this.driveService.isConnected()) {
      this.driveService.loadDriveFiles();
    }
  }

  close(): void {
    this.isOpen.set(false);
  }

  async connectDrive(): Promise<void> {
    const success = await this.driveService.signIn();
    if (success) {
      this.uiStore.showToast('ok', 'Google Drive Connected', 'Accessing Qeloma Studio folder files.');
    }
  }

  async refreshDriveFiles(): Promise<void> {
    await this.driveService.loadDriveFiles();
  }

  async importFile(fileItem: DriveFileItem): Promise<void> {
    try {
      this.uiStore.startProcessing(`Downloading ${fileItem.name} from Drive...`);
      const blob = await this.driveService.downloadFileAsBlob(fileItem.id);
      if (!blob) {
        throw new Error('Failed to retrieve file blob from Google Drive.');
      }

      const file = new File([blob], fileItem.name, { type: fileItem.mimeType });
      await this.docStore.loadMediaFile(file);
      this.close();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Import failed';
      this.uiStore.showToast('danger', 'Import Failed', msg);
    } finally {
      this.uiStore.stopProcessing();
    }
  }
}
