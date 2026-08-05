import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { UIStore } from '../../services/ui-store';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm pointer-events-none">
      @for (toast of uiStore.toasts(); track toast.id) {
        <div
          class="pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl border shadow-xl transition-all duration-200 animate-slide-up"
          [ngClass]="{
            'bg-[#1E2630] border-[#2E7D5B] text-[#E7ECF2]': toast.type === 'ok',
            'bg-[#1E2630] border-[#B08900] text-[#E7ECF2]': toast.type === 'warn',
            'bg-[#1E2630] border-[#B23B3B] text-[#E7ECF2]': toast.type === 'danger'
          }"
        >
          <mat-icon
            class="text-xl shrink-0"
            [ngClass]="{
              'text-[#2E7D5B]': toast.type === 'ok',
              'text-[#B08900]': toast.type === 'warn',
              'text-[#B23B3B]': toast.type === 'danger'
            }"
          >
            {{ toast.type === 'ok' ? 'check_circle' : toast.type === 'warn' ? 'warning' : 'error' }}
          </mat-icon>
          <div class="flex-1 min-w-0">
            <h4 class="text-xs font-semibold tracking-wide uppercase text-qs-ink">{{ toast.title }}</h4>
            <p class="text-xs text-qs-muted mt-0.5 leading-relaxed">{{ toast.message }}</p>
          </div>
          <button
            type="button"
            (click)="uiStore.removeToast(toast.id)"
            class="text-qs-faint hover:text-qs-ink transition-colors p-1 rounded-md"
            aria-label="Close notification"
          >
            <mat-icon class="text-sm">close</mat-icon>
          </button>
        </div>
      }
    </div>
  `,
  styles: [`
    @keyframes slideUp {
      from { transform: translateY(12px); opacity: 0; }
      to { transform: translateY(0); opacity: 1; }
    }
    .animate-slide-up {
      animation: slideUp 180ms cubic-bezier(.2, .7, .2, 1) forwards;
    }
  `]
})
export class ToastContainerComponent {
  readonly uiStore = inject(UIStore);
}
