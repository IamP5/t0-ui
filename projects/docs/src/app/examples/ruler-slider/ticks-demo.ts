import { Component } from '@angular/core';
import { SliderValue } from '@ui-sdk/angular/slider';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { RulerSlider, RulerSliderIndicator, RulerSliderTrack } from '@/components/ui/ruler-slider/ruler-slider';

@Component({
  selector: 'docs-ruler-slider-ticks-demo',
  imports: [Field, FieldLabel, RulerSlider, RulerSliderIndicator, RulerSliderTrack, SliderValue],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-8">
      <div t0Field>
        <div t0RulerSlider [defaultValue]="1.8" [min]="1" [max]="22" [step]="0.1" [largeStep]="1">
          <div class="flex items-center justify-between">
            <label t0FieldLabel>Aperture</label>
            <output uiSliderValue class="text-sm text-muted-foreground tabular-nums"></output>
          </div>
          <div t0RulerSliderTrack [spacing]="16" [majorEvery]="5">
            <div t0RulerSliderIndicator></div>
          </div>
        </div>
      </div>
      <div t0Field>
        <div t0RulerSlider [defaultValue]="400" [min]="0" [max]="3200" [step]="25" [largeStep]="200">
          <div class="flex items-center justify-between">
            <label t0FieldLabel>Sensitivity</label>
            <output uiSliderValue class="text-sm text-muted-foreground tabular-nums"></output>
          </div>
          <div t0RulerSliderTrack [spacing]="7" [majorEvery]="8">
            <div t0RulerSliderIndicator></div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class RulerSliderTicksDemo {}
