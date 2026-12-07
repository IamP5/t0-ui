import { Component } from '@angular/core';
import { Slider } from '@/components/ui/slider/slider';

@Component({
  selector: 'docs-slider-demo',
  imports: [Slider],
  template: `
    <div t0Slider aria-label="Volume" [defaultValue]="[75]" [max]="100" [step]="1" class="mx-auto w-full max-w-xs"></div>
  `,
})
export class SliderDemo {}
