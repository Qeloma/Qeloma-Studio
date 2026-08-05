import { ChangeDetectionStrategy, Component, ElementRef, ViewChild, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { UIStore } from '../../services/ui-store';

export interface AccentOption {
  name: string;
  colorHex: string;
  glowClass: string;
}

export interface PresetItem {
  id: string;
  name: string;
  title: string;
  tag: string;
  sub: string;
  color: string;
  category: 'Social' | 'GitHub' | 'OpenGraph' | 'Personal Branding' | 'Community Engagement' | 'Project Showcase';
  dimensions: string;
}

export interface StyleOption {
  typography: 'mono' | 'serif' | 'sans' | 'tech';
  gradientStyle: 'linear' | 'radial' | 'mesh' | 'solid';
  bgStartHex: string;
  bgEndHex: string;
  patternOverlay: 'grid' | 'dots' | 'diagonal' | 'none';
}

@Component({
  selector: 'app-cover-studio',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex-1 flex flex-col h-full w-full overflow-y-auto bg-qs-bg text-qs-ink qs-grid-mesh p-4 md:p-8">
      <!-- Top Navigation & Title -->
      <div class="max-w-6xl mx-auto w-full flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6">
        <div>
          <div class="flex items-center gap-2 mb-1">
            <button
              type="button"
              (click)="uiStore.setView('editor')"
              class="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-qs-panel border border-qs-line hover:border-qs-accent text-qs-muted hover:text-qs-ink text-xs transition-all"
            >
              <mat-icon class="text-sm">arrow_back</mat-icon>
              <span>Back to Editor</span>
            </button>
            <span class="text-qs-faint">•</span>
            <span class="text-xs font-mono font-semibold text-qs-accent flex items-center gap-1">
              <span class="w-2 h-2 rounded-full bg-qs-accent animate-pulse"></span>
              QELOMA COVER STUDIO
            </span>
          </div>
          <h1 class="text-2xl md:text-3xl font-extrabold tracking-tight text-qs-ink flex items-center gap-3">
            <span>Universal Cover Studio Banner & Graphic Generator</span>
          </h1>
          <p class="text-xs text-qs-muted mt-1 max-w-2xl">
            Multi-platform canvas preset generator for Twitter/X Headers, LinkedIn Banners, YouTube Banners, OpenGraph Cards, Twitch Headers, and GitHub repository covers.
          </p>
        </div>

        <!-- Action Controls -->
        <div class="flex items-center gap-3 shrink-0">
          <button
            type="button"
            (click)="copySvgToClipboard()"
            class="px-3.5 py-2 rounded-xl bg-qs-panel border border-qs-line hover:border-qs-accent text-qs-ink text-xs font-semibold flex items-center gap-2 transition-all shadow-sm"
          >
            <mat-icon class="text-base text-qs-accent">content_copy</mat-icon>
            <span>Copy SVG Code</span>
          </button>

          <button
            type="button"
            (click)="exportPng()"
            class="px-4 py-2 rounded-xl bg-qs-accent hover:opacity-90 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-qs-accent/25 transition-all"
          >
            <mat-icon class="text-base">download</mat-icon>
            <span>Export PNG Banner</span>
          </button>
        </div>
      </div>

      <!-- Category Switcher Filter Tabs -->
      <div class="max-w-6xl mx-auto w-full mb-6 border-b border-qs-line pb-3 flex items-center gap-2 overflow-x-auto scrollbar-none">
        <span class="text-xs font-bold uppercase tracking-wider text-qs-muted mr-2 shrink-0">Category:</span>
        @for (cat of categories; track cat) {
          <button
            type="button"
            (click)="activeCategory.set(cat)"
            class="px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all shrink-0 cursor-pointer"
            [ngClass]="{
              'bg-qs-accent text-white shadow-md shadow-qs-accent/20': activeCategory() === cat,
              'bg-qs-panel text-qs-muted hover:text-qs-ink hover:bg-qs-panel-2 border border-qs-line': activeCategory() !== cat
            }"
          >
            {{ cat }}
          </button>
        }
      </div>

      <div class="max-w-6xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <!-- Live Banner Preview Canvas (7 Cols) -->
        <div class="lg:col-span-8 flex flex-col gap-4">
          <div class="text-xs font-mono font-semibold text-qs-muted flex items-center justify-between">
            <span class="uppercase">LIVE PREVIEW ({{ activePresetDimensions() }})</span>
            <span class="text-[11px] text-qs-faint">Active Category: {{ activeCategory() }}</span>
          </div>

          <!-- Banner Container with exact Qeloma Styling -->
          <div
            #bannerContainer
            class="w-full aspect-[1200/630] rounded-2xl overflow-hidden relative border border-white/10 shadow-2xl flex flex-col justify-between p-8 md:p-12 transition-all duration-300"
            [style.background]="getCanvasBackground()"
          >
            <!-- Background Fine Pattern Overlay -->
            @if (activeStyle().patternOverlay === 'grid') {
              <div
                class="absolute inset-0 pointer-events-none opacity-40"
                style="background-image: linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px); background-size: 32px 32px;"
              ></div>
            } @else if (activeStyle().patternOverlay === 'dots') {
              <div
                class="absolute inset-0 pointer-events-none opacity-30"
                style="background-image: radial-gradient(rgba(255,255,255,0.15) 1px, transparent 1px); background-size: 24px 24px;"
              ></div>
            }

            <!-- Radial Glow Aura -->
            @if (activeStyle().gradientStyle === 'radial') {
              <div
                class="absolute top-1/2 left-1/3 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full pointer-events-none blur-3xl opacity-30 transition-all duration-500"
                [style.background]="activeAccent().colorHex"
              ></div>
            }

            <!-- Top Header Label -->
            <div class="relative z-10 flex items-center justify-between">
              <div class="flex items-center gap-2.5">
                <span
                  class="w-3 h-3 rounded-full shadow-md"
                  [style.background-color]="activeAccent().colorHex"
                ></span>
                <span
                  class="text-xs md:text-sm tracking-widest text-white/90 uppercase"
                  [ngClass]="{
                    'font-mono font-bold': activeStyle().typography === 'mono',
                    'font-serif': activeStyle().typography === 'serif',
                    'font-sans font-extrabold': activeStyle().typography === 'sans',
                    'font-mono tracking-tight': activeStyle().typography === 'tech'
                  }"
                >
                  QELOMA <span class="ml-1 opacity-80">{{ tagLabel() }}</span>
                </span>
              </div>

              <!-- Top Right Status Pill -->
              <div class="px-3 py-1 rounded-full bg-black/40 border border-white/10 text-[10px] font-mono text-white/70 flex items-center gap-1.5 backdrop-blur-md">
                <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                <span>OPEN SOURCE SUITE</span>
              </div>
            </div>

            <!-- Main Title & Icon Section -->
            <div class="relative z-10 my-auto flex items-center gap-6 md:gap-8">
              <!-- Left Lens Icon Box -->
              <div class="w-24 h-24 md:w-32 md:h-32 rounded-2xl bg-slate-950 border border-white/15 p-3 flex flex-col items-center justify-center relative shadow-2xl shrink-0 group">
                <div
                  class="w-2 h-2 rounded-full absolute top-3 left-1/2 -translate-x-1/2"
                  [style.background-color]="activeAccent().colorHex"
                ></div>

                <div class="w-14 h-14 md:w-18 md:h-18 rounded-full border-2 border-white/90 flex items-center justify-center relative shadow-inner">
                  <div class="w-4 h-4 rounded-full bg-white/20 border border-white/40"></div>
                  <div
                    class="absolute -bottom-1 -right-1 w-5 h-1 rounded-full rotate-45 transform origin-top-left shadow-sm"
                    [style.background-color]="activeAccent().colorHex"
                  ></div>
                </div>

                <div class="absolute inset-0 rounded-2xl bg-gradient-to-tr from-transparent via-white/5 to-transparent opacity-50 pointer-events-none"></div>
              </div>

              <!-- Right Text Content -->
              <div class="flex flex-col gap-2 min-w-0">
                <h2
                  class="text-2xl md:text-4xl lg:text-5xl text-white tracking-tight leading-none drop-shadow-md truncate"
                  [ngClass]="{
                    'font-mono font-extrabold': activeStyle().typography === 'mono',
                    'font-serif font-normal': activeStyle().typography === 'serif',
                    'font-sans font-black': activeStyle().typography === 'sans',
                    'font-mono font-bold tracking-wider': activeStyle().typography === 'tech'
                  }"
                >
                  {{ repoTitle() }}
                </h2>

                <div
                  class="h-1.5 w-24 md:w-36 rounded-full my-1 shadow-sm transition-all duration-300"
                  [style.background-color]="activeAccent().colorHex"
                ></div>

                <p class="text-xs md:text-sm text-slate-300/90 leading-relaxed max-w-xl line-clamp-2">
                  {{ subtitle() }}
                </p>
              </div>
            </div>

            <!-- Bottom Dots & URL Footer -->
            <div class="relative z-10 flex items-center justify-between border-t border-white/10 pt-4">
              <div class="flex items-center gap-1 text-xs">
                <span class="w-2.5 h-2.5 rounded-full opacity-90" [style.background-color]="activeAccent().colorHex"></span>
                <span class="w-2.5 h-2.5 rounded-full opacity-70" [style.background-color]="activeAccent().colorHex"></span>
                <span class="w-2.5 h-2.5 rounded-full opacity-50" [style.background-color]="activeAccent().colorHex"></span>
                <span class="w-2.5 h-2.5 rounded-full opacity-30" [style.background-color]="activeAccent().colorHex"></span>
              </div>

              <div class="text-xs md:text-sm font-mono font-semibold text-white/80 tracking-wide flex items-center gap-2">
                <span>{{ repoUrl() }}</span>
                <mat-icon class="text-sm opacity-60">open_in_new</mat-icon>
              </div>
            </div>
          </div>

          <!-- Filtered Presets Selection Cards Grid -->
          <div class="mt-2 bg-qs-panel border border-qs-line rounded-2xl p-4">
            <span class="text-[11px] font-mono text-qs-faint uppercase tracking-wider font-semibold block mb-3">
              Preset Templates ({{ filteredPresets().length }})
            </span>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              @for (p of filteredPresets(); track p.id) {
                <button
                  type="button"
                  (click)="applyPreset(p)"
                  class="p-3.5 rounded-xl border border-qs-line bg-qs-panel-2 hover:border-qs-accent hover:bg-qs-panel cursor-pointer transition-all duration-300 hover:scale-[1.02] hover:-translate-y-0.5 hover:shadow-xl text-left flex flex-col justify-between group"
                >
                  <div>
                    <div class="flex items-center justify-between mb-1">
                      <div class="flex items-center gap-2">
                        <span class="w-2.5 h-2.5 rounded-full shadow-sm" [style.background-color]="p.color"></span>
                        <span class="text-xs font-bold text-qs-ink group-hover:text-qs-accent transition-colors">{{ p.name }}</span>
                      </div>
                      <span class="px-1.5 py-0.2 rounded text-[9px] font-mono uppercase bg-qs-bg border border-qs-line text-qs-faint">
                        {{ p.dimensions }}
                      </span>
                    </div>
                    <p class="text-[11px] text-qs-muted line-clamp-2 leading-relaxed">
                      {{ p.sub }}
                    </p>
                  </div>
                  <div class="mt-2 text-[10px] font-mono text-qs-faint uppercase flex items-center gap-1">
                    <span>Category: {{ p.category }}</span>
                  </div>
                </button>
              }
            </div>
          </div>
        </div>

        <!-- Customization Side-Panel Controls (4 Cols) -->
        <div class="lg:col-span-4 bg-qs-panel border border-qs-line rounded-2xl p-6 space-y-6">
          <div class="border-b border-qs-line pb-3 flex items-center justify-between">
            <h3 class="text-sm font-bold text-qs-ink flex items-center gap-2">
              <mat-icon class="text-qs-accent text-base">palette</mat-icon>
              <span>Banner Styles Side-Panel</span>
            </h3>
          </div>

          <!-- Section 1: Typography Selection -->
          <div class="space-y-2">
            <span class="block text-xs font-bold uppercase tracking-wider text-qs-muted">
              Typography Font Pair
            </span>
            <div class="grid grid-cols-2 gap-2">
              <button
                type="button"
                (click)="setTypography('mono')"
                class="px-2.5 py-2 rounded-xl border text-xs font-mono font-semibold transition-all text-left"
                [ngClass]="activeStyle().typography === 'mono' ? 'border-qs-accent bg-qs-accent-weak/30 text-qs-ink' : 'border-qs-line bg-qs-bg text-qs-muted hover:text-qs-ink'"
              >
                Monospace Display
              </button>
              <button
                type="button"
                (click)="setTypography('serif')"
                class="px-2.5 py-2 rounded-xl border text-xs font-serif font-semibold transition-all text-left"
                [ngClass]="activeStyle().typography === 'serif' ? 'border-qs-accent bg-qs-accent-weak/30 text-qs-ink' : 'border-qs-line bg-qs-bg text-qs-muted hover:text-qs-ink'"
              >
                Serif Elegant
              </button>
              <button
                type="button"
                (click)="setTypography('sans')"
                class="px-2.5 py-2 rounded-xl border text-xs font-sans font-bold transition-all text-left"
                [ngClass]="activeStyle().typography === 'sans' ? 'border-qs-accent bg-qs-accent-weak/30 text-qs-ink' : 'border-qs-line bg-qs-bg text-qs-muted hover:text-qs-ink'"
              >
                Sans Precision
              </button>
              <button
                type="button"
                (click)="setTypography('tech')"
                class="px-2.5 py-2 rounded-xl border text-xs font-mono tracking-tight transition-all text-left"
                [ngClass]="activeStyle().typography === 'tech' ? 'border-qs-accent bg-qs-accent-weak/30 text-qs-ink' : 'border-qs-line bg-qs-bg text-qs-muted hover:text-qs-ink'"
              >
                Technical Slab
              </button>
            </div>
          </div>

          <!-- Section 2: Color Palette Presets -->
          <div class="space-y-2">
            <span class="block text-xs font-bold uppercase tracking-wider text-qs-muted">Accent Color Palette</span>
            <div class="grid grid-cols-5 gap-2">
              @for (acc of accents; track acc.name) {
                <button
                  type="button"
                  (click)="activeAccent.set(acc)"
                  [class.ring-2]="activeAccent().name === acc.name"
                  [class.ring-white]="activeAccent().name === acc.name"
                  class="h-8 rounded-xl flex items-center justify-center transition-all shadow-sm"
                  [style.background-color]="acc.colorHex"
                  [title]="acc.name"
                >
                  @if (activeAccent().name === acc.name) {
                    <mat-icon class="text-white text-sm font-bold">check</mat-icon>
                  }
                </button>
              }
            </div>
          </div>

          <!-- Section 3: Background Gradient Tools -->
          <div class="space-y-3">
            <span class="block text-xs font-bold uppercase tracking-wider text-qs-muted">Background Gradient & Pattern</span>
            <div class="grid grid-cols-2 gap-2">
              <button
                type="button"
                (click)="setGradientStyle('linear')"
                class="px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-all"
                [ngClass]="activeStyle().gradientStyle === 'linear' ? 'border-qs-accent bg-qs-accent-weak/30 text-qs-ink' : 'border-qs-line bg-qs-bg text-qs-muted'"
              >
                Linear Dark
              </button>
              <button
                type="button"
                (click)="setGradientStyle('radial')"
                class="px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-all"
                [ngClass]="activeStyle().gradientStyle === 'radial' ? 'border-qs-accent bg-qs-accent-weak/30 text-qs-ink' : 'border-qs-line bg-qs-bg text-qs-muted'"
              >
                Radial Glow Aura
              </button>
            </div>

            <!-- Overlay Pattern Picker -->
            <div class="flex items-center gap-2 pt-1">
              <span class="text-xs text-qs-muted font-medium">Overlay Mesh:</span>
              <button
                type="button"
                (click)="setPatternOverlay('grid')"
                class="px-2 py-1 rounded text-[11px] font-mono border"
                [ngClass]="activeStyle().patternOverlay === 'grid' ? 'border-qs-accent text-qs-accent bg-qs-accent-weak/20' : 'border-qs-line text-qs-faint'"
              >
                Grid
              </button>
              <button
                type="button"
                (click)="setPatternOverlay('dots')"
                class="px-2 py-1 rounded text-[11px] font-mono border"
                [ngClass]="activeStyle().patternOverlay === 'dots' ? 'border-qs-accent text-qs-accent bg-qs-accent-weak/20' : 'border-qs-line text-qs-faint'"
              >
                Dots
              </button>
              <button
                type="button"
                (click)="setPatternOverlay('none')"
                class="px-2 py-1 rounded text-[11px] font-mono border"
                [ngClass]="activeStyle().patternOverlay === 'none' ? 'border-qs-accent text-qs-accent bg-qs-accent-weak/20' : 'border-qs-line text-qs-faint'"
              >
                None
              </button>
            </div>
          </div>

          <!-- Section 4: Content Inputs -->
          <div class="space-y-3 pt-3 border-t border-qs-line">
            <!-- Title Field -->
            <div>
              <label htmlFor="repo-title-input" class="block text-xs font-semibold text-qs-muted mb-1">Repository Title</label>
              <input
                id="repo-title-input"
                type="text"
                [(ngModel)]="repoTitle"
                placeholder="e.g. qeloma-cover-studio"
                class="w-full px-3 py-2 rounded-xl bg-qs-bg border border-qs-line text-qs-ink text-xs font-mono focus:border-qs-accent focus:outline-none transition-colors"
              />
            </div>

            <!-- Tag / Category Label -->
            <div>
              <label htmlFor="tag-label-input" class="block text-xs font-semibold text-qs-muted mb-1">Category / Tag Label</label>
              <input
                id="tag-label-input"
                type="text"
                [(ngModel)]="tagLabel"
                placeholder="e.g. COVER STUDIO"
                class="w-full px-3 py-2 rounded-xl bg-qs-bg border border-qs-line text-qs-ink text-xs font-mono uppercase focus:border-qs-accent focus:outline-none transition-colors"
              />
            </div>

            <!-- Subtitle Field -->
            <div>
              <label htmlFor="subtitle-input" class="block text-xs font-semibold text-qs-muted mb-1">Subtitle / Description</label>
              <textarea
                id="subtitle-input"
                rows="3"
                [(ngModel)]="subtitle"
                placeholder="Enter brief description..."
                class="w-full px-3 py-2 rounded-xl bg-qs-bg border border-qs-line text-qs-ink text-xs focus:border-qs-accent focus:outline-none transition-colors resize-none"
              ></textarea>
            </div>

            <!-- Repository URL -->
            <div>
              <label htmlFor="repo-url-input" class="block text-xs font-semibold text-qs-muted mb-1">Link URL</label>
              <input
                id="repo-url-input"
                type="text"
                [(ngModel)]="repoUrl"
                placeholder="github.com/qeloma"
                class="w-full px-3 py-2 rounded-xl bg-qs-bg border border-qs-line text-qs-ink text-xs font-mono focus:border-qs-accent focus:outline-none transition-colors"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class CoverStudioGeneratorComponent {
  readonly uiStore = inject(UIStore);

  @ViewChild('bannerContainer') bannerRef!: ElementRef<HTMLDivElement>;

  readonly repoTitle = signal<string>('qeloma-cover-studio');
  readonly tagLabel = signal<string>('COVER STUDIO');
  readonly subtitle = signal<string>(
    'Design & export branded repository covers — a reusable social-card generator for the Qeloma family.'
  );
  readonly repoUrl = signal<string>('github.com/qeloma');

  readonly categories = [
    'All',
    'Social',
    'GitHub',
    'OpenGraph',
    'Personal Branding',
    'Community Engagement',
    'Project Showcase',
  ];

  readonly activeCategory = signal<string>('All');

  readonly accents: AccentOption[] = [
    { name: 'Orange', colorHex: '#f97316', glowClass: 'qs-glow-orange' },
    { name: 'Teal', colorHex: '#14b8a6', glowClass: 'qs-glow-teal' },
    { name: 'Coral', colorHex: '#f43f5e', glowClass: 'qs-glow-coral' },
    { name: 'Amber', colorHex: '#f59e0b', glowClass: 'qs-glow-amber' },
    { name: 'Emerald', colorHex: '#10b981', glowClass: 'qs-glow-emerald' },
    { name: 'Blue', colorHex: '#3b82f6', glowClass: 'qs-glow-blue' },
    { name: 'Purple', colorHex: '#a855f7', glowClass: 'qs-glow-purple' },
    { name: 'Pink', colorHex: '#ec4899', glowClass: 'qs-glow-pink' },
    { name: 'Indigo', colorHex: '#6366f1', glowClass: 'qs-glow-indigo' },
  ];

  readonly activeAccent = signal<AccentOption>(this.accents[0]);

  readonly activeStyle = signal<StyleOption>({
    typography: 'mono',
    gradientStyle: 'linear',
    bgStartHex: '#0b1320',
    bgEndHex: '#111e33',
    patternOverlay: 'grid',
  });

  readonly allPresets: PresetItem[] = [
    {
      id: 'p1',
      name: 'GitHub Repository Social Preview',
      title: 'qeloma-lens-studio',
      tag: 'GITHUB SOCIAL CARD',
      sub: 'Official GitHub Open Graph card for repository links, social media preview, and docs headers.',
      color: '#f97316',
      category: 'GitHub',
      dimensions: '1200x640',
    },
    {
      id: 'gh2',
      name: 'GitHub README Hero Banner',
      title: 'Qeloma OpenSource Engine',
      tag: 'GITHUB README HERO',
      sub: 'High-impact technical header tailored for top of GitHub repository README.md documentation.',
      color: '#10b981',
      category: 'GitHub',
      dimensions: '1280x640',
    },
    {
      id: 'gh3',
      name: 'GitHub Org & Profile Header',
      title: 'qeloma-architecture',
      tag: 'GITHUB ORG HEADER',
      sub: 'Modern developer profile banner for organization hubs, open-source teams, and contributor showcases.',
      color: '#3b82f6',
      category: 'GitHub',
      dimensions: '1500x500',
    },
    {
      id: 'gh4',
      name: 'GitHub Action / CLI Tool Card',
      title: '@qeloma/cli-toolkit',
      tag: 'GITHUB ACTION & CLI',
      sub: 'Monochrome terminal-style showcase card for developer tooling, npm packages, and CI/CD pipelines.',
      color: '#a855f7',
      category: 'GitHub',
      dimensions: '1200x630',
    },
    {
      id: 'gh5',
      name: 'GitHub Architecture Spec Banner',
      title: 'Qeloma Systems Architecture',
      tag: 'SYSTEMS SPEC',
      sub: 'Technical grid banner with high contrast typography for RFCs, system blueprints, and API docs.',
      color: '#14b8a6',
      category: 'GitHub',
      dimensions: '1200x630',
    },
    {
      id: 'p2',
      name: 'Twitter / X Header Card',
      title: 'Qeloma Open Source Suite',
      tag: 'TWITTER / X HEADER',
      sub: 'High-impact technical banner for developer profiles and social media engagement.',
      color: '#3b82f6',
      category: 'Social',
      dimensions: '1500x500',
    },
    {
      id: 'p3',
      name: 'LinkedIn Thought Leader',
      title: 'AI Document Intelligence',
      tag: 'LINKEDIN BANNER',
      sub: 'Professional executive banner for showcasing technical innovation and engineering leadership.',
      color: '#10b981',
      category: 'Personal Branding',
      dimensions: '1584x396',
    },
    {
      id: 'p4',
      name: 'YouTube Channel Showcase',
      title: 'Qeloma Tech Stream',
      tag: 'YOUTUBE BANNER',
      sub: 'Vibrant channel artwork for video tutorials, product walkthroughs, and live streams.',
      color: '#a855f7',
      category: 'Community Engagement',
      dimensions: '2560x1440',
    },
    {
      id: 'p5',
      name: 'OpenGraph Marketing Card',
      title: 'Qeloma Media Suite',
      tag: 'OPENGRAPH CARD',
      sub: 'Optimized social share preview card for docs, blog posts, and landing page URLs.',
      color: '#14b8a6',
      category: 'OpenGraph',
      dimensions: '1200x630',
    },
    {
      id: 'p6',
      name: 'Lens Studio Showcase',
      title: 'qeloma-lens-studio',
      tag: 'PROJECT SHOWCASE',
      sub: 'Visual inspection & image-analysis workspace — bring subjects into focus, frame by frame.',
      color: '#f43f5e',
      category: 'Project Showcase',
      dimensions: '1200x630',
    },
  ];

  readonly filteredPresets = computed(() => {
    const cat = this.activeCategory();
    if (cat === 'All') return this.allPresets;
    return this.allPresets.filter((p) => p.category === cat);
  });

  readonly activePresetDimensions = computed(() => {
    return '1200 x 630';
  });

  setTypography(t: 'mono' | 'serif' | 'sans' | 'tech'): void {
    this.activeStyle.update((s) => ({ ...s, typography: t }));
  }

  setGradientStyle(g: 'linear' | 'radial' | 'mesh' | 'solid'): void {
    this.activeStyle.update((s) => ({ ...s, gradientStyle: g }));
  }

  setPatternOverlay(p: 'grid' | 'dots' | 'diagonal' | 'none'): void {
    this.activeStyle.update((s) => ({ ...s, patternOverlay: p }));
  }

  getCanvasBackground(): string {
    const st = this.activeStyle();
    if (st.gradientStyle === 'linear') {
      return `linear-gradient(135deg, ${st.bgStartHex} 0%, ${st.bgEndHex} 60%, #0d1728 100%)`;
    }
    return 'linear-gradient(135deg, #0b1320 0%, #111e33 60%, #0d1728 100%)';
  }

  applyPreset(preset: PresetItem): void {
    this.repoTitle.set(preset.title);
    this.tagLabel.set(preset.tag);
    this.subtitle.set(preset.sub);
    const match = this.accents.find((a) => a.colorHex === preset.color);
    if (match) {
      this.activeAccent.set(match);
    }
  }

  copySvgToClipboard(): void {
    const svgCode = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0b1320"/>
      <stop offset="60%" stop-color="#111e33"/>
      <stop offset="100%" stop-color="#0d1728"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <circle cx="400" cy="315" r="250" fill="${this.activeAccent().colorHex}" opacity="0.12" filter="blur(60px)"/>
  
  <circle cx="80" cy="70" r="6" fill="${this.activeAccent().colorHex}"/>
  <text x="96" y="75" font-family="monospace" font-weight="bold" font-size="18" fill="#ffffff">QELOMA ${this.tagLabel()}</text>
  
  <g transform="translate(80, 220)">
    <rect width="120" height="120" rx="20" fill="#030712" stroke="#334155" stroke-width="2"/>
    <circle cx="60" cy="18" r="4" fill="${this.activeAccent().colorHex}"/>
    <circle cx="60" cy="60" r="32" fill="none" stroke="#ffffff" stroke-width="3"/>
    <line x1="82" y1="82" x2="98" y2="98" stroke="${this.activeAccent().colorHex}" stroke-width="5" stroke-linecap="round"/>
  </g>
  
  <text x="240" y="270" font-family="monospace" font-weight="bold" font-size="44" fill="#ffffff">${this.repoTitle()}</text>
  <rect x="240" y="290" width="160" height="6" rx="3" fill="${this.activeAccent().colorHex}"/>
  <text x="240" y="335" font-family="sans-serif" font-size="20" fill="#cbd5e1">${this.subtitle()}</text>
  
  <text x="1120" y="580" font-family="monospace" font-weight="bold" font-size="20" fill="#ffffff" text-anchor="end">${this.repoUrl()}</text>
</svg>`.trim();

    navigator.clipboard.writeText(svgCode);
    this.uiStore.showToast('ok', 'SVG Copied', 'Clean SVG code copied to clipboard for Git repository README!');
  }

  exportPng(): void {
    const svgCode = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0b1320"/>
      <stop offset="60%" stop-color="#111e33"/>
      <stop offset="100%" stop-color="#0d1728"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  
  <circle cx="80" cy="70" r="6" fill="${this.activeAccent().colorHex}"/>
  <text x="98" y="76" font-family="monospace" font-weight="bold" font-size="20" fill="#ffffff">QELOMA ${this.tagLabel()}</text>
  
  <g transform="translate(80, 200)">
    <rect width="130" height="130" rx="22" fill="#030712" stroke="#334155" stroke-width="2"/>
    <circle cx="65" cy="20" r="5" fill="${this.activeAccent().colorHex}"/>
    <circle cx="65" cy="65" r="35" fill="none" stroke="#ffffff" stroke-width="4"/>
    <circle cx="65" cy="65" r="10" fill="rgba(255,255,255,0.2)"/>
    <line x1="88" y1="88" x2="108" y2="108" stroke="${this.activeAccent().colorHex}" stroke-width="6" stroke-linecap="round"/>
  </g>
  
  <text x="250" y="260" font-family="monospace" font-weight="bold" font-size="48" fill="#ffffff">${this.repoTitle()}</text>
  <rect x="250" y="280" width="180" height="7" rx="3.5" fill="${this.activeAccent().colorHex}"/>
  <text x="250" y="330" font-family="sans-serif" font-size="20" fill="#cbd5e1">${this.subtitle()}</text>
  
  <circle cx="80" cy="565" r="5" fill="${this.activeAccent().colorHex}"/>
  <circle cx="95" cy="565" r="5" fill="${this.activeAccent().colorHex}" opacity="0.7"/>
  <circle cx="110" cy="565" r="5" fill="${this.activeAccent().colorHex}" opacity="0.4"/>
  <text x="1120" y="570" font-family="monospace" font-weight="bold" font-size="22" fill="#ffffff" text-anchor="end">${this.repoUrl()}</text>
</svg>`.trim();

    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 630;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    const blob = new Blob([svgCode], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);

    img.onload = () => {
      ctx.drawImage(img, 0, 0);
      URL.revokeObjectURL(url);

      const pngUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = pngUrl;
      a.download = `${this.repoTitle()}-cover.png`;
      a.click();

      this.uiStore.showToast('ok', 'Cover Exported', `Downloaded ${this.repoTitle()}-cover.png (1200x630)`);
    };

    img.src = url;
  }
}

