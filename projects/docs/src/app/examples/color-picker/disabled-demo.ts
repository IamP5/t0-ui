import { Component } from '@angular/core';
import {
  ColorPicker,
  ColorPickerArea,
  ColorPickerAreaThumb,
  ColorPickerInput,
  ColorPickerSlider,
  ColorPickerSliderThumb,
} from '@/components/ui/color-picker/color-picker';

@Component({
  selector: 'docs-color-picker-disabled-demo',
  imports: [
    ColorPicker,
    ColorPickerArea,
    ColorPickerAreaThumb,
    ColorPickerInput,
    ColorPickerSlider,
    ColorPickerSliderThumb,
  ],
  template: `
    <div t0ColorPicker disabled defaultValue="#0ea5e9" aria-label="Brand color" class="max-w-64">
      <div t0ColorPickerArea class="h-32">
        <div t0ColorPickerAreaThumb></div>
      </div>
      <div t0ColorPickerSlider channel="hue">
        <div t0ColorPickerSliderThumb></div>
      </div>
      <input t0ColorPickerInput aria-label="Hex" />
    </div>
  `,
})
export class ColorPickerDisabledDemo {}
