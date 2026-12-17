import { Component, afterNextRender, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import { Slider, SliderHistogram, SliderTooltip } from '@/components/ui/slider/slider';

// Every thumb, range and bubble is named by the id of its slider: `price-thumb-0`, `price-range`.
@Component({
  selector: 'app-root',
  imports: [FormsModule, Slider, SliderHistogram, SliderTooltip],
  template: `
    <div class="flex w-[400px] flex-col gap-12 p-10">
      <div t0Slider id="price" aria-label="Price" [thumbLabels]="['Low', 'High']" [(value)]="price">
        <div t0SliderHistogram id="chart" [values]="values" [bins]="10"></div>
      </div>
      <div t0Slider id="volume" aria-label="Volume" [(value)]="volume">
        <span *t0SliderTooltip="let value">{{ value }}%</span>
      </div>
      <div t0Slider id="model" aria-label="Model" [(ngModel)]="model"></div>
      <div t0Slider id="edge" aria-label="Edge" [(value)]="edge" thumbAlignment="edge"></div>
      <div class="h-40">
        <div t0Slider id="bass" aria-label="Bass" orientation="vertical" [(value)]="bass">
          <span *t0SliderTooltip="let value">{{ value }}</span>
        </div>
      </div>
    </div>
    <!-- So a finger that goes up or down on a slider has a page to scroll. -->
    <div style="height: 1200px"></div>
  `,
})
export class App {
  readonly price = signal<number | number[]>([20, 60]);
  readonly volume = signal<number | number[]>(20);
  readonly model = signal<number | number[]>(70);
  readonly edge = signal<number | number[]>(0);
  readonly bass = signal<number | number[]>(20);
  readonly values = [5, 15, 15, 25, 25, 25, 35, 35, 45, 55, 100];

  constructor() {
    Object.assign(globalThis, { app: this });
    // As any page that measures itself: the thumbs are placed before the form writes its value.
    afterNextRender(() => document.querySelectorAll('[data-slot="slider-thumb"]').forEach((thumb) => getComputedStyle(thumb).insetInlineStart));
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] }).then(() => {
  for (const id of ['price', 'volume', 'model', 'edge', 'bass']) {
    const root = document.getElementById(id)!;
    root.querySelectorAll('[data-slot="slider-thumb"]').forEach((thumb, index) => (thumb.id = `${id}-thumb-${index}`));
    root.querySelector('[data-slot="slider-track"] > *')!.id = `${id}-range`;
    root.querySelector('[data-slot="slider-track"]')!.id = `${id}-track`;
    root.querySelector('[data-slot="slider-tooltip"]')?.setAttribute('id', `${id}-tooltip`);
  }
  document.querySelector('#chart [data-slot="slider-indicator"]')!.id = 'lit';
});
