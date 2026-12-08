import { Component, computed, signal } from '@angular/core';
import { Field, FieldDescription, FieldTitle } from '@/components/ui/field/field';
import { Slider } from '@/components/ui/slider/slider';

@Component({
  selector: 'docs-field-slider-demo',
  imports: [Field, FieldDescription, FieldTitle, Slider],
  template: `
    <div t0Field class="w-full max-w-xs">
      <div t0FieldTitle>Price Range</div>
      <p t0FieldDescription>
        Set your budget range ($<span class="font-medium tabular-nums">{{ range()[0] }}</span> -
        <span class="font-medium tabular-nums">{{ range()[1] }}</span>).
      </p>
      <div
        t0Slider
        aria-label="Price Range"
        [thumbLabels]="['Minimum price', 'Maximum price']"
        [(value)]="value"
        [max]="1000"
        [min]="0"
        [step]="10"
        class="mt-2 w-full"
      ></div>
    </div>
  `,
})
export class FieldSliderDemo {
  protected readonly value = signal<number | number[]>([200, 800]);
  protected readonly range = computed(() => [this.value()].flat());
}
