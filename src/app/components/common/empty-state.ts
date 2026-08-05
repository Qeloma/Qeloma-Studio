import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { DocumentStore } from '../../services/document-store';
import { UIStore } from '../../services/ui-store';
import { TooltipDirective } from '../../directives/tooltip.directive';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [CommonModule, MatIconModule, TooltipDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="flex flex-col items-center justify-center w-full h-full p-8 transition-colors duration-200"
      [class.bg-qs-accent-weak]="isDragging()"
      (dragover)="onDragOver($event)"
      (dragleave)="onDragLeave($event)"
      (drop)="onDrop($event)"
    >
      @if (uiStore.isProcessing()) {
        <!-- Animated Media Decoder Skeleton Loader -->
        <div class="flex flex-col items-center max-w-md w-full p-10 rounded-2xl border border-qs-line bg-qs-panel shadow-2xl animate-pulse space-y-5">
          <div class="w-16 h-16 rounded-2xl bg-qs-accent-weak/80 flex items-center justify-center text-qs-accent relative overflow-hidden">
            <mat-icon class="text-3xl animate-spin">sync</mat-icon>
          </div>

          <div class="space-y-2 text-center w-full">
            <div class="h-5 bg-qs-line/50 rounded-md w-3/4 mx-auto"></div>
            <div class="h-3 bg-qs-line/30 rounded-md w-1/2 mx-auto"></div>
          </div>

          <div class="w-full bg-qs-bg p-3 rounded-xl border border-qs-line space-y-2">
            <div class="flex justify-between text-xs font-mono text-qs-muted">
              <span>{{ uiStore.processing().taskName }}</span>
              <span class="text-qs-accent font-bold">{{ (uiStore.processing().progress * 100).toFixed(0) }}%</span>
            </div>
            <div class="h-2 w-full bg-qs-line/40 rounded-full overflow-hidden">
              <div
                class="h-full bg-qs-accent transition-all duration-160 rounded-full"
                [style.width.%]="uiStore.processing().progress * 100"
              ></div>
            </div>
          </div>
        </div>
      } @else {
        <div
          class="flex flex-col items-center max-w-md text-center p-10 rounded-2xl border-2 border-dashed transition-all duration-200 cursor-pointer group"
          tabindex="0"
          role="button"
          [ngClass]="{
            'border-qs-accent bg-qs-accent-weak/40 scale-102': isDragging(),
            'border-qs-line bg-qs-panel hover:border-qs-accent/60 hover:bg-qs-panel-2': !isDragging()
          }"
          (click)="fileInput.click()"
          (keyup.enter)="fileInput.click()"
          (keyup.space)="fileInput.click()"
        >
          <input
            #fileInput
            type="file"
            accept="image/png, image/jpeg, image/webp, image/gif, video/mp4, video/webm, video/quicktime, video/m4v"
            class="hidden"
            (change)="onFileSelected($event)"
          />

          <div class="w-16 h-16 rounded-2xl bg-qs-accent-weak/60 flex items-center justify-center text-qs-accent mb-5 group-hover:scale-110 transition-transform duration-200">
            <mat-icon class="text-3xl">video_library</mat-icon>
          </div>

          <h3 class="text-lg font-medium text-qs-ink mb-1.5">Drop a photo or video</h3>
          <p class="text-xs text-qs-muted mb-6 leading-relaxed">
            Click to browse files or drag and drop your media directly onto the canvas workspace.
          </p>

          <div class="flex items-center gap-3">
            <div class="flex items-center gap-2 px-4 py-2 rounded-lg bg-qs-bg border border-qs-line text-qs-ink text-xs font-medium group-hover:border-qs-accent transition-colors qs-btn-spring">
              <mat-icon class="text-sm">folder_open</mat-icon>
              <span>Select Media File</span>
            </div>
          </div>

          <!-- Sample Demo Media Quick Start -->
          <div class="mt-6 flex items-center gap-2">
            <button
              type="button"
              (click)="$event.stopPropagation(); loadDemoSample('photo')"
              class="px-3 py-1.5 rounded-md bg-qs-bg hover:bg-qs-panel-2 border border-qs-line text-[11px] font-medium text-qs-muted hover:text-qs-ink transition-colors flex items-center gap-1 qs-btn-spring"
              appTooltip="Load sample photo project"
              tooltipPosition="top"
            >
              <mat-icon class="text-xs text-qs-accent">image</mat-icon>
              <span>Demo Photo</span>
            </button>

            <button
              type="button"
              (click)="$event.stopPropagation(); loadDemoSample('video')"
              class="px-3 py-1.5 rounded-md bg-qs-bg hover:bg-qs-panel-2 border border-qs-line text-[11px] font-medium text-qs-muted hover:text-qs-ink transition-colors flex items-center gap-1 qs-btn-spring"
              appTooltip="Load sample video clip project"
              tooltipPosition="top"
            >
              <mat-icon class="text-xs text-qs-accent">videocam</mat-icon>
              <span>Demo Video (Phase 2)</span>
            </button>
          </div>

          <div class="mt-8 pt-6 border-t border-qs-line/60 flex flex-col gap-2 w-full text-[11px] text-qs-faint">
            <div class="flex items-center justify-center gap-1.5">
              <mat-icon class="text-xs text-qs-ok">verified_user</mat-icon>
              <span class="text-qs-muted font-mono">100% Client-Side In-Browser Compute</span>
            </div>
            <span>Supported: MP4, WebM, MOV • PNG, JPEG, WebP</span>
          </div>
        </div>
      }
    </div>
  `
})
export class EmptyStateComponent {
  readonly docStore = inject(DocumentStore);
  readonly uiStore = inject(UIStore);
  readonly isDragging = signal(false);


  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(true);
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(false);

    if (event.dataTransfer?.files && event.dataTransfer.files.length > 0) {
      const file = event.dataTransfer.files[0];
      this.docStore.loadMediaFile(file);
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.docStore.loadMediaFile(input.files[0]);
    }
  }

  async loadDemoSample(type: 'photo' | 'video'): Promise<void> {
    const canvas = document.createElement('canvas');
    canvas.width = 1280;
    canvas.height = 720;
    const ctx = canvas.getContext('2d')!;

    if (type === 'photo') {
      const grad = ctx.createLinearGradient(0, 0, 1280, 720);
      grad.addColorStop(0, '#1e1b4b');
      grad.addColorStop(0.5, '#4338ca');
      grad.addColorStop(1, '#065f46');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1280, 720);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 48px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Qeloma Studio Demo Photo', 640, 360);

      canvas.toBlob((blob) => {
        if (blob) {
          const file = new File([blob], 'demo_sample_photo.png', { type: 'image/png' });
          this.docStore.loadMediaFile(file);
        }
      });
    } else {
      const stream = canvas.captureStream(30);
      const recorder = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported('video/webm') ? 'video/webm' : 'video/mp4' });
      const chunks: Blob[] = [];

      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: recorder.mimeType });
        const file = new File([blob], 'demo_sample_video.webm', { type: recorder.mimeType });
        this.docStore.loadMediaFile(file);
      };

      recorder.start();

      let frame = 0;
      const totalFrames = 150; // 5 seconds at 30fps

      const render = () => {
        if (frame >= totalFrames) {
          recorder.stop();
          return;
        }

        const t = frame / 30;
        const grad = ctx.createLinearGradient(0, 0, 1280, 720);
        grad.addColorStop(0, `hsl(${frame * 2}, 70%, 20%)`);
        grad.addColorStop(1, `hsl(${(frame * 2 + 120) % 360}, 70%, 15%)`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 1280, 720);

        const cx = 640 + Math.sin(t * 3) * 300;
        const cy = 360 + Math.cos(t * 2) * 150;
        ctx.fillStyle = '#d97706';
        ctx.beginPath();
        ctx.arc(cx, cy, 80, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 40px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`Qeloma Phase 2 Video (${t.toFixed(1)}s)`, 640, 100);

        frame++;
        setTimeout(render, 1000 / 30);
      };

      render();
    }
  }
}
