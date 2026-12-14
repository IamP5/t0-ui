import { Component } from '@angular/core';
import {
  ColorPicker,
  ColorPickerArea,
  ColorPickerAreaThumb,
  ColorPickerEyeDropper,
  ColorPickerInput,
  ColorPickerSlider,
  ColorPickerSliderThumb,
  ColorPickerSwatch,
  ColorPickerSwatches,
  ColorPickerSwatchItem,
} from '@/components/ui/color-picker/color-picker';
import { InputGroup, InputGroupAddon } from '@/components/ui/input-group/input-group';

@Component({
  selector: 'docs-color-picker-demo',
  imports: [
    ColorPicker,
    ColorPickerArea,
    ColorPickerAreaThumb,
    ColorPickerEyeDropper,
    ColorPickerInput,
    ColorPickerSlider,
    ColorPickerSliderThumb,
    ColorPickerSwatch,
    ColorPickerSwatches,
    ColorPickerSwatchItem,
    InputGroup,
    InputGroupAddon,
  ],
  template: `
    <div t0ColorPicker defaultValue="#0ea5e9" aria-label="Brand color" class="max-w-64">
      <div t0ColorPickerArea>
        <div t0ColorPickerAreaThumb></div>
      </div>
      <div t0ColorPickerSlider channel="hue">
        <div t0ColorPickerSliderThumb></div>
      </div>
      <div t0ColorPickerSlider channel="alpha">
        <div t0ColorPickerSliderThumb></div>
      </div>
      <div class="flex gap-2">
        <div t0InputGroup>
          <div t0InputGroupAddon><div t0ColorPickerSwatch size="sm"></div></div>
          <input t0ColorPickerInput aria-label="Color" />
        </div>
        <button t0ColorPickerEyeDropper></button>
      </div>
      <div t0ColorPickerSwatches aria-label="Presets">
        @for (preset of presets; track preset) {
          <button t0ColorPickerSwatchItem [value]="preset"></button>
        }
      </div>
    </div>
  `,
})
export class ColorPickerDemo {
  protected readonly presets = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#0ea5e9', '#6366f1', '#ec4899'];
}
