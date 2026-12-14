import { Component } from '@angular/core';
import { SliderValue } from '@ui-sdk/angular/slider';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import { RulerSlider, RulerSliderIndicator, RulerSliderTrack } from '@/components/ui/ruler-slider/ruler-slider';

@Component({
  selector: 'docs-ruler-slider-disabled-demo',
  imports: [Field, FieldDescription, FieldLabel, RulerSlider, RulerSliderIndicator, RulerSliderTrack, SliderValue],
  template: `
    <div t0Field data-disabled class="w-full max-w-sm">
      <div t0RulerSlider [defaultValue]="21" [min]="5" [max]="30" [step]="0.5" [format]="{ style: 'unit', unit: 'celsius' }" disabled>
        <div class="flex items-center justify-between">
          <label t0FieldLabel>Temperature</label>
          <output uiSliderValue class="text-sm text-muted-foreground tabular-nums"></output>
        </div>
        <div t0RulerSliderTrack>
          <div t0RulerSliderIndicator></div>
        </div>
      </div>
      <p t0FieldDescription>The building sets the temperature.</p>
    </div>
  `,
})
export class RulerSliderDisabledDemo {}
