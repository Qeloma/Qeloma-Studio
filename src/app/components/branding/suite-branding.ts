import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { UIStore } from '../../services/ui-store';

export interface SuiteCardItem {
  id: string;
  name: string;
  dotColor: string;
  tagline: string;
  category: string;
  description: string;
  capabilities: string[];
  status: 'active' | 'beta' | 'preview';
  repoName: string;
}

@Component({
  selector: 'app-suite-branding',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex-1 flex flex-col h-full w-full overflow-y-auto bg-qs-bg text-qs-ink qs-grid-mesh p-4 md:p-12 relative">
      <!-- Top Navigation & Header Controls -->
      <div class="max-w-4xl mx-auto w-full flex items-center justify-between mb-8">
        <button
          type="button"
          (click)="uiStore.setView('editor')"
          class="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-qs-panel border border-qs-line hover:border-qs-accent text-qs-muted hover:text-qs-ink text-xs transition-all shadow-sm"
        >
          <mat-icon class="text-sm">arrow_back</mat-icon>
          <span>Return to Workspace</span>
        </button>

        <div class="flex items-center gap-3">
          <!-- Google AI Studio Marketplace Badge -->
          <div class="px-3 py-1 rounded-full bg-qs-accent/10 border border-qs-accent/30 text-qs-accent text-[11px] font-mono font-semibold flex items-center gap-1.5 shadow-sm">
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2Z"/>
            </svg>
            <span>Published on Google AI Studio Marketplace</span>
          </div>

          <button
            type="button"
            (click)="uiStore.setView('cover-studio')"
            class="px-3.5 py-1.5 rounded-xl bg-qs-accent text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-qs-accent/20 transition-all hover:opacity-90"
          >
            <mat-icon class="text-sm">auto_awesome</mat-icon>
            <span>Cover Generator</span>
          </button>
        </div>
      </div>

      <!-- Main Showcase Header (Matching Reference Image 3) -->
      <div class="max-w-2xl mx-auto text-center flex flex-col items-center my-6">
        <!-- Lens Mark Icon -->
        <button
          type="button"
          (click)="uiStore.setView('cover-studio')"
          class="w-20 h-20 rounded-2xl bg-slate-950 border border-white/20 p-2.5 flex flex-col items-center justify-center relative shadow-2xl mb-6 group cursor-pointer transition-transform hover:scale-105"
          title="Open Qeloma Cover Studio"
        >
          <div class="w-2 h-2 rounded-full absolute top-2.5 left-1/2 -translate-x-1/2 bg-amber-500 shadow-sm"></div>
          <div class="w-12 h-12 rounded-full border-2 border-white flex items-center justify-center relative">
            <div class="w-3.5 h-3.5 rounded-full bg-white/20 border border-white/40"></div>
            <div class="absolute -bottom-1 -right-0.5 w-4 h-1 rounded-full bg-amber-500 rotate-45 transform origin-top-left"></div>
          </div>
          <div class="absolute inset-0 rounded-2xl bg-amber-500/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
        </button>

        <!-- Elegant Serif Brand Title -->
        <h1 class="text-5xl md:text-6xl font-serif font-normal text-qs-ink tracking-tight mb-3">
          Qeloma
        </h1>

        <!-- Brand Tagline -->
        <p class="text-sm md:text-base text-qs-muted max-w-lg leading-relaxed font-normal mb-8">
          One suite for document intelligence — every workflow, brought into focus.
        </p>

        <!-- Subheader Divider -->
        <div class="flex items-center justify-center gap-4 w-full my-4">
          <div class="flex-1 h-px bg-gradient-to-r from-transparent via-qs-line to-transparent"></div>
          <span class="text-[11px] font-mono font-bold tracking-widest text-qs-faint uppercase">
            THE QELOMA SUITE
          </span>
          <div class="flex-1 h-px bg-gradient-to-r from-transparent via-qs-line to-transparent"></div>
        </div>
      </div>

      <!-- 3x3 Pill Cards Grid (Exact Pill Layout from Reference Image 3) -->
      <div class="max-w-3xl mx-auto w-full grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5 my-6">
        @for (card of suiteCards; track card.id) {
          <button
            type="button"
            (click)="selectCard(card)"
            class="px-5 py-3.5 rounded-2xl bg-qs-panel/80 hover:bg-qs-panel border border-qs-line hover:border-qs-accent/60 flex items-center justify-between cursor-pointer transition-all duration-200 shadow-sm hover:shadow-xl hover:-translate-y-0.5 group w-full text-left"
          >
            <div class="flex items-center gap-3">
              <span
                class="w-2.5 h-2.5 rounded-full shrink-0 shadow-sm transition-transform group-hover:scale-125"
                [style.background-color]="card.dotColor"
              ></span>
              <span class="text-sm font-semibold text-qs-ink tracking-tight group-hover:text-qs-accent transition-colors">
                {{ card.name }}
              </span>
            </div>

            <mat-icon class="text-qs-faint group-hover:text-qs-ink text-base transition-colors">chevron_right</mat-icon>
          </button>
        }
      </div>

      <!-- Informative Guides: Maximum Impact Banner Strategies -->
      <div class="max-w-3xl mx-auto w-full my-8 bg-qs-panel border border-qs-line rounded-3xl p-6 md:p-8 space-y-6">
        <div class="flex items-center justify-between border-b border-qs-line pb-4">
          <div class="flex items-center gap-2">
            <mat-icon class="text-qs-accent text-xl">auto_stories</mat-icon>
            <h2 class="text-base font-bold text-qs-ink tracking-tight">Cover Studio Banner Optimization Guides</h2>
          </div>
          <button
            type="button"
            (click)="uiStore.setView('cover-studio')"
            class="text-xs text-qs-accent hover:underline font-semibold flex items-center gap-1"
          >
            <span>Open Studio</span>
            <mat-icon class="text-sm">arrow_forward</mat-icon>
          </button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <!-- Guide 1: LinkedIn Banners -->
          <div class="bg-qs-panel-2 border border-qs-line rounded-2xl p-4 flex flex-col justify-between space-y-3">
            <div>
              <div class="flex items-center justify-between mb-2">
                <span class="px-2 py-0.5 rounded text-[10px] font-mono bg-blue-500/10 text-blue-400 font-bold">LINKEDIN (1584x396)</span>
                <mat-icon class="text-sm text-qs-muted">business_center</mat-icon>
              </div>
              <h3 class="text-xs font-bold text-qs-ink mb-1">Professional Executive Banner</h3>
              <p class="text-[11px] text-qs-muted leading-relaxed">
                Position avatar to the bottom-left. Keep key tagline centered to prevent profile picture clipping on desktop and mobile viewports.
              </p>
            </div>
            <div class="text-[10px] text-qs-accent font-semibold flex items-center gap-1">
              <span>Ideal for Thought Leadership</span>
            </div>
          </div>

          <!-- Guide 2: GitHub & OpenGraph -->
          <div class="bg-qs-panel-2 border border-qs-line rounded-2xl p-4 flex flex-col justify-between space-y-3">
            <div>
              <div class="flex items-center justify-between mb-2">
                <span class="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/10 text-emerald-400 font-bold">GITHUB / OG (1200x630)</span>
                <mat-icon class="text-sm text-qs-muted">code</mat-icon>
              </div>
              <h3 class="text-xs font-bold text-qs-ink mb-1">Repository Social Card</h3>
              <p class="text-[11px] text-qs-muted leading-relaxed">
                High-contrast typography with dark grid mesh overlays. Maximizes engagement when shared on Twitter/X, Discord, and Slack channels.
              </p>
            </div>
            <div class="text-[10px] text-qs-accent font-semibold flex items-center gap-1">
              <span>Optimized for Dev Preview</span>
            </div>
          </div>

          <!-- Guide 3: YouTube & Twitch -->
          <div class="bg-qs-panel-2 border border-qs-line rounded-2xl p-4 flex flex-col justify-between space-y-3">
            <div>
              <div class="flex items-center justify-between mb-2">
                <span class="px-2 py-0.5 rounded text-[10px] font-mono bg-purple-500/10 text-purple-400 font-bold">YOUTUBE (2560x1440)</span>
                <mat-icon class="text-sm text-qs-muted">live_tv</mat-icon>
              </div>
              <h3 class="text-xs font-bold text-qs-ink mb-1">Community Stream Header</h3>
              <p class="text-[11px] text-qs-muted leading-relaxed">
                Center safe zone (1546x423) contains core title & schedules to look pristine on TV, Desktop, and Mobile displays.
              </p>
            </div>
            <div class="text-[10px] text-qs-accent font-semibold flex items-center gap-1">
              <span>Vibrant RGB Glow Aesthetics</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Card Details Modal / Drawer -->
      @if (selectedCard(); as activeCard) {
        <div
          class="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 transition-all duration-200 animate-qs-modal-backdrop"
          (click)="closeCardModal()"
          (keyup.escape)="closeCardModal()"
          tabindex="0"
          role="button"
          aria-label="Close suite card modal"
        >
          <div
            class="w-full max-w-xl bg-qs-panel border border-qs-line rounded-3xl shadow-2xl overflow-hidden flex flex-col relative animate-qs-modal-card"
            (click)="$event.stopPropagation()"
            (keyup)="$event.stopPropagation()"
            tabindex="-1"
          >
            <!-- Card Detail Header Banner -->
            <div
              class="p-6 relative overflow-hidden flex flex-col justify-between border-b border-qs-line"
              style="background-color: #0b1320;"
            >
              <div class="flex items-center justify-between relative z-10 mb-4">
                <div class="flex items-center gap-2">
                  <span class="w-3 h-3 rounded-full" [style.background-color]="activeCard.dotColor"></span>
                  <span class="text-xs font-mono font-bold text-white uppercase tracking-wider">
                    {{ activeCard.category }}
                  </span>
                </div>

                <button
                  type="button"
                  (click)="closeCardModal()"
                  class="p-1 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
                >
                  <mat-icon class="text-base">close</mat-icon>
                </button>
              </div>

              <div class="relative z-10">
                <h3 class="text-2xl font-mono font-bold text-white mb-1">
                  {{ activeCard.name }}
                </h3>
                <p class="text-xs text-slate-300 font-mono">
                  {{ activeCard.repoName }}
                </p>
              </div>
            </div>

            <!-- Card Specs & Features -->
            <div class="p-6 space-y-5 max-h-[60vh] overflow-y-auto">
              <div>
                <span class="text-[10px] font-mono uppercase tracking-wider text-qs-faint font-semibold block mb-1">
                  Overview
                </span>
                <p class="text-xs text-qs-ink leading-relaxed">
                  {{ activeCard.description }}
                </p>
              </div>

              <div>
                <span class="text-[10px] font-mono uppercase tracking-wider text-qs-faint font-semibold block mb-2">
                  Core Capabilities
                </span>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  @for (cap of activeCard.capabilities; track cap) {
                    <div
                      class="px-3 py-2 rounded-xl bg-qs-panel-2 border border-qs-line text-xs font-medium text-qs-ink flex items-center gap-2"
                    >
                      <mat-icon class="text-sm text-qs-accent">check_circle_outline</mat-icon>
                      <span>{{ cap }}</span>
                    </div>
                  }
                </div>
              </div>

              <!-- Action Footer Buttons -->
              <div class="pt-4 border-t border-qs-line flex items-center gap-3">
                <button
                  type="button"
                  (click)="launchInStudio()"
                  class="flex-1 py-2.5 rounded-xl bg-qs-accent hover:opacity-90 text-white text-xs font-bold shadow-lg shadow-qs-accent/20 flex items-center justify-center gap-2 transition-all"
                >
                  <mat-icon class="text-base">launch</mat-icon>
                  <span>Launch Tool in Studio</span>
                </button>

                <button
                  type="button"
                  (click)="openInCoverStudio()"
                  class="px-4 py-2.5 rounded-xl bg-qs-panel-2 border border-qs-line hover:border-qs-accent text-qs-ink text-xs font-semibold flex items-center gap-2 transition-all"
                >
                  <mat-icon class="text-base text-qs-accent">art_track</mat-icon>
                  <span>Export Cover Banner</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    @keyframes scaleIn {
      from { opacity: 0; transform: scale(0.95); }
      to { opacity: 1; transform: scale(1); }
    }
    .animate-scaleIn {
      animation: scaleIn 0.15s cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
    }
  `]
})
export class QelomaSuiteBrandingComponent {
  readonly uiStore = inject(UIStore);

  readonly selectedCard = signal<SuiteCardItem | null>(null);

  readonly suiteCards: SuiteCardItem[] = [
    {
      id: 'cover-studio',
      name: 'Cover Studio',
      dotColor: '#f97316',
      tagline: 'Design & export repository social card banners',
      category: 'DESIGN & SOCIAL',
      description: 'A reusable social card & cover banner generator for the Qeloma suite family. Export crisp OpenGraph 1200x630 graphics directly from the browser.',
      capabilities: ['HTML5 Canvas Renderer', 'SVG Export to Clipboard', 'Custom Palette Accent Themes', 'OpenGraph Standard Presets'],
      status: 'active',
      repoName: 'github.com/qeloma/qeloma-cover-studio',
    },
    {
      id: 'lens',
      name: 'Lens',
      dotColor: '#14b8a6',
      tagline: 'Visual inspection & image-analysis workspace',
      category: 'INSPECTION & VISION',
      description: 'Bring subjects into focus frame by frame. Advanced image enhancement, background removal, WebGPU shaders, and pixel inspection.',
      capabilities: ['WebGPU Background Removal', 'Pixel Color Inspection', 'Before / After Split Peek', 'WASM Fast Rescaling'],
      status: 'active',
      repoName: 'github.com/qeloma/qeloma-lens-studio',
    },
    {
      id: 'verdict',
      name: 'Verdict',
      dotColor: '#f43f5e',
      tagline: 'AI document review & legal summary suite',
      category: 'INTELLIGENCE & AI',
      description: 'Deep document summary and legal review pipeline. Extract critical contract clauses and generate executive briefings.',
      capabilities: ['Gemini 2.5 Flash Pipeline', 'Clause Risk Scoring', 'Multi-page OCR Parsing', 'Executive Summary Export'],
      status: 'active',
      repoName: 'github.com/qeloma/qeloma-verdict-studio',
    },
    {
      id: 'shift',
      name: 'Shift',
      dotColor: '#f59e0b',
      tagline: 'Fast video transcoder & shift timeline',
      category: 'VIDEO & MEDIA',
      description: 'High-speed in-browser video editing, frame trimming, split previews, and WebCodecs media transcoding.',
      capabilities: ['Multi-track Timeline Surface', 'Frame Trimming & Cuts', 'WebCodecs MP4 Export', 'Audio Waveform Display'],
      status: 'active',
      repoName: 'github.com/qeloma/qeloma-shift-studio',
    },
    {
      id: 'room-booking',
      name: 'Room Booking',
      dotColor: '#3b82f6',
      tagline: 'Workspace room scheduler & desk layout',
      category: 'WORKSPACE & OPS',
      description: 'Interactive room booking and desk layout management for modern agile organization teams.',
      capabilities: ['Interactive Floorplan Canvas', 'Real-time Calendar Sync', 'QR Code Check-In', 'Resource Utilization Analytics'],
      status: 'active',
      repoName: 'github.com/qeloma/qeloma-room-booking',
    },
    {
      id: 'theme',
      name: 'Theme',
      dotColor: '#a855f7',
      tagline: 'Tokenized design system & color generator',
      category: 'DESIGN SYSTEM',
      description: 'Unified theme tokens, dark mesh backgrounds, CSS variable generators, and accessibility contrast checkers.',
      capabilities: ['WCAG AA Contrast Audit', 'CSS Variable Token Export', 'Dark Mesh Grid Presets', 'Tailwind v4 Integration'],
      status: 'active',
      repoName: 'github.com/qeloma/qeloma-theme-studio',
    },
    {
      id: 'ocr',
      name: 'OCR',
      dotColor: '#10b981',
      tagline: 'Neural text extraction & document parser',
      category: 'EXTRACTION & PARSING',
      description: 'High-precision neural optical character recognition for scanned receipts, forms, and documents.',
      capabilities: ['Multi-language Text Extraction', 'Bounding Box Highlighting', 'JSON Structured Output', 'Local WASM Tesseract Model'],
      status: 'active',
      repoName: 'github.com/qeloma/qeloma-ocr-engine',
    },
    {
      id: 'voice',
      name: 'Voice',
      dotColor: '#ec4899',
      tagline: 'Audio narration & speech synthesis hub',
      category: 'AUDIO & SPEECH',
      description: 'Neural speech synthesis and narration pipeline for generating natural voiceover tracks.',
      capabilities: ['Multi-speaker Neural Voices', 'Subtitles Sync Generation', 'Pitch & Tempo Tuning', 'WAV/MP3 Export'],
      status: 'active',
      repoName: 'github.com/qeloma/qeloma-voice-studio',
    },
    {
      id: 'ledger',
      name: 'Ledger',
      dotColor: '#6366f1',
      tagline: 'Financial document & receipt ledger',
      category: 'FINANCE & AUDIT',
      description: 'Automated receipt processing, expense categorization, and financial audit trail reporting.',
      capabilities: ['Automated Line Item Extraction', 'Tax Code Categorization', 'CSV / Excel Export', 'Audit Log History'],
      status: 'active',
      repoName: 'github.com/qeloma/qeloma-ledger-studio',
    },
  ];

  selectCard(card: SuiteCardItem): void {
    this.selectedCard.set(card);
  }

  closeCardModal(): void {
    this.selectedCard.set(null);
  }

  launchInStudio(): void {
    this.closeCardModal();
    this.uiStore.setView('editor');
    this.uiStore.showToast('ok', 'Tool Activated', `Activated ${this.selectedCard()?.name} in Qeloma Studio workspace.`);
  }

  openInCoverStudio(): void {
    this.closeCardModal();
    this.uiStore.setView('cover-studio');
  }
}
