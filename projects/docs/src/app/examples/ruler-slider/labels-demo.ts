import { Component } from '@angular/core';
import { SliderValue } from '@ui-sdk/angular/slider';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { RulerSlider, RulerSliderIndicator, RulerSliderTrack } from '@/components/ui/ruler-slider/ruler-slider';

@Component({
  selector: 'docs-ruler-slider-labels-demo',
  imports: [Field, FieldLabel, RulerSlider, RulerSliderIndicator, RulerSliderTrack, SliderValue],
  template: `
    <div t0Field class="w-full max-w-sm">
      <div t0RulerSlider [defaultValue]="570" [max]="1440" [step]="5" [largeStep]="60" [format]="time">
        <div class="flex flex-col items-center gap-1">
          <label t0FieldLabel>Start of the meeting</label>
          <output uiSliderValue class="text-3xl font-semibold tabular-nums"></output>
        </div>
        <div t0RulerSliderTrack [majorEvery]="12" [spacing]="8" [tickLabel]="time">
          <div t0RulerSliderIndicator></div>
        </div>
      </div>
    </div>
  `,
})
export class RulerSliderLabelsDemo {
  /** Minutes since midnight as a time of day. */
  protected readonly time = (minutes: number) => [Math.floor(minutes / 60), minutes % 60].map((part) => String(part).padStart(2, '0')).join(':');
}
