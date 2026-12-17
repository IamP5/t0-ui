import { Component } from '@angular/core';
import { Slider, SliderTooltip } from '@/components/ui/slider/slider';

@Component({
  selector: 'docs-slider-ends-demo',
  imports: [Slider, SliderTooltip],
  template: `
    <div class="mx-auto flex w-full max-w-xs flex-col gap-10">
      <div t0Slider aria-label="Volume" [defaultValue]="100">
        <span *t0SliderTooltip="let value">{{ value }}</span>
      </div>
      <div t0Slider aria-label="Price range" [thumbLabels]="['Lowest price', 'Highest price']" [defaultValue]="[0, 70]">
        <span *t0SliderTooltip="let value">{{ value }}</span>
      </div>
    </div>
  `,
})
export class SliderEndsDemo {}
