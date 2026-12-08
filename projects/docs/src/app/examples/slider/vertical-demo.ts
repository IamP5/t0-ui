import { Component } from '@angular/core';
import { Slider } from '@/components/ui/slider/slider';

// Upstream passes `h-40` alone. React's merge keeps the slider's own `data-vertical:h-full` beside it, and
// override() would drop that, so the demo writes it again to draw what React draws.
@Component({
  selector: 'docs-slider-vertical-demo',
  imports: [Slider],
  template: `
    <div class="mx-auto flex w-full max-w-xs items-center justify-center gap-6">
      <div
        t0Slider
        aria-label="Bass"
        [defaultValue]="[50]"
        [max]="100"
        [step]="1"
        orientation="vertical"
        class="h-40 data-[orientation=vertical]:h-full"
      ></div>
      <div
        t0Slider
        aria-label="Treble"
        [defaultValue]="[25]"
        [max]="100"
        [step]="1"
        orientation="vertical"
        class="h-40 data-[orientation=vertical]:h-full"
      ></div>
    </div>
  `,
})
export class SliderVerticalDemo {}
