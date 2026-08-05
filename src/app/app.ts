import { ChangeDetectionStrategy, Component, inject, signal, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { TopBarComponent } from './components/shell/top-bar';
import { ToolRailComponent } from './components/shell/tool-rail';
import { InspectorComponent } from './components/shell/inspector';
import { TimelineComponent } from './components/shell/timeline';
import { CanvasViewportComponent } from './components/canvas/canvas-viewport';
import { EmptyStateComponent } from './components/common/empty-state';
import { ToastContainerComponent } from './components/common/toast-container';
import { VideoExportModalComponent } from './components/common/video-export-modal';
import { TemplatesGalleryComponent } from './components/common/templates-gallery';
import { BatchProcessorModalComponent } from './components/common/batch-processor-modal';
import { AuthModalComponent } from './components/auth/auth-modal';
import { CoverStudioGeneratorComponent } from './components/branding/cover-studio';
import { QelomaSuiteBrandingComponent } from './components/branding/suite-branding';
import { AdminDashboardComponent } from './components/admin/admin-dashboard';
import { DocumentStore } from './services/document-store';
import { UIStore } from './services/ui-store';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    TopBarComponent,
    ToolRailComponent,
    InspectorComponent,
    TimelineComponent,
    CanvasViewportComponent,
    EmptyStateComponent,
    ToastContainerComponent,
    VideoExportModalComponent,
    TemplatesGalleryComponent,
    BatchProcessorModalComponent,
    AuthModalComponent,
    CoverStudioGeneratorComponent,
    QelomaSuiteBrandingComponent,
    AdminDashboardComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  readonly docStore = inject(DocumentStore);
  readonly uiStore = inject(UIStore);

  readonly isDraggingFile = signal<boolean>(false);
  private dragCounter = 0;

  @HostListener('dragenter', ['$event'])
  onDragEnter(event: DragEvent): void {
    if (this.hasFiles(event)) {
      event.preventDefault();
      event.stopPropagation();
      this.dragCounter++;
      this.isDraggingFile.set(true);
    }
  }

  @HostListener('dragover', ['$event'])
  onDragOver(event: DragEvent): void {
    if (this.hasFiles(event)) {
      event.preventDefault();
      event.stopPropagation();
      if (event.dataTransfer) {
        event.dataTransfer.dropEffect = 'copy';
      }
      this.isDraggingFile.set(true);
    }
  }

  @HostListener('dragleave', ['$event'])
  onDragLeave(event: DragEvent): void {
    if (this.hasFiles(event)) {
      event.preventDefault();
      event.stopPropagation();
      this.dragCounter--;
      if (this.dragCounter <= 0) {
        this.dragCounter = 0;
        this.isDraggingFile.set(false);
      }
    }
  }

  @HostListener('drop', ['$event'])
  onDrop(event: DragEvent): void {
    if (this.hasFiles(event)) {
      event.preventDefault();
      event.stopPropagation();
      this.dragCounter = 0;
      this.isDraggingFile.set(false);

      const files = event.dataTransfer?.files;
      if (files && files.length > 0) {
        const file = files[0];
        this.docStore.loadMediaFile(file);
      }
    }
  }

  private hasFiles(event: DragEvent): boolean {
    const types = event.dataTransfer?.types;
    if (!types) return false;
    return Array.from(types).includes('Files');
  }
}
