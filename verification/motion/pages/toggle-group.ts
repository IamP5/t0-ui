import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { ToggleGroup, ToggleGroupIndicator, ToggleGroupItem } from '@/components/ui/toggle-group/toggle-group';

// A group with the id of its indicator, and its twin without one, `plain-<id>`, whose toggles have to look the same.
@Component({
  selector: 'app-root',
  imports: [ToggleGroup, ToggleGroupIndicator, ToggleGroupItem],
  template: `
    <div class="flex flex-col items-start gap-6 p-10">
      <button id="before">Before</button>
      <div id="group" t0ToggleGroup [(value)]="range" [multiple]="multiple()" aria-label="Range">
        <span id="fill" t0ToggleGroupIndicator></span>
        <button t0ToggleGroupItem id="day" value="day" [style.padding-inline.px]="pad()">Day</button>
        <button t0ToggleGroupItem id="week" value="week" [style.padding-inline.px]="pad()">A whole week</button>
        <button t0ToggleGroupItem id="month" value="month" [style.padding-inline.px]="pad()">Month</button>
      </div>
      <div t0ToggleGroup [defaultValue]="['a']" aria-label="Color">
        <span id="ink" t0ToggleGroupIndicator class="bg-primary"></span>
        @for (value of ['a', 'b']; track value) {
          <button t0ToggleGroupItem [id]="'ink-' + value" [value]="value" class="data-pressed:text-primary-foreground data-pressed:hover:bg-transparent">Option {{ value }}</button>
        }
      </div>
      <span id="primary" class="bg-primary text-primary-foreground">Primary</span>
      @for (group of joined; track group.id) {
        @for (bare of [false, true]; track bare) {
          <div
            t0ToggleGroup
            [variant]="group.variant"
            [orientation]="group.orientation"
            [spacing]="0"
            [defaultValue]="['a']"
            [disabled]="group.id === 'off'"
            [attr.aria-label]="group.id"
          >
            @if (!bare) {
              <span [id]="group.id" t0ToggleGroupIndicator></span>
            }
            @for (value of ['a', 'b', 'c']; track value) {
              <button t0ToggleGroupItem [id]="(bare ? 'plain-' : '') + group.id + '-' + value" [value]="value">Option {{ value }}</button>
            }
          </div>
        }
      }
    </div>
  `,
})
export class App {
  readonly range = signal(['day']);
  readonly multiple = signal(false);
  readonly pad = signal(12.3);
  readonly joined = [
    { id: 'row', variant: 'outline', orientation: 'horizontal' },
    { id: 'bare-row', variant: 'default', orientation: 'horizontal' },
    { id: 'column', variant: 'outline', orientation: 'vertical' },
    { id: 'off', variant: 'outline', orientation: 'horizontal' },
  ] as const;

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
