import { Component } from '@angular/core';
import { SliderValue } from '@ui-sdk/angular/slider';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import { RulerSlider, RulerSliderIndicator, RulerSliderTrack } from '@/components/ui/ruler-slider/ruler-slider';

@Component({
  selector: 'docs-ruler-slider-lab',
  imports: [Field, FieldDescription, FieldLabel, RulerSlider, RulerSliderIndicator, RulerSliderTrack, SliderValue],
  template: `
    <div class="grid w-full gap-6 sm:grid-cols-2">
      <div t0RulerSlider>
        <div t0RulerSliderTrack><div t0RulerSliderIndicator aria-label="At the start"></div></div>
      </div>
      <div t0RulerSlider [defaultValue]="100">
        <div t0RulerSliderTrack><div t0RulerSliderIndicator aria-label="At the end"></div></div>
      </div>
      <div t0RulerSlider [defaultValue]="50" dir="rtl">
        <div t0RulerSliderTrack><div t0RulerSliderIndicator aria-label="Right to left"></div></div>
      </div>
      <div t0RulerSlider [defaultValue]="[30]" [step]="2">
        <div t0RulerSliderTrack [majorEvery]="3"><div t0RulerSliderIndicator aria-label="Odd ticks, in an array"></div></div>
      </div>
      <div t0RulerSlider [defaultValue]="50.4">
        <div t0RulerSliderTrack [spacing]="20" [majorEvery]="4"><div t0RulerSliderIndicator aria-label="Between two ticks"></div></div>
      </div>
      <div t0RulerSlider [defaultValue]="1500000" [max]="3000000" [step]="10000">
        <div t0RulerSliderTrack [spacing]="5" [majorEvery]="20"><div t0RulerSliderIndicator aria-label="Wide numbers"></div></div>
      </div>
      <div t0RulerSlider [defaultValue]="50" readOnly>
        <div t0RulerSliderTrack><div t0RulerSliderIndicator aria-label="Read-only"></div></div>
      </div>
      <div t0RulerSlider [defaultValue]="50" disabled>
        <div t0RulerSliderTrack><div t0RulerSliderIndicator aria-label="Disabled"></div></div>
      </div>
      <div t0RulerSlider [defaultValue]="50" class="w-40">
        <div t0RulerSliderTrack class="rounded-md bg-muted"><div t0RulerSliderIndicator aria-label="Small, with its own colors" class="bg-destructive"></div></div>
      </div>
      <div t0Field>
        <div t0RulerSlider name="volume" [defaultValue]="20">
          <div class="flex justify-between text-sm">
            <label t0FieldLabel>Volume</label>
            <output uiSliderValue></output>
          </div>
          <div t0RulerSliderTrack><div t0RulerSliderIndicator></div></div>
        </div>
        <p t0FieldDescription>The form gets the number.</p>
      </div>
    </div>
  `,
})
export class RulerSliderLab {}
