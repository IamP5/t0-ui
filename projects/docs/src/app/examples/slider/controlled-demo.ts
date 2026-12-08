import { Component, signal } from '@angular/core';
import { Label } from '@/components/ui/label/label';
import { Slider } from '@/components/ui/slider/slider';

@Component({
  selector: 'docs-slider-controlled-demo',
  imports: [Label, Slider],
  template: `
    <div class="mx-auto grid w-full max-w-xs gap-3">
      <div class="flex items-center justify-between gap-2">
        <label t0Label for="slider-demo-temperature">Temperature</label>
        <span class="text-sm text-muted-foreground">{{ [value()].flat().join(', ') }}</span>
      </div>
      <div
        t0Slider
        id="slider-demo-temperature"
        [thumbLabels]="['Lowest temperature', 'Highest temperature']"
        [(value)]="value"
        [min]="0"
        [max]="1"
        [step]="0.1"
      ></div>
    </div>
  `,
})
export class SliderControlledDemo {
  protected readonly value = signal<number | number[]>([0.3, 0.7]);
}
