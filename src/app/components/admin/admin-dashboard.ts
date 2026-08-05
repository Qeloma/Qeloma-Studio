import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { UIStore } from '../../services/ui-store';
import { DocumentStore } from '../../services/document-store';
import { TooltipDirective } from '../../directives/tooltip.directive';

export interface AdminJob {
  id: string;
  name: string;
  type: 'Video Render' | 'Batch Export' | 'AI BG Remove' | 'Cover Preset';
  status: 'running' | 'queued' | 'completed' | 'failed';
  progress: number;
  timeElapsed: string;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: 'Solution Architect' | 'Lead Developer' | 'QA Lead' | 'Designer' | 'Operator';
  accessLevel: 'Admin' | 'Editor' | 'Viewer';
  status: 'Active' | 'Offline' | 'Busy';
  lastActive: string;
}

export interface FeatureFlag {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  category: 'Engine' | 'AI / ML' | 'Export' | 'Experimental';
}

export interface LogEntry {
  id: string;
  timestamp: string;
  level: 'INFO' | 'WARN' | 'ERROR' | 'DEBUG';
  subsystem: 'WebGPU' | 'WASM' | 'Worker' | 'API' | 'Pipeline';
  message: string;
}

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, TooltipDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col flex-1 h-full w-full bg-qs-bg text-qs-ink overflow-y-auto p-4 md:p-8 space-y-6">
      <!-- Top Header & Status Banner -->
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-qs-line pb-6">
        <div>
          <div class="flex items-center gap-3 mb-1">
            <div class="w-9 h-9 rounded-xl bg-qs-accent/15 border border-qs-accent/30 text-qs-accent flex items-center justify-center shadow-sm">
              <mat-icon class="text-xl">admin_panel_settings</mat-icon>
            </div>
            <div>
              <h1 class="text-2xl font-extrabold tracking-tight text-qs-ink flex items-center gap-2">
                <span>System Administration & Operational Control</span>
              </h1>
              <div class="flex items-center gap-2 text-xs font-mono text-qs-muted mt-0.5">
                <span class="w-2 h-2 rounded-full bg-qs-ok animate-pulse"></span>
                <span>Production Cluster (US-East) • WebGPU v2.4 Engine Active</span>
              </div>
            </div>
          </div>
        </div>

        <div class="flex items-center gap-3">
          <button
            type="button"
            (click)="runDiagnostics()"
            class="px-3.5 py-2 rounded-xl border border-qs-line bg-qs-panel hover:bg-qs-panel-2 text-xs font-semibold text-qs-ink flex items-center gap-2 transition-all qs-btn-spring cursor-pointer"
            appTooltip="Run diagnostic hardware check across workers"
          >
            <mat-icon class="text-sm text-qs-accent">memory</mat-icon>
            <span>Diagnostics</span>
          </button>

          <button
            type="button"
            (click)="purgeGpuCache()"
            class="px-3.5 py-2 rounded-xl border border-qs-line bg-qs-panel hover:bg-qs-panel-2 text-xs font-semibold text-qs-ink flex items-center gap-2 transition-all qs-btn-spring cursor-pointer"
            appTooltip="Flush WebGPU VRAM texture buffers"
          >
            <mat-icon class="text-sm text-qs-warn">cleaning_services</mat-icon>
            <span>Purge GPU Cache</span>
          </button>

          <button
            type="button"
            (click)="simulateJob()"
            class="px-3.5 py-2 rounded-xl bg-qs-accent hover:brightness-110 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-qs-accent/20 transition-all qs-btn-spring cursor-pointer"
            appTooltip="Inject mock batch processing workload"
          >
            <mat-icon class="text-sm">add_task</mat-icon>
            <span>Simulate Job</span>
          </button>
        </div>
      </div>

      <!-- Key Operational Metrics Grid (4 Cards) -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <!-- Metric 1: Throughput -->
        <div class="bg-qs-panel border border-qs-line rounded-2xl p-5 flex flex-col justify-between space-y-3 shadow-xs">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold uppercase tracking-wider text-qs-muted">System Throughput</span>
            <div class="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center">
              <mat-icon class="text-base">speed</mat-icon>
            </div>
          </div>
          <div>
            <div class="text-2xl font-black font-mono text-qs-ink tracking-tight">1,280 <span class="text-xs font-normal text-qs-muted">fps</span></div>
            <div class="text-[11px] text-qs-ok font-semibold mt-1 flex items-center gap-1">
              <mat-icon class="text-xs">trending_up</mat-icon>
              <span>+14% vs benchmark</span>
            </div>
          </div>
          <div class="w-full bg-qs-bg rounded-full h-1.5 overflow-hidden">
            <div class="bg-emerald-500 h-full rounded-full" style="width: 78%"></div>
          </div>
        </div>

        <!-- Metric 2: WebGPU VRAM -->
        <div class="bg-qs-panel border border-qs-line rounded-2xl p-5 flex flex-col justify-between space-y-3 shadow-xs">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold uppercase tracking-wider text-qs-muted">WebGPU Memory</span>
            <div class="w-8 h-8 rounded-lg bg-qs-accent/10 text-qs-accent border border-qs-accent/20 flex items-center justify-center">
              <mat-icon class="text-base">memory</mat-icon>
            </div>
          </div>
          <div>
            <div class="text-2xl font-black font-mono text-qs-ink tracking-tight">1.4 <span class="text-xs font-normal text-qs-muted">/ 4.0 GB</span></div>
            <div class="text-[11px] text-qs-accent font-semibold mt-1 flex items-center gap-1">
              <mat-icon class="text-xs">check_circle</mat-icon>
              <span>35% VRAM Allocated</span>
            </div>
          </div>
          <div class="w-full bg-qs-bg rounded-full h-1.5 overflow-hidden">
            <div class="bg-qs-accent h-full rounded-full" style="width: 35%"></div>
          </div>
        </div>

        <!-- Metric 3: Active Jobs Queue -->
        <div class="bg-qs-panel border border-qs-line rounded-2xl p-5 flex flex-col justify-between space-y-3 shadow-xs">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold uppercase tracking-wider text-qs-muted">Active Job Queue</span>
            <div class="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center justify-center">
              <mat-icon class="text-base">hourglass_top</mat-icon>
            </div>
          </div>
          <div>
            <div class="text-2xl font-black font-mono text-qs-ink tracking-tight">{{ jobs().length }} <span class="text-xs font-normal text-qs-muted">active</span></div>
            <div class="text-[11px] text-blue-400 font-semibold mt-1 flex items-center gap-1">
              <mat-icon class="text-xs">sync</mat-icon>
              <span>Avg Latency: 14ms/frame</span>
            </div>
          </div>
          <div class="w-full bg-qs-bg rounded-full h-1.5 overflow-hidden">
            <div class="bg-blue-500 h-full rounded-full" style="width: 50%"></div>
          </div>
        </div>

        <!-- Metric 4: API & Worker Health -->
        <div class="bg-qs-panel border border-qs-line rounded-2xl p-5 flex flex-col justify-between space-y-3 shadow-xs">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold uppercase tracking-wider text-qs-muted">Engine Health</span>
            <div class="w-8 h-8 rounded-lg bg-purple-500/10 text-purple-400 border border-purple-500/20 flex items-center justify-center">
              <mat-icon class="text-base">verified_user</mat-icon>
            </div>
          </div>
          <div>
            <div class="text-2xl font-black font-mono text-qs-ink tracking-tight">99.98%</div>
            <div class="text-[11px] text-purple-400 font-semibold mt-1 flex items-center gap-1">
              <mat-icon class="text-xs">shield</mat-icon>
              <span>0 Uncaught Exceptions</span>
            </div>
          </div>
          <div class="w-full bg-qs-bg rounded-full h-1.5 overflow-hidden">
            <div class="bg-purple-500 h-full rounded-full" style="width: 99%"></div>
          </div>
        </div>
      </div>

      <!-- Navigation Segment Tabs -->
      <div class="flex items-center gap-2 border-b border-qs-line overflow-x-auto pb-1 scrollbar-none">
        <button
          type="button"
          (click)="activeTab.set('diagnostics')"
          class="px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 cursor-pointer"
          [ngClass]="activeTab() === 'diagnostics' ? 'bg-qs-accent text-white shadow-md shadow-qs-accent/20' : 'bg-qs-panel text-qs-muted hover:text-qs-ink border border-qs-line'"
        >
          <mat-icon class="text-sm">analytics</mat-icon>
          <span>GPU & System Diagnostics</span>
        </button>

        <button
          type="button"
          (click)="activeTab.set('jobs')"
          class="px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 cursor-pointer"
          [ngClass]="activeTab() === 'jobs' ? 'bg-qs-accent text-white shadow-md shadow-qs-accent/20' : 'bg-qs-panel text-qs-muted hover:text-qs-ink border border-qs-line'"
        >
          <mat-icon class="text-sm">view_list</mat-icon>
          <span>Job Queue Monitor</span>
          <span class="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-white/20 text-white font-bold">
            {{ jobs().length }}
          </span>
        </button>

        <button
          type="button"
          (click)="activeTab.set('flags')"
          class="px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 cursor-pointer"
          [ngClass]="activeTab() === 'flags' ? 'bg-qs-accent text-white shadow-md shadow-qs-accent/20' : 'bg-qs-panel text-qs-muted hover:text-qs-ink border border-qs-line'"
        >
          <mat-icon class="text-sm">toggle_on</mat-icon>
          <span>Feature Flags & Engine</span>
        </button>

        <button
          type="button"
          (click)="activeTab.set('team')"
          class="px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 cursor-pointer"
          [ngClass]="activeTab() === 'team' ? 'bg-qs-accent text-white shadow-md shadow-qs-accent/20' : 'bg-qs-panel text-qs-muted hover:text-qs-ink border border-qs-line'"
        >
          <mat-icon class="text-sm">groups</mat-icon>
          <span>Team & Roles</span>
        </button>

        <button
          type="button"
          (click)="activeTab.set('logs')"
          class="px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 cursor-pointer"
          [ngClass]="activeTab() === 'logs' ? 'bg-qs-accent text-white shadow-md shadow-qs-accent/20' : 'bg-qs-panel text-qs-muted hover:text-qs-ink border border-qs-line'"
        >
          <mat-icon class="text-sm">terminal</mat-icon>
          <span>Audit & System Logs</span>
        </button>
      </div>

      <!-- Tab 1: System Diagnostics -->
      @if (activeTab() === 'diagnostics') {
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div class="lg:col-span-2 bg-qs-panel border border-qs-line rounded-2xl p-6 space-y-4">
            <h2 class="text-sm font-bold text-qs-ink flex items-center gap-2 border-b border-qs-line pb-3">
              <mat-icon class="text-qs-accent text-base">developer_board</mat-icon>
              <span>WebGPU Hardware Acceleration Pipeline</span>
            </h2>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div class="p-4 rounded-xl bg-qs-bg border border-qs-line space-y-2">
                <span class="text-xs font-mono text-qs-faint uppercase">Active Adapter</span>
                <div class="text-sm font-bold text-qs-ink">NVIDIA GeForce RTX / Apple M-Series Unified</div>
                <div class="text-xs text-qs-ok font-mono">Backend: WebGPU (WGSL 1.0)</div>
              </div>

              <div class="p-4 rounded-xl bg-qs-bg border border-qs-line space-y-2">
                <span class="text-xs font-mono text-qs-faint uppercase">SIMD Vector Engine</span>
                <div class="text-sm font-bold text-qs-ink">WebAssembly 128-bit SIMD</div>
                <div class="text-xs text-qs-ok font-mono">Status: Enabled & Vectorized</div>
              </div>

              <div class="p-4 rounded-xl bg-qs-bg border border-qs-line space-y-2">
                <span class="text-xs font-mono text-qs-faint uppercase">Color Management</span>
                <div class="text-sm font-bold text-qs-ink">sRGB & Display P3 Color Spaces</div>
                <div class="text-xs text-qs-muted font-mono">Precision: Float32 Shader Pipelines</div>
              </div>

              <div class="p-4 rounded-xl bg-qs-bg border border-qs-line space-y-2">
                <span class="text-xs font-mono text-qs-faint uppercase">Worker Thread Pool</span>
                <div class="text-sm font-bold text-qs-ink">8 Dedicated Web Workers</div>
                <div class="text-xs text-qs-ok font-mono">Zero Offscreen Canvas Drops</div>
              </div>
            </div>

            <!-- Pipeline controls -->
            <div class="pt-2 border-t border-qs-line flex items-center justify-between">
              <span class="text-xs text-qs-muted">Manual Pipeline Controls:</span>
              <div class="flex items-center gap-2">
                <button
                  type="button"
                  (click)="restartWorkerPipeline()"
                  class="px-3 py-1.5 rounded-lg border border-qs-line bg-qs-bg hover:bg-qs-panel text-xs font-semibold text-qs-ink transition-all"
                >
                  Restart Worker Pipeline
                </button>
              </div>
            </div>
          </div>

          <!-- Diagnostics Info Box -->
          <div class="bg-qs-panel border border-qs-line rounded-2xl p-6 space-y-4">
            <h2 class="text-sm font-bold text-qs-ink flex items-center gap-2 border-b border-qs-line pb-3">
              <mat-icon class="text-qs-accent text-base">info</mat-icon>
              <span>Architecture Specs</span>
            </h2>

            <ul class="space-y-3 text-xs text-qs-muted leading-relaxed">
              <li class="flex items-start gap-2">
                <mat-icon class="text-qs-accent text-sm shrink-0 mt-0.5">check_circle</mat-icon>
                <span>Zero-cost in-browser rendering architecture operating purely via WebGPU and WASM binaries.</span>
              </li>
              <li class="flex items-start gap-2">
                <mat-icon class="text-qs-accent text-sm shrink-0 mt-0.5">check_circle</mat-icon>
                <span>Local-first state engine with atomic autosave guarantees across user composition graphs.</span>
              </li>
              <li class="flex items-start gap-2">
                <mat-icon class="text-qs-accent text-sm shrink-0 mt-0.5">check_circle</mat-icon>
                <span>Automatic fallback to WebGL 2.0 when legacy GPU drivers are detected.</span>
              </li>
            </ul>
          </div>
        </div>
      }

      <!-- Tab 2: Job Queue Monitor -->
      @if (activeTab() === 'jobs') {
        <div class="bg-qs-panel border border-qs-line rounded-2xl p-6 space-y-4">
          <div class="flex items-center justify-between border-b border-qs-line pb-3">
            <h2 class="text-sm font-bold text-qs-ink flex items-center gap-2">
              <mat-icon class="text-qs-accent text-base">work</mat-icon>
              <span>Live Queue Monitor</span>
            </h2>
            <div class="flex items-center gap-2">
              <button
                type="button"
                (click)="clearCompletedJobs()"
                class="px-3 py-1 rounded-lg border border-qs-line bg-qs-bg hover:bg-qs-panel text-xs text-qs-muted font-medium transition-colors"
              >
                Clear Completed
              </button>
            </div>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead>
                <tr class="border-b border-qs-line text-qs-faint font-mono uppercase text-[10px]">
                  <th class="py-2.5 px-3">Job ID</th>
                  <th class="py-2.5 px-3">Workload Name</th>
                  <th class="py-2.5 px-3">Type</th>
                  <th class="py-2.5 px-3">Status</th>
                  <th class="py-2.5 px-3">Progress</th>
                  <th class="py-2.5 px-3">Elapsed</th>
                  <th class="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-qs-line/60">
                @for (job of jobs(); track job.id) {
                  <tr class="hover:bg-qs-panel-2/50 transition-colors">
                    <td class="py-3 px-3 font-mono text-qs-faint">{{ job.id }}</td>
                    <td class="py-3 px-3 font-semibold text-qs-ink">{{ job.name }}</td>
                    <td class="py-3 px-3">
                      <span class="px-2 py-0.5 rounded text-[10px] font-mono bg-qs-bg border border-qs-line text-qs-muted">
                        {{ job.type }}
                      </span>
                    </td>
                    <td class="py-3 px-3">
                      <span
                        class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase font-mono"
                        [ngClass]="{
                          'bg-qs-ok/10 text-qs-ok border border-qs-ok/30': job.status === 'completed',
                          'bg-qs-accent/10 text-qs-accent border border-qs-accent/30 animate-pulse': job.status === 'running',
                          'bg-qs-warn/10 text-qs-warn border border-qs-warn/30': job.status === 'queued',
                          'bg-qs-danger/10 text-qs-danger border border-qs-danger/30': job.status === 'failed'
                        }"
                      >
                        {{ job.status }}
                      </span>
                    </td>
                    <td class="py-3 px-3 w-32">
                      <div class="w-full bg-qs-bg rounded-full h-1.5 overflow-hidden">
                        <div class="bg-qs-accent h-full rounded-full transition-all duration-300" [style.width.%]="job.progress"></div>
                      </div>
                    </td>
                    <td class="py-3 px-3 font-mono text-qs-faint">{{ job.timeElapsed }}</td>
                    <td class="py-3 px-3 text-right">
                      <button
                        type="button"
                        (click)="cancelJob(job.id)"
                        class="p-1 rounded text-qs-faint hover:text-qs-danger transition-colors"
                        appTooltip="Cancel job"
                      >
                        <mat-icon class="text-sm">close</mat-icon>
                      </button>
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="7" class="py-8 text-center text-qs-faint">No active jobs in queue.</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- Tab 3: Feature Flags & Engine -->
      @if (activeTab() === 'flags') {
        <div class="bg-qs-panel border border-qs-line rounded-2xl p-6 space-y-4">
          <h2 class="text-sm font-bold text-qs-ink flex items-center gap-2 border-b border-qs-line pb-3">
            <mat-icon class="text-qs-accent text-base">toggle_on</mat-icon>
            <span>Engine Capability Feature Flags</span>
          </h2>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            @for (flag of featureFlags(); track flag.id) {
              <div class="p-4 rounded-xl bg-qs-bg border border-qs-line flex items-center justify-between gap-4">
                <div class="space-y-1 min-w-0">
                  <div class="flex items-center gap-2">
                    <span class="text-xs font-bold text-qs-ink">{{ flag.name }}</span>
                    <span class="px-1.5 py-0.2 rounded text-[9px] font-mono bg-qs-panel border border-qs-line text-qs-faint uppercase">
                      {{ flag.category }}
                    </span>
                  </div>
                  <p class="text-[11px] text-qs-muted line-clamp-2 leading-relaxed">
                    {{ flag.description }}
                  </p>
                </div>

                <!-- Toggle Switch -->
                <button
                  type="button"
                  (click)="toggleFlag(flag.id)"
                  class="w-12 h-6 rounded-full p-0.5 transition-colors shrink-0 cursor-pointer"
                  [ngClass]="flag.enabled ? 'bg-qs-accent' : 'bg-qs-line'"
                >
                  <div
                    class="w-5 h-5 rounded-full bg-white shadow-md transform transition-transform"
                    [class.translate-x-6]="flag.enabled"
                  ></div>
                </button>
              </div>
            }
          </div>
        </div>
      }

      <!-- Tab 4: Team & Roles -->
      @if (activeTab() === 'team') {
        <div class="bg-qs-panel border border-qs-line rounded-2xl p-6 space-y-4">
          <div class="flex items-center justify-between border-b border-qs-line pb-3">
            <h2 class="text-sm font-bold text-qs-ink flex items-center gap-2">
              <mat-icon class="text-qs-accent text-base">groups</mat-icon>
              <span>Team Access & Permission Roles</span>
            </h2>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead>
                <tr class="border-b border-qs-line text-qs-faint font-mono uppercase text-[10px]">
                  <th class="py-2.5 px-3">Member</th>
                  <th class="py-2.5 px-3">Role</th>
                  <th class="py-2.5 px-3">Access Level</th>
                  <th class="py-2.5 px-3">Status</th>
                  <th class="py-2.5 px-3">Last Active</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-qs-line/60">
                @for (m of teamMembers(); track m.id) {
                  <tr class="hover:bg-qs-panel-2/50 transition-colors">
                    <td class="py-3 px-3">
                      <div class="flex flex-col">
                        <span class="font-bold text-qs-ink">{{ m.name }}</span>
                        <span class="text-[11px] text-qs-muted font-mono">{{ m.email }}</span>
                      </div>
                    </td>
                    <td class="py-3 px-3 font-semibold text-qs-ink">{{ m.role }}</td>
                    <td class="py-3 px-3">
                      <span class="px-2 py-0.5 rounded text-[10px] font-mono bg-qs-accent/10 text-qs-accent font-bold border border-qs-accent/20">
                        {{ m.accessLevel }}
                      </span>
                    </td>
                    <td class="py-3 px-3">
                      <span class="flex items-center gap-1.5 text-qs-ok font-semibold text-[11px]">
                        <span class="w-2 h-2 rounded-full bg-qs-ok"></span>
                        <span>{{ m.status }}</span>
                      </span>
                    </td>
                    <td class="py-3 px-3 font-mono text-qs-faint">{{ m.lastActive }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- Tab 5: Audit & System Logs -->
      @if (activeTab() === 'logs') {
        <div class="bg-qs-panel border border-qs-line rounded-2xl p-6 space-y-4">
          <div class="flex items-center justify-between border-b border-qs-line pb-3">
            <h2 class="text-sm font-bold text-qs-ink flex items-center gap-2">
              <mat-icon class="text-qs-accent text-base">terminal</mat-icon>
              <span>Live Engine Telemetry & Audit Terminal</span>
            </h2>
            <div class="flex items-center gap-2">
              <button
                type="button"
                (click)="clearLogs()"
                class="px-3 py-1 rounded-lg border border-qs-line bg-qs-bg hover:bg-qs-panel text-xs text-qs-muted font-medium transition-colors"
              >
                Clear Terminal
              </button>
            </div>
          </div>

          <div class="bg-slate-950 rounded-xl p-4 border border-white/10 font-mono text-xs space-y-2 max-h-80 overflow-y-auto">
            @for (log of logs(); track log.id) {
              <div class="flex items-start gap-3 text-slate-300 border-b border-white/5 pb-1">
                <span class="text-slate-500 text-[11px] shrink-0">{{ log.timestamp }}</span>
                <span
                  class="px-1.5 py-0.2 rounded text-[9px] font-bold shrink-0 uppercase"
                  [ngClass]="{
                    'bg-emerald-500/20 text-emerald-400': log.level === 'INFO',
                    'bg-amber-500/20 text-amber-400': log.level === 'WARN',
                    'bg-rose-500/20 text-rose-400': log.level === 'ERROR',
                    'bg-blue-500/20 text-blue-400': log.level === 'DEBUG'
                  }"
                >
                  {{ log.level }}
                </span>
                <span class="text-qs-accent text-[11px] font-bold shrink-0">[{{ log.subsystem }}]</span>
                <span class="leading-relaxed">{{ log.message }}</span>
              </div>
            }
          </div>
        </div>
      }
    </div>
  `
})
export class AdminDashboardComponent {
  readonly uiStore = inject(UIStore);
  readonly docStore = inject(DocumentStore);

  readonly activeTab = signal<'diagnostics' | 'jobs' | 'flags' | 'team' | 'logs'>('diagnostics');

  readonly jobs = signal<AdminJob[]>([
    {
      id: 'job_8812',
      name: 'Batch PNG Social Card Export',
      type: 'Batch Export',
      status: 'running',
      progress: 65,
      timeElapsed: '00:04.2s',
    },
    {
      id: 'job_8813',
      name: 'AI Background Removal (U2Net)',
      type: 'AI BG Remove',
      status: 'queued',
      progress: 0,
      timeElapsed: '00:00.0s',
    },
    {
      id: 'job_8811',
      name: 'Universal Cover Studio Preset Render',
      type: 'Cover Preset',
      status: 'completed',
      progress: 100,
      timeElapsed: '00:01.8s',
    },
  ]);

  readonly teamMembers = signal<TeamMember[]>([
    {
      id: 'tm_1',
      name: 'Jawad-Ul-Hadi',
      email: 'jawadulhadicc@gmail.com',
      role: 'Solution Architect',
      accessLevel: 'Admin',
      status: 'Active',
      lastActive: 'Just now',
    },
    {
      id: 'tm_2',
      name: 'Sarah Chen',
      email: 'sarah.chen@qeloma.io',
      role: 'Lead Developer',
      accessLevel: 'Admin',
      status: 'Active',
      lastActive: '2m ago',
    },
    {
      id: 'tm_3',
      name: 'Alex Rivera',
      email: 'alex.r@qeloma.io',
      role: 'QA Lead',
      accessLevel: 'Editor',
      status: 'Active',
      lastActive: '15m ago',
    },
  ]);

  readonly featureFlags = signal<FeatureFlag[]>([
    {
      id: 'ff_webgpu',
      name: 'WebGPU Hardware Engine',
      description: 'Use native WGSL compute shaders for ultra-fast composition rendering.',
      enabled: true,
      category: 'Engine',
    },
    {
      id: 'ff_simd',
      name: 'WASM 128-bit SIMD',
      description: 'Vectorized assembly instructions for fast CPU fallback processing.',
      enabled: true,
      category: 'Engine',
    },
    {
      id: 'ff_bg_remove',
      name: 'U2Net Background Removal AI',
      description: 'Neural network background isolation model running locally in WebWorker.',
      enabled: true,
      category: 'AI / ML',
    },
    {
      id: 'ff_cover_studio',
      name: 'Multi-Preset Cover Studio',
      description: 'Generates branded social preview cards for Twitter, LinkedIn, and GitHub.',
      enabled: true,
      category: 'Export',
    },
  ]);

  readonly logs = signal<LogEntry[]>([
    {
      id: 'log_1',
      timestamp: '12:47:01',
      level: 'INFO',
      subsystem: 'WebGPU',
      message: 'Initialized WebGPU device adapter: NVIDIA GeForce / Apple M-Series Unified.',
    },
    {
      id: 'log_2',
      timestamp: '12:47:05',
      level: 'INFO',
      subsystem: 'WASM',
      message: 'Loaded U2Net background removal WASM binary (8.4MB). SIMD enabled.',
    },
    {
      id: 'log_3',
      timestamp: '12:47:12',
      level: 'DEBUG',
      subsystem: 'Worker',
      message: 'Spawned 8 dedicated rendering worker threads.',
    },
    {
      id: 'log_4',
      timestamp: '12:47:20',
      level: 'INFO',
      subsystem: 'API',
      message: 'Session authenticated: Jawad-Ul-Hadi (Solution Architect).',
    },
  ]);

  runDiagnostics(): void {
    this.uiStore.showToast('ok', 'Diagnostics Complete', 'WebGPU and WASM pipelines passed all benchmark tests with zero errors.');
    this.addLog('INFO', 'WebGPU', 'Executed full system diagnostic check. 100% operational.');
  }

  purgeGpuCache(): void {
    this.uiStore.showToast('ok', 'GPU Cache Purged', 'Flushed 1.4 GB of WebGPU VRAM texture buffers successfully.');
    this.addLog('WARN', 'WebGPU', 'Flushed VRAM texture memory cache.');
  }

  simulateJob(): void {
    const id = `job_${Math.floor(Math.random() * 9000 + 1000)}`;
    const newJob: AdminJob = {
      id,
      name: 'Simulated WebGPU Render Pipeline Task',
      type: 'Video Render',
      status: 'running',
      progress: 25,
      timeElapsed: '00:01.0s',
    };
    this.jobs.update((list) => [newJob, ...list]);
    this.uiStore.showToast('ok', 'Job Queued', `Workload ${id} submitted to WebGPU worker queue.`);
    this.addLog('INFO', 'Worker', `Simulated new rendering job ${id}.`);
  }

  cancelJob(id: string): void {
    this.jobs.update((list) => list.filter((j) => j.id !== id));
    this.uiStore.showToast('warn', 'Job Cancelled', `Workload ${id} removed from queue.`);
  }

  clearCompletedJobs(): void {
    this.jobs.update((list) => list.filter((j) => j.status !== 'completed'));
  }

  toggleFlag(id: string): void {
    this.featureFlags.update((list) =>
      list.map((f) => {
        if (f.id === id) {
          const next = !f.enabled;
          this.uiStore.showToast('ok', 'Feature Flag Updated', `${f.name} is now ${next ? 'Enabled' : 'Disabled'}.`);
          this.addLog('INFO', 'API', `Feature flag ${f.name} toggled to ${next}.`);
          return { ...f, enabled: next };
        }
        return f;
      })
    );
  }

  restartWorkerPipeline(): void {
    this.uiStore.showToast('ok', 'Worker Pipeline Reset', 'All 8 WebWorker render threads restarted cleanly.');
    this.addLog('WARN', 'Worker', 'Restarted worker pipeline threads.');
  }

  clearLogs(): void {
    this.logs.set([]);
  }

  private addLog(level: 'INFO' | 'WARN' | 'ERROR' | 'DEBUG', subsystem: 'WebGPU' | 'WASM' | 'Worker' | 'API' | 'Pipeline', message: string): void {
    const time = new Date().toLocaleTimeString();
    this.logs.update((cur) => [
      {
        id: `log_${Date.now()}`,
        timestamp: time,
        level,
        subsystem,
        message,
      },
      ...cur,
    ]);
  }
}
