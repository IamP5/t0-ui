import { Component } from '@angular/core';
import { SliderValue } from '@ui-sdk/angular/slider';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card/card';
import { RulerSlider, RulerSliderIndicator, RulerSliderTrack } from '@/components/ui/ruler-slider/ruler-slider';

@Component({
  selector: 'docs-ruler-slider-colors-demo',
  imports: [Card, CardContent, CardDescription, CardHeader, CardTitle, RulerSlider, RulerSliderIndicator, RulerSliderTrack, SliderValue],
  template: `
    <div t0Card class="w-full max-w-sm">
      <div t0CardHeader>
        <div t0CardTitle>Exposure</div>
        <div t0CardDescription>Brighten or darken the photo before you export it.</div>
      </div>
      <div t0CardContent>
        <div t0RulerSlider [defaultValue]="0.3" [min]="-3" [max]="3" [step]="0.1" [format]="{ signDisplay: 'exceptZero' }">
          <output uiSliderValue class="text-center text-sm font-medium tabular-nums"></output>
          <div t0RulerSliderTrack [spacing]="14" [majorEvery]="5">
            <div t0RulerSliderIndicator aria-label="Exposure" class="bg-destructive"></div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class RulerSliderColorsDemo {}
