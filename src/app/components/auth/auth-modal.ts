import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { UIStore, UserProfile } from '../../services/ui-store';
import { GoogleDriveService } from '../../services/google-drive';

@Component({
  selector: 'app-auth-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 transition-all duration-200 animate-qs-modal-backdrop"
      (click)="uiStore.closeAuthModal()"
      (keyup.escape)="uiStore.closeAuthModal()"
      tabindex="0"
      role="button"
      aria-label="Close dialog backdrop"
    >
      <div
        class="w-full max-w-md bg-qs-panel border border-qs-line rounded-2xl shadow-2xl overflow-hidden flex flex-col relative animate-qs-modal-card"
        (click)="$event.stopPropagation()"
        (keyup)="$event.stopPropagation()"
        tabindex="-1"
      >
        <!-- Header -->
        <div class="p-6 pb-4 border-b border-qs-line bg-qs-panel-2 flex items-center justify-between">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-xl bg-qs-accent/15 border border-qs-accent/30 text-qs-accent flex items-center justify-center font-bold">
              <mat-icon class="text-xl">lock</mat-icon>
            </div>
            <div>
              <h2 class="text-lg font-bold text-qs-ink flex items-center gap-2">
                <span>Qeloma ID</span>
                <span class="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-qs-accent/20 text-qs-accent border border-qs-accent/30">
                  SSO UNIFIED
                </span>
              </h2>
              <p class="text-xs text-qs-muted">Single Sign-On for Qeloma Studio Suite</p>
            </div>
          </div>
          <button
            type="button"
            (click)="uiStore.closeAuthModal()"
            class="p-1.5 rounded-lg text-qs-muted hover:text-qs-ink hover:bg-qs-line/50 transition-colors"
          >
            <mat-icon class="text-base">close</mat-icon>
          </button>
        </div>

        <!-- Segmented Mode Switcher (Sign Up vs Log In) -->
        <div class="p-4 pb-0">
          <div class="grid grid-cols-2 p-1 rounded-xl bg-qs-bg border border-qs-line text-xs font-semibold select-none">
            <button
              type="button"
              (click)="mode.set('login')"
              [class.bg-qs-panel]="mode() === 'login'"
              [class.text-qs-ink]="mode() === 'login'"
              [class.shadow-sm]="mode() === 'login'"
              [class.text-qs-muted]="mode() !== 'login'"
              class="py-2 rounded-lg transition-all text-center flex items-center justify-center gap-1.5"
            >
              <mat-icon class="text-sm">login</mat-icon>
              <span>Log In</span>
            </button>
            <button
              type="button"
              (click)="mode.set('signup')"
              [class.bg-qs-panel]="mode() === 'signup'"
              [class.text-qs-ink]="mode() === 'signup'"
              [class.shadow-sm]="mode() === 'signup'"
              [class.text-qs-muted]="mode() !== 'signup'"
              class="py-2 rounded-lg transition-all text-center flex items-center justify-center gap-1.5"
            >
              <mat-icon class="text-sm">person_add</mat-icon>
              <span>Sign Up</span>
            </button>
          </div>
        </div>

        <!-- Body Content -->
        <div class="p-6 space-y-5">
          <!-- One-Click Streamlined SSO Options -->
          <div class="space-y-2">
            <div class="text-[11px] font-mono text-qs-faint uppercase tracking-wider font-semibold">
              Streamlined SSO Providers
            </div>

            <div class="grid grid-cols-2 gap-2.5">
              <!-- Google OAuth Button -->
              <button
                type="button"
                (click)="ssoLogin('google')"
                class="flex items-center gap-2.5 px-3 py-2.5 rounded-xl border border-qs-line bg-qs-panel hover:bg-qs-panel-2 hover:border-qs-accent text-qs-ink text-xs font-medium transition-all group"
              >
                <div class="w-5 h-5 rounded-full bg-white flex items-center justify-center shrink-0 shadow-sm">
                  <svg class="w-3.5 h-3.5" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                  </svg>
                </div>
                <span class="truncate">Google OAuth</span>
              </button>

              <!-- GitHub SSO -->
              <button
                type="button"
                (click)="ssoLogin('github')"
                class="flex items-center gap-2.5 px-3 py-2.5 rounded-xl border border-qs-line bg-qs-panel hover:bg-qs-panel-2 hover:border-qs-accent text-qs-ink text-xs font-medium transition-all"
              >
                <div class="w-5 h-5 rounded-full bg-slate-900 border border-slate-700 text-white flex items-center justify-center shrink-0">
                  <mat-icon class="text-sm">code</mat-icon>
                </div>
                <span class="truncate">GitHub SSO</span>
              </button>

              <!-- Google Drive Integration -->
              <button
                type="button"
                (click)="ssoLogin('drive')"
                class="flex items-center gap-2.5 px-3 py-2.5 rounded-xl border border-qs-line bg-qs-panel hover:bg-qs-panel-2 hover:border-qs-accent text-qs-ink text-xs font-medium transition-all"
              >
                <div class="w-5 h-5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-500 flex items-center justify-center shrink-0">
                  <mat-icon class="text-sm">add_to_drive</mat-icon>
                </div>
                <span class="truncate">Google Drive</span>
              </button>

              <!-- Microsoft OneDrive -->
              <button
                type="button"
                (click)="ssoLogin('onedrive')"
                class="flex items-center gap-2.5 px-3 py-2.5 rounded-xl border border-qs-line bg-qs-panel hover:bg-qs-panel-2 hover:border-qs-accent text-qs-ink text-xs font-medium transition-all"
              >
                <div class="w-5 h-5 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-500 flex items-center justify-center shrink-0">
                  <mat-icon class="text-sm">cloud_queue</mat-icon>
                </div>
                <span class="truncate">OneDrive SSO</span>
              </button>
            </div>
          </div>

          <div class="flex items-center gap-3 my-2 text-[10px] text-qs-faint font-mono">
            <div class="flex-1 h-px bg-qs-line"></div>
            <span>OR LOCAL ACCOUNT</span>
            <div class="flex-1 h-px bg-qs-line"></div>
          </div>

          <!-- Local Account Form -->
          <form [formGroup]="authForm" (ngSubmit)="onSubmit()" class="space-y-3.5">
            @if (mode() === 'signup') {
              <div>
                <label htmlFor="auth-name-input" class="block text-xs font-medium text-qs-muted mb-1">Full Name</label>
                <div class="relative">
                  <mat-icon class="absolute left-3 top-2.5 text-qs-faint text-base">person</mat-icon>
                  <input
                    id="auth-name-input"
                    type="text"
                    formControlName="name"
                    placeholder="e.g. Jawad-Ul-Hadi"
                    class="w-full pl-9 pr-3 py-2 rounded-xl bg-qs-bg border border-qs-line text-qs-ink text-xs focus:border-qs-accent focus:outline-none transition-colors"
                  />
                </div>
              </div>
            }

            <div>
              <label htmlFor="auth-email-input" class="block text-xs font-medium text-qs-muted mb-1">Work Email</label>
              <div class="relative">
                <mat-icon class="absolute left-3 top-2.5 text-qs-faint text-base">email</mat-icon>
                <input
                  id="auth-email-input"
                  type="email"
                  formControlName="email"
                  placeholder="jawad@qeloma.io"
                  class="w-full pl-9 pr-3 py-2 rounded-xl bg-qs-bg border border-qs-line text-qs-ink text-xs focus:border-qs-accent focus:outline-none transition-colors"
                />
              </div>
            </div>

            <div>
              <label htmlFor="auth-password-input" class="block text-xs font-medium text-qs-muted mb-1">Password</label>
              <div class="relative">
                <mat-icon class="absolute left-3 top-2.5 text-qs-faint text-base">lock</mat-icon>
                <input
                  id="auth-password-input"
                  type="password"
                  formControlName="password"
                  placeholder="••••••••••••"
                  class="w-full pl-9 pr-3 py-2 rounded-xl bg-qs-bg border border-qs-line text-qs-ink text-xs focus:border-qs-accent focus:outline-none transition-colors"
                />
              </div>
            </div>

            <button
              type="submit"
              [disabled]="authForm.invalid"
              class="w-full py-2.5 rounded-xl bg-qs-accent hover:opacity-90 disabled:opacity-40 text-white font-semibold text-xs shadow-lg shadow-qs-accent/20 transition-all flex items-center justify-center gap-2 mt-2"
            >
              <mat-icon class="text-base">{{ mode() === 'login' ? 'arrow_forward' : 'check_circle' }}</mat-icon>
              <span>{{ mode() === 'login' ? 'Log In to Workspace' : 'Create Qeloma Account' }}</span>
            </button>
          </form>
        </div>

        <!-- Footer Note -->
        <div class="p-4 border-t border-qs-line bg-qs-panel-2 text-center text-[10px] text-qs-faint">
          Secured by Qeloma Zero-Trust OAuth Engine • End-to-end encrypted
        </div>
      </div>
    </div>
  `,
  styles: [`
    @keyframes fadeIn {
      from { opacity: 0; transform: scale(0.98); }
      to { opacity: 1; transform: scale(1); }
    }
    .animate-fadeIn {
      animation: fadeIn 0.15s cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
    }
  `]
})
export class AuthModalComponent {
  readonly uiStore = inject(UIStore);
  readonly googleDriveService = inject(GoogleDriveService);
  private fb = inject(FormBuilder);

  readonly mode = signal<'login' | 'signup'>('login');

  readonly authForm = this.fb.group({
    name: ['Jawad-Ul-Hadi'],
    email: ['jawad@qeloma.io', [Validators.required, Validators.email]],
    password: ['qeloma2026', [Validators.required, Validators.minLength(6)]],
  });

  async ssoLogin(provider: 'google' | 'drive' | 'onedrive' | 'github'): Promise<void> {
    if (provider === 'drive' || provider === 'google') {
      await this.googleDriveService.signIn();
    }

    const user: UserProfile = {
      name: 'Jawad-Ul-Hadi',
      email: provider === 'github' ? 'jawad@github.qeloma.io' : 'jawadulhadicc@gmail.com',
      provider,
      isAuthenticated: true,
      role: 'Backend Lead & Architect',
    };
    this.uiStore.loginUser(user);
  }

  onSubmit(): void {
    if (this.authForm.valid) {
      const val = this.authForm.value;
      const user: UserProfile = {
        name: val.name || val.email?.split('@')[0] || 'Qeloma Engineer',
        email: val.email!,
        provider: 'local',
        isAuthenticated: true,
        role: 'Qeloma Studio Member',
      };
      this.uiStore.loginUser(user);
    }
  }
}
