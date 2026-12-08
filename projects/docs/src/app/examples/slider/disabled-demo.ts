import { Component } from '@angular/core';
import { Slider } from '@/components/ui/slider/slider';

@Component({
  selector: 'docs-slider-disabled-demo',
  imports: [Slider],
  template: `
    <div t0Slider aria-label="Volume" [defaultValue]="[50]" [max]="100" [step]="1" disabled class="mx-auto w-full max-w-xs"></div>
  `,
})
export class SliderDisabledDemo {}
