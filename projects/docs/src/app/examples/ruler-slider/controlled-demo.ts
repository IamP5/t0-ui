import { Component, computed, signal } from '@angular/core';
import { AnimatedCounter } from '@/components/ui/animated-counter/animated-counter';
import { Button } from '@/components/ui/button/button';
import { RulerSlider, RulerSliderIndicator, RulerSliderTrack } from '@/components/ui/ruler-slider/ruler-slider';

@Component({
  selector: 'docs-ruler-slider-controlled-demo',
  imports: [AnimatedCounter, Button, RulerSlider, RulerSliderIndicator, RulerSliderTrack],
  template: `
    <div class="flex w-full max-w-sm flex-col items-center gap-4">
      <p class="text-3xl font-semibold"><span t0AnimatedCounter [value]="minutes()"></span> min</p>
      <div t0RulerSlider [(value)]="value" [min]="1" [max]="90">
        <div t0RulerSliderTrack [majorEvery]="5" [spacing]="12">
          <div t0RulerSliderIndicator aria-label="Focus time"></div>
        </div>
      </div>
      <div class="flex gap-2">
        @for (preset of presets; track preset) {
          <button t0Button variant="outline" size="sm" (click)="value.set(preset)">{{ preset }} min</button>
        }
      </div>
    </div>
  `,
})
export class RulerSliderControlledDemo {
  protected readonly presets = [15, 25, 50];
  protected readonly value = signal<number | number[]>(25);
  protected readonly minutes = computed(() => [this.value()].flat()[0]);
}
