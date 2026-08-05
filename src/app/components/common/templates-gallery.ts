import { Component, Output, EventEmitter, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { DocumentStore } from '../../services/document-store';
import { UIStore } from '../../services/ui-store';
import { EditNode, createEditNode } from '../../../core/edit-graph';

export interface StyleTemplate {
  id: string;
  name: string;
  category: 'Cinematic' | 'Social Pop' | 'Retro & Vintage' | 'Cyberpunk' | 'Studio' | 'HDR Vivid';
  description: string;
  previewBg: string;
  badge: string;
  filterPreset: string;
  filterIntensity: number;
  enhanceParams: {
    brightness?: number;
    contrast?: number;
    saturation?: number;
    warmth?: number;
    sharpness?: number;
    vignette?: number;
    noiseReduction?: number;
  };
}

@Component({
  selector: 'app-templates-gallery',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 md:p-6 animate-qs-modal-backdrop">
      <div class="w-full max-w-4xl bg-qs-panel border border-qs-line rounded-2xl shadow-2xl overflow-hidden flex flex-col text-qs-ink max-h-[85vh] animate-qs-modal-card">
        <!-- Header -->
        <div class="h-16 border-b border-qs-line px-6 flex items-center justify-between bg-qs-panel-2 shrink-0">
          <div class="flex items-center gap-3">
            <div class="w-9 h-9 rounded-xl bg-qs-accent-weak flex items-center justify-center text-qs-accent">
              <mat-icon class="text-xl">auto_awesome</mat-icon>
            </div>
            <div>
              <h2 class="font-bold text-base tracking-wide uppercase">Templates & Presets Gallery</h2>
              <p class="text-xs text-qs-muted">Apply instant professional color grades and visual compositions with one click.</p>
            </div>
          </div>

          <button
            type="button"
            (click)="closeModal.emit()"
            class="p-1.5 rounded-lg text-qs-muted hover:text-qs-ink hover:bg-white/10 transition-colors"
          >
            <mat-icon class="text-xl">close</mat-icon>
          </button>
        </div>

        <!-- Search & Filter Rail -->
        <div class="p-4 border-b border-qs-line bg-qs-bg/50 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 shrink-0">
          <!-- Search input -->
          <div class="relative flex-1">
            <mat-icon class="absolute left-3 top-1/2 -translate-y-1/2 text-qs-muted text-lg">search</mat-icon>
            <input
              type="text"
              [(ngModel)]="searchQuery"
              placeholder="Search templates (e.g. Noir, Cyberpunk, Social Pop)..."
              class="w-full pl-9 pr-4 py-2 rounded-xl bg-qs-panel border border-qs-line text-xs focus:border-qs-accent focus:outline-none transition-colors"
            />
          </div>

          <!-- Category filter chips -->
          <div class="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
            @for (cat of categories; track cat) {
              <button
                type="button"
                (click)="activeCategory.set(cat)"
                class="px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all border"
                [ngClass]="{
                  'bg-qs-accent text-white border-qs-accent shadow-sm': activeCategory() === cat,
                  'bg-qs-panel border-qs-line text-qs-muted hover:text-qs-ink hover:border-qs-accent/50': activeCategory() !== cat
                }"
              >
                {{ cat }}
              </button>
            }
          </div>
        </div>

        <!-- Templates Grid -->
        <div class="p-6 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          @for (tmpl of filteredTemplates(); track tmpl.id) {
            <div
              class="group rounded-2xl border border-qs-line bg-qs-panel-2 hover:border-qs-accent transition-all duration-300 overflow-hidden flex flex-col shadow-sm hover:shadow-xl hover:-translate-y-0.5"
            >
              <!-- Card Visual Header -->
              <div
                class="h-32 w-full relative p-4 flex flex-col justify-between overflow-hidden"
                [style.background]="tmpl.previewBg"
              >
                <!-- Pattern overlay -->
                <div class="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors"></div>

                <div class="relative z-10 flex items-center justify-between">
                  <span class="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold tracking-wider uppercase bg-black/60 text-white/90 backdrop-blur-md border border-white/20">
                    {{ tmpl.category }}
                  </span>
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-qs-accent/90 text-white shadow-xs">
                    {{ tmpl.badge }}
                  </span>
                </div>

                <div class="relative z-10">
                  <h3 class="text-lg font-bold text-white drop-shadow-md tracking-tight">{{ tmpl.name }}</h3>
                </div>
              </div>

              <!-- Content Body -->
              <div class="p-4 flex-1 flex flex-col justify-between gap-4">
                <p class="text-xs text-qs-muted leading-relaxed">
                  {{ tmpl.description }}
                </p>

                <!-- Parameter Badges -->
                <div class="flex flex-wrap gap-1.5 text-[10px] font-mono text-qs-faint">
                  <span class="px-2 py-0.5 rounded bg-qs-bg border border-qs-line">
                    Filter: {{ tmpl.filterPreset }}
                  </span>
                  @if (tmpl.enhanceParams.contrast) {
                    <span class="px-2 py-0.5 rounded bg-qs-bg border border-qs-line">
                      Contrast: {{ tmpl.enhanceParams.contrast > 0 ? '+' : '' }}{{ tmpl.enhanceParams.contrast }}
                    </span>
                  }
                  @if (tmpl.enhanceParams.vignette) {
                    <span class="px-2 py-0.5 rounded bg-qs-bg border border-qs-line">
                      Vignette: {{ tmpl.enhanceParams.vignette }}%
                    </span>
                  }
                </div>

                <!-- Apply Button -->
                <button
                  type="button"
                  (click)="applyTemplate(tmpl)"
                  class="w-full py-2.5 rounded-xl bg-qs-accent hover:brightness-110 active:scale-95 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-qs-accent/20 transition-all"
                >
                  <mat-icon class="text-base">auto_awesome</mat-icon>
                  <span>Apply Style Preset</span>
                </button>
              </div>
            </div>
          } @empty {
            <div class="col-span-full py-12 flex flex-col items-center justify-center text-center text-qs-muted">
              <mat-icon class="text-4xl text-qs-faint mb-2">style</mat-icon>
              <p class="text-sm font-semibold">No templates found matching your search.</p>
              <p class="text-xs text-qs-faint mt-1">Try searching for a different category or preset name.</p>
            </div>
          }
        </div>

        <!-- Modal Footer -->
        <div class="h-14 border-t border-qs-line px-6 flex items-center justify-between bg-qs-panel-2 text-xs text-qs-muted shrink-0">
          <div class="flex items-center gap-2">
            <mat-icon class="text-qs-accent text-sm">info</mat-icon>
            <span>Applying a template updates your active layer pipeline with full non-destructive undo support.</span>
          </div>

          <button
            type="button"
            (click)="closeModal.emit()"
            class="px-4 py-2 rounded-lg bg-qs-panel border border-qs-line hover:border-qs-muted text-qs-ink font-semibold transition-colors"
          >
            Close Gallery
          </button>
        </div>
      </div>
    </div>
  `
})
export class TemplatesGalleryComponent {
  readonly docStore = inject(DocumentStore);
  readonly uiStore = inject(UIStore);

  @Output() closeModal = new EventEmitter<void>();

  readonly searchQuery = signal('');
  readonly activeCategory = signal<string>('All');

  readonly categories = ['All', 'Cinematic', 'Social Pop', 'Retro & Vintage', 'Cyberpunk', 'Studio', 'HDR Vivid'];

  readonly templatesList: StyleTemplate[] = [
    {
      id: 'cinematic_noir',
      name: 'Film Noir Classic',
      category: 'Cinematic',
      description: 'Monochromatic black-and-white grade with crushed deep shadows, film grain noise, and high contrast.',
      previewBg: 'linear-gradient(135deg, #09090b 0%, #27272a 100%)',
      badge: 'PRO FILM',
      filterPreset: 'noir',
      filterIntensity: 100,
      enhanceParams: {
        brightness: -5,
        contrast: 35,
        vignette: 45,
        sharpness: 20,
      },
    },
    {
      id: 'vibrant_social',
      name: 'Vibrant Social Pop',
      category: 'Social Pop',
      description: 'Punchy saturation, warm golden highlights, and vivid clarity tailored for Instagram & TikTok feeds.',
      previewBg: 'linear-gradient(135deg, #f97316 0%, #ec4899 100%)',
      badge: 'TRENDING',
      filterPreset: 'vibrant',
      filterIntensity: 85,
      enhanceParams: {
        brightness: 8,
        contrast: 15,
        saturation: 30,
        warmth: 12,
        sharpness: 15,
      },
    },
    {
      id: 'cyberpunk_neon',
      name: 'Cyberpunk Neon Studio',
      category: 'Cyberpunk',
      description: 'Futuristic high-tech grade with cool teal shadows and neon magenta highlights.',
      previewBg: 'linear-gradient(135deg, #0f172a 0%, #06b6d4 50%, #d946ef 100%)',
      badge: 'NEON HQ',
      filterPreset: 'cyberpunk',
      filterIntensity: 90,
      enhanceParams: {
        contrast: 25,
        saturation: 20,
        sharpness: 30,
        vignette: 25,
      },
    },
    {
      id: 'retro_vhs',
      name: 'Retro VHS Vintage',
      category: 'Retro & Vintage',
      description: 'Warm nostalgic sepia tone, analog softness, and subtle noise emulation.',
      previewBg: 'linear-gradient(135deg, #78350f 0%, #d97706 100%)',
      badge: '80s RETRO',
      filterPreset: 'vintage',
      filterIntensity: 80,
      enhanceParams: {
        brightness: 4,
        contrast: -10,
        warmth: 25,
        noiseReduction: -15, // emulate noise
        vignette: 35,
      },
    },
    {
      id: 'hdr_landscape',
      name: 'HDR Landscape Enhance',
      category: 'HDR Vivid',
      description: 'Expanded dynamic range, deep blue skies, ultra-crisp detail, and pop clarity.',
      previewBg: 'linear-gradient(135deg, #0284c7 0%, #10b981 100%)',
      badge: 'ULTRA HD',
      filterPreset: 'hdr',
      filterIntensity: 85,
      enhanceParams: {
        brightness: 5,
        contrast: 20,
        saturation: 22,
        sharpness: 40,
      },
    },
    {
      id: 'studio_portrait',
      name: 'Studio Portrait Soft Glow',
      category: 'Studio',
      description: 'Gentle skin tone smoothing, warm studio key lighting, and subtle background separation.',
      previewBg: 'linear-gradient(135deg, #fda4af 0%, #e11d48 100%)',
      badge: 'PORTRAIT',
      filterPreset: 'warm',
      filterIntensity: 60,
      enhanceParams: {
        brightness: 6,
        contrast: 8,
        warmth: 15,
        vignette: 20,
      },
    },
    {
      id: 'clean_tech',
      name: 'Clean Tech Minimal',
      category: 'Studio',
      description: 'Balanced daylight balance, clean crisp edges, and neutral modern presentation.',
      previewBg: 'linear-gradient(135deg, #334155 0%, #0f172a 100%)',
      badge: 'CLEAN',
      filterPreset: 'none',
      filterIntensity: 0,
      enhanceParams: {
        brightness: 3,
        contrast: 10,
        saturation: 5,
        sharpness: 25,
      },
    },
    {
      id: 'dark_matte',
      name: 'Dark Mode Matte Tech',
      category: 'Cinematic',
      description: 'Crushed blacks, desaturated dark tones, and subtle blue shadows for dark UI presentation.',
      previewBg: 'linear-gradient(135deg, #030712 0%, #111827 100%)',
      badge: 'DARK MATTE',
      filterPreset: 'dramatic',
      filterIntensity: 75,
      enhanceParams: {
        brightness: -8,
        contrast: 20,
        saturation: -15,
        vignette: 30,
      },
    },
  ];

  readonly filteredTemplates = computed(() => {
    const q = this.searchQuery().toLowerCase().trim();
    const cat = this.activeCategory();

    return this.templatesList.filter((t) => {
      const matchCat = cat === 'All' || t.category === cat;
      const matchQuery =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q);

      return matchCat && matchQuery;
    });
  });

  async applyTemplate(tmpl: StyleTemplate): Promise<void> {
    const filterNode: EditNode = createEditNode('filters', {
      preset: tmpl.filterPreset,
      intensity: tmpl.filterIntensity,
    }, true);

    const enhanceNode: EditNode = createEditNode('enhance', {
      brightness: tmpl.enhanceParams.brightness ?? 0,
      contrast: tmpl.enhanceParams.contrast ?? 0,
      saturation: tmpl.enhanceParams.saturation ?? 0,
      warmth: tmpl.enhanceParams.warmth ?? 0,
      sharpness: tmpl.enhanceParams.sharpness ?? 0,
      vignette: tmpl.enhanceParams.vignette ?? 0,
      noiseReduction: tmpl.enhanceParams.noiseReduction ?? 0,
    }, true);

    // Combine existing structural nodes (e.g., crop or bg-remove) with template filter & enhance nodes
    const currentNodes = this.docStore.editNodes();
    const structuralNodes = currentNodes.filter(
      (n) => n.capabilityId !== 'filters' && n.capabilityId !== 'enhance'
    );

    const newGraph = [...structuralNodes, filterNode, enhanceNode];
    await this.docStore.applyPresetTemplate(newGraph, tmpl.name);
    this.closeModal.emit();
  }
}
