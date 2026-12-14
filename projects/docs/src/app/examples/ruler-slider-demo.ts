import { Component } from '@angular/core';
import { SliderValue } from '@ui-sdk/angular/slider';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { RulerSlider, RulerSliderIndicator, RulerSliderTrack } from '@/components/ui/ruler-slider/ruler-slider';

@Component({
  selector: 'docs-ruler-slider-demo',
  imports: [Field, FieldLabel, RulerSlider, RulerSliderIndicator, RulerSliderTrack, SliderValue],
  template: `
    <div t0Field class="w-full max-w-sm">
      <div t0RulerSlider [defaultValue]="72.5" [min]="40" [max]="120" [step]="0.5" [format]="{ style: 'unit', unit: 'kilogram' }">
        <div class="flex flex-col items-center gap-1">
          <label t0FieldLabel>Weight</label>
          <output uiSliderValue class="text-3xl font-semibold tabular-nums"></output>
        </div>
        <div t0RulerSliderTrack>
          <div t0RulerSliderIndicator></div>
        </div>
      </div>
    </div>
  `,
})
export class RulerSliderDemo {}
