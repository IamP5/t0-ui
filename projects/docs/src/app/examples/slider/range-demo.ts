import { Component } from '@angular/core';
import { Slider } from '@/components/ui/slider/slider';

@Component({
  selector: 'docs-slider-range-demo',
  imports: [Slider],
  template: `
    <div
      t0Slider
      aria-label="Price range"
      [thumbLabels]="['Minimum price', 'Maximum price']"
      [defaultValue]="[25, 50]"
      [max]="100"
      [step]="5"
      class="mx-auto w-full max-w-xs"
    ></div>
  `,
})
export class SliderRangeDemo {}
