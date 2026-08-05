import { Injectable, signal, computed } from '@angular/core';
import { ThemeMode, applyTheme, getStoredTheme } from '../../theme/theme';

export type ToolId = 'select' | 'crop' | 'bg-remove' | 'enhance' | 'filters' | 'convert';

export interface Toast {
  id: string;
  type: 'ok' | 'warn' | 'danger';
  title: string;
  message: string;
}

export interface CanvasViewportState {
  zoom: number; // e.g. 1.0 = 100%
  panX: number;
  panY: number;
  showBeforeAfter: boolean;
  splitPosition: number; // 0..100%
  showGrid: boolean;
  showDimensions: boolean;
  showCheckerboard: boolean;
  isPeekingOriginal: boolean;
}

export interface ProcessingState {
  active: boolean;
  progress: number; // 0..1
  taskName: string;
}

export interface UserProfile {
  name: string;
  email: string;
  provider: 'google' | 'drive' | 'onedrive' | 'local' | 'github';
  isAuthenticated: boolean;
  role?: string;
  avatarUrl?: string;
}

export type ViewMode = 'editor' | 'cover-studio' | 'suite-hub' | 'admin';

@Injectable({
  providedIn: 'root',
})
export class UIStore {
  readonly activeView = signal<ViewMode>('editor');
  readonly showAuthModal = signal<boolean>(false);
  readonly showTemplatesModal = signal<boolean>(false);
  readonly showBatchModal = signal<boolean>(false);
  readonly showPerfDashboard = signal<boolean>(true);
  readonly selectedSuiteCard = signal<Record<string, unknown> | null>(null);

  readonly currentUser = signal<UserProfile | null>({
    name: 'Jawad-Ul-Hadi',
    email: 'jawadulhadicc@gmail.com',
    provider: 'google',
    isAuthenticated: true,
    role: 'Backend Lead & Solution Architect',
  });

  readonly activeTool = signal<ToolId>('select');
  readonly activeBackend = signal<'webgpu' | 'webgl' | 'wasm'>('webgl');
  readonly themeMode = signal<ThemeMode>(getStoredTheme());
  readonly mode = signal<'photo' | 'video'>('photo');
  readonly toasts = signal<Toast[]>([]);
  readonly inspectorCollapsed = signal<boolean>(false);

  readonly canvasState = signal<CanvasViewportState>({
    zoom: 1.0,
    panX: 0,
    panY: 0,
    showBeforeAfter: false,
    splitPosition: 50,
    showGrid: false,
    showDimensions: true,
    showCheckerboard: true,
    isPeekingOriginal: false,
  });

  readonly processing = signal<ProcessingState>({
    active: false,
    progress: 0,
    taskName: '',
  });

  readonly isProcessing = computed(() => this.processing().active);

  constructor() {
    applyTheme(this.themeMode());
  }

  setTool(tool: ToolId): void {
    this.activeTool.set(tool);
    if (this.inspectorCollapsed()) {
      this.inspectorCollapsed.set(false);
    }
  }

  setTheme(mode: ThemeMode): void {
    this.themeMode.set(mode);
    applyTheme(mode);
  }

  setMode(mode: 'photo' | 'video'): void {
    this.mode.set(mode);
    if (mode === 'video') {
      this.showToast('warn', 'Video Mode', 'Video timeline surface active (Phase 2 preview).');
    }
  }

  toggleInspector(): void {
    this.inspectorCollapsed.update((v) => !v);
  }

  showToast(type: 'ok' | 'warn' | 'danger', title: string, message: string): void {
    const toast: Toast = {
      id: `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type,
      title,
      message,
    };
    this.toasts.update((current) => [...current, toast]);

    setTimeout(() => {
      this.removeToast(toast.id);
    }, 4500);
  }

  removeToast(id: string): void {
    this.toasts.update((current) => current.filter((t) => t.id !== id));
  }

  updateCanvas(patch: Partial<CanvasViewportState>): void {
    this.canvasState.update((current) => ({ ...current, ...patch }));
  }

  resetViewport(): void {
    this.canvasState.update((current) => ({
      ...current,
      zoom: 1.0,
      panX: 0,
      panY: 0,
    }));
  }

  startProcessing(taskName: string): void {
    this.processing.set({
      active: true,
      progress: 0.1,
      taskName,
    });
  }

  updateProgress(progress: number): void {
    this.processing.update((state) => ({
      ...state,
      progress: Math.min(1.0, Math.max(0, progress)),
    }));
  }

  setView(view: ViewMode): void {
    this.activeView.set(view);
  }

  openAuthModal(): void {
    this.showAuthModal.set(true);
  }

  closeAuthModal(): void {
    this.showAuthModal.set(false);
  }

  openTemplatesModal(): void {
    this.showTemplatesModal.set(true);
  }

  closeTemplatesModal(): void {
    this.showTemplatesModal.set(false);
  }

  openBatchModal(): void {
    this.showBatchModal.set(true);
  }

  closeBatchModal(): void {
    this.showBatchModal.set(false);
  }

  togglePerfDashboard(): void {
    this.showPerfDashboard.update((v) => !v);
  }

  loginUser(user: UserProfile): void {
    this.currentUser.set(user);
    this.closeAuthModal();
    this.showToast('ok', 'Authentication Successful', `Welcome back, ${user.name}! Signed in via ${user.provider.toUpperCase()}.`);
  }

  logoutUser(): void {
    this.currentUser.set(null);
    this.showToast('warn', 'Signed Out', 'You have been signed out of Qeloma Studio.');
  }

  selectSuiteCard(card: Record<string, unknown>): void {
    this.selectedSuiteCard.set(card);
  }

  clearSelectedSuiteCard(): void {
    this.selectedSuiteCard.set(null);
  }

  stopProcessing(): void {
    this.processing.set({
      active: false,
      progress: 0,
      taskName: '',
    });
  }
}
