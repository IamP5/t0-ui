import { Component, computed, signal } from '@angular/core';
import { Slider, SliderHistogram } from '@/components/ui/slider/slider';

// How many stays cost about 0, 10, 20 and so on, up to 290 dollars a night.
const STAYS = [0, 1, 2, 4, 7, 9, 12, 16, 19, 18, 22, 20, 17, 18, 14, 11, 12, 9, 8, 6, 7, 4, 3, 4, 2, 2, 1, 1, 0, 1];
const PRICES = STAYS.flatMap((count, index) => Array.from({ length: count }, () => index * 10));

@Component({
  selector: 'docs-slider-histogram-demo',
  imports: [Slider, SliderHistogram],
  template: `
    <div class="mx-auto grid w-full max-w-xs gap-4">
      <div class="flex items-center justify-between gap-2 text-sm">
        <span class="font-medium">Price per night</span>
        <span class="text-muted-foreground tabular-nums">{{ dollars(low()) }} to {{ dollars(high()) }}</span>
      </div>
      <div
        t0Slider
        aria-label="Price per night"
        [thumbLabels]="['Lowest price', 'Highest price']"
        [(value)]="range"
        [max]="300"
        [step]="5"
        [minStepsBetweenThumbs]="2"
        [format]="dollars"
      >
        <div t0SliderHistogram [values]="prices" [bins]="30"></div>
      </div>
      <p class="text-sm text-muted-foreground">{{ shown() }} stays</p>
    </div>
  `,
})
export class SliderHistogramDemo {
  protected readonly prices = PRICES;
  protected readonly range = signal<number | number[]>([60, 185]);
  protected readonly low = computed(() => [this.range()].flat()[0]);
  protected readonly high = computed(() => [this.range()].flat()[1]);
  protected readonly shown = computed(() => PRICES.filter((price) => price >= this.low() && price <= this.high()).length);
  protected readonly dollars = (value: number) => '$' + value;
}
