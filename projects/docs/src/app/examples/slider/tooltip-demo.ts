import { Component } from '@angular/core';
import { Slider, SliderTooltip } from '@/components/ui/slider/slider';

@Component({
  selector: 'docs-slider-tooltip-demo',
  imports: [Slider, SliderTooltip],
  template: `
    <div t0Slider aria-label="Opacity" [defaultValue]="60" [step]="5" [format]="percent" class="mx-auto w-full max-w-xs">
      <span *t0SliderTooltip="let value">{{ percent(value) }}</span>
    </div>
  `,
})
export class SliderTooltipDemo {
  protected readonly percent = (value: number) => `${value}%`;
}
