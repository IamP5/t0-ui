import { Component } from '@angular/core';
import {
  ColorPicker,
  ColorPickerArea,
  ColorPickerAreaCanvas,
  ColorPickerAreaThumb,
  ColorPickerInput,
  ColorPickerSlider,
  ColorPickerSliderThumb,
} from '@/components/ui/color-picker/color-picker';

@Component({
  selector: 'docs-color-picker-oklch-demo',
  imports: [
    ColorPicker,
    ColorPickerArea,
    ColorPickerAreaCanvas,
    ColorPickerAreaThumb,
    ColorPickerInput,
    ColorPickerSlider,
    ColorPickerSliderThumb,
  ],
  template: `
    <div t0ColorPicker space="oklch" defaultValue="oklch(0.62 0.19 259)" aria-label="Accent" class="max-w-64">
      <div t0ColorPickerArea>
        <canvas t0ColorPickerAreaCanvas></canvas>
        <div t0ColorPickerAreaThumb></div>
      </div>
      <div t0ColorPickerSlider channel="hue">
        <div t0ColorPickerSliderThumb></div>
      </div>
      <input t0ColorPickerInput aria-label="OKLCH" />
    </div>
  `,
})
export class ColorPickerOklchDemo {}
