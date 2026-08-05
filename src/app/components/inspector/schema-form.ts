import { Component, ChangeDetectionStrategy, Input, Output, EventEmitter, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ParamsSchema, SchemaField } from '../../../core/types';

@Component({
  selector: 'app-schema-form',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col gap-4 text-xs">
      <!-- Primary Fields -->
      @for (field of primaryFields; track field.key) {
        <div class="flex flex-col gap-1.5">
          <div class="flex items-center justify-between">
            <label [for]="field.key" class="font-medium text-qs-ink">{{ field.label }}</label>

            <!-- Numeric Readout for Sliders -->
            @if (field.type === 'range') {
              <span class="font-mono text-[11px] text-qs-muted bg-qs-bg px-1.5 py-0.5 rounded border border-qs-line">
                {{ values[field.key] }}
              </span>
            }
          </div>

          <!-- Slider + Mono Input -->
          @if (field.control === 'slider') {
            <div class="flex items-center gap-2">
              <input
                type="range"
                [id]="field.key"
                [min]="field.min || 0"
                [max]="field.max || 100"
                [step]="field.step || 1"
                [ngModel]="values[field.key]"
                (ngModelChange)="onValueChange(field.key, $event)"
                class="flex-1 accent-qs-accent h-1.5 bg-qs-line rounded-lg appearance-none cursor-pointer"
              />
              <input
                type="number"
                [min]="field.min || 0"
                [max]="field.max || 100"
                [step]="field.step || 1"
                [ngModel]="values[field.key]"
                (ngModelChange)="onValueChange(field.key, $event)"
                class="w-14 bg-qs-bg border border-qs-line rounded px-1.5 py-0.5 font-mono text-[11px] text-qs-ink focus:border-qs-focus focus:outline-none"
              />
            </div>
          }

          <!-- Segmented Control -->
          @if (field.control === 'segmented' && field.options) {
            <div class="flex bg-qs-bg p-0.5 rounded-lg border border-qs-line">
              @for (opt of field.options; track opt.value) {
                <button
                  type="button"
                  (click)="onValueChange(field.key, opt.value)"
                  class="flex-1 py-1 rounded-md font-medium text-[11px] transition-colors"
                  [ngClass]="{
                    'bg-qs-panel text-qs-ink shadow-xs': values[field.key] === opt.value,
                    'text-qs-muted hover:text-qs-ink': values[field.key] !== opt.value
                  }"
                >
                  {{ opt.label }}
                </button>
              }
            </div>
          }

          <!-- Select Dropdown -->
          @if (field.control === 'select' && field.options) {
            <select
              [id]="field.key"
              [ngModel]="values[field.key]"
              (ngModelChange)="onValueChange(field.key, $event)"
              class="bg-qs-bg border border-qs-line rounded-lg p-2 text-xs text-qs-ink focus:border-qs-focus focus:outline-none"
            >
              @for (opt of field.options; track opt.value) {
                <option [value]="opt.value" class="bg-qs-panel text-qs-ink">{{ opt.label }}</option>
              }
            </select>
          }

          <!-- Toggle Switch -->
          @if (field.control === 'toggle') {
            <div class="flex items-center justify-between">
              <span class="text-xs text-qs-muted">{{ field.hint || 'Enable setting' }}</span>
              <button
                type="button"
                (click)="onValueChange(field.key, !values[field.key])"
                class="w-9 h-5 rounded-full p-0.5 transition-colors relative"
                [ngClass]="{
                  'bg-qs-accent': values[field.key],
                  'bg-qs-line': !values[field.key]
                }"
              >
                <span
                  class="block w-4 h-4 rounded-full bg-white transition-transform duration-160 shadow-xs"
                  [ngClass]="{
                    'translate-x-4': values[field.key],
                    'translate-x-0': !values[field.key]
                  }"
                ></span>
              </button>
            </div>
          }

          <!-- Stepper Input -->
          @if (field.control === 'stepper') {
            <div class="flex items-center gap-1 bg-qs-bg border border-qs-line rounded-lg p-1">
              <button
                type="button"
                (click)="stepValue(field, -1)"
                class="w-6 h-6 rounded bg-qs-panel flex items-center justify-center text-qs-ink hover:bg-qs-panel-2"
              >
                <mat-icon class="text-xs">remove</mat-icon>
              </button>
              <input
                type="number"
                [ngModel]="values[field.key]"
                (ngModelChange)="onValueChange(field.key, $event)"
                class="flex-1 bg-transparent text-center font-mono text-xs text-qs-ink focus:outline-none"
              />
              <button
                type="button"
                (click)="stepValue(field, 1)"
                class="w-6 h-6 rounded bg-qs-panel flex items-center justify-center text-qs-ink hover:bg-qs-panel-2"
              >
                <mat-icon class="text-xs">add</mat-icon>
              </button>
            </div>
          }

          <!-- Color Swatch & Picker -->
          @if (field.control === 'color') {
            <div class="flex items-center gap-2">
              <input
                type="color"
                [ngModel]="values[field.key]"
                (ngModelChange)="onValueChange(field.key, $event)"
                class="w-8 h-8 rounded-lg border border-qs-line cursor-pointer bg-transparent"
              />
              <input
                type="text"
                [ngModel]="values[field.key]"
                (ngModelChange)="onValueChange(field.key, $event)"
                class="flex-1 bg-qs-bg border border-qs-line rounded-lg px-2 py-1 font-mono text-xs text-qs-ink uppercase focus:border-qs-focus focus:outline-none"
              />
            </div>
          }

          @if (field.hint && field.control !== 'toggle') {
            <span class="text-[10px] text-qs-faint">{{ field.hint }}</span>
          }
        </div>
      }

      <!-- Advanced Collapsible Group -->
      @if (advancedFields.length > 0) {
        <div class="mt-2 border-t border-qs-line/60 pt-3">
          <button
            type="button"
            (click)="showAdvanced.set(!showAdvanced())"
            class="flex items-center justify-between w-full py-1 text-xs font-semibold text-qs-muted hover:text-qs-ink transition-colors"
          >
            <span>Advanced Parameters</span>
            <mat-icon class="text-sm transition-transform duration-160" [class.rotate-180]="showAdvanced()">
              expand_more
            </mat-icon>
          </button>

          @if (showAdvanced()) {
            <div class="flex flex-col gap-3 mt-3 pl-1 border-l-2 border-qs-line/40">
              @for (field of advancedFields; track field.key) {
                <div class="flex flex-col gap-1">
                  <label [for]="field.key" class="font-medium text-qs-ink">{{ field.label }}</label>

                  @if (field.control === 'slider') {
                    <div class="flex items-center gap-2">
                      <input
                        type="range"
                        [min]="field.min || 0"
                        [max]="field.max || 1"
                        [step]="field.step || 0.05"
                        [ngModel]="values[field.key]"
                        (ngModelChange)="onValueChange(field.key, $event)"
                        class="flex-1 accent-qs-accent h-1.5 bg-qs-line rounded-lg appearance-none cursor-pointer"
                      />
                      <span class="font-mono text-[10px] text-qs-muted w-8 text-right">
                        {{ values[field.key] }}
                      </span>
                    </div>
                  }

                  @if (field.control === 'toggle') {
                    <div class="flex items-center justify-between">
                      <span class="text-[11px] text-qs-muted">{{ field.hint }}</span>
                      <button
                        type="button"
                        (click)="onValueChange(field.key, !values[field.key])"
                        class="w-8 h-4 rounded-full p-0.5 transition-colors relative"
                        [ngClass]="{ 'bg-qs-accent': values[field.key], 'bg-qs-line': !values[field.key] }"
                      >
                        <span
                          class="block w-3 h-3 rounded-full bg-white transition-transform"
                          [ngClass]="{ 'translate-x-4': values[field.key], 'translate-x-0': !values[field.key] }"
                        ></span>
                      </button>
                    </div>
                  }
                </div>
              }
            </div>
          }
        </div>
      }
    </div>
  `
})
export class SchemaFormComponent {
  @Input() schema!: ParamsSchema;
  @Input() values: Record<string, unknown> = {};
  @Output() valuesChange = new EventEmitter<Record<string, unknown>>();

  readonly showAdvanced = signal(false);

  get primaryFields(): SchemaField[] {
    return this.schema?.fields?.filter((f: SchemaField) => !f.advanced) || [];
  }

  get advancedFields(): SchemaField[] {
    return this.schema?.fields?.filter((f: SchemaField) => f.advanced) || [];
  }

  onValueChange(key: string, value: unknown): void {
    const updated = { ...this.values, [key]: value };
    this.valuesChange.emit(updated);
  }

  stepValue(field: SchemaField, dir: number): void {
    const curr = Number(this.values[field.key]) || 0;
    const step = field.step || 1;
    let next = curr + dir * step;
    if (field.min !== undefined) next = Math.max(field.min, next);
    if (field.max !== undefined) next = Math.min(field.max, next);
    this.onValueChange(field.key, next);
  }
}
