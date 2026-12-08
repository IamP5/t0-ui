import { Component } from '@angular/core';
import { Slider } from '@/components/ui/slider/slider';

@Component({
  selector: 'docs-slider-multiple-demo',
  imports: [Slider],
  template: `
    <div
      t0Slider
      aria-label="Levels"
      [thumbLabels]="['First level', 'Second level', 'Third level']"
      [defaultValue]="[10, 20, 70]"
      [max]="100"
      [step]="10"
      class="mx-auto w-full max-w-xs"
    ></div>
  `,
})
export class SliderMultipleDemo {}
