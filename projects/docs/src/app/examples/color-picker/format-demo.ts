import { Component, signal } from '@angular/core';
import { formatColor, parseColor } from '@ui-sdk/angular/color';
import {
  ColorPicker,
  ColorPickerArea,
  ColorPickerAreaThumb,
  ColorPickerInput,
  ColorPickerSlider,
  ColorPickerSliderThumb,
} from '@/components/ui/color-picker/color-picker';
import { SegmentedControl, SegmentedControlIndicator, SegmentedControlItem } from '@/components/ui/segmented-control/segmented-control';

type Format = 'hex' | 'srgb' | 'hsl' | 'oklch';

@Component({
  selector: 'docs-color-picker-format-demo',
  imports: [
    ColorPicker,
    ColorPickerArea,
    ColorPickerAreaThumb,
    ColorPickerInput,
    ColorPickerSlider,
    ColorPickerSliderThumb,
    SegmentedControl,
    SegmentedControlIndicator,
    SegmentedControlItem,
  ],
  template: `
    <div t0ColorPicker [format]="format()" [(value)]="color" aria-label="Theme color" class="max-w-72">
      <div t0ColorPickerArea class="h-32">
        <div t0ColorPickerAreaThumb></div>
      </div>
      <div t0ColorPickerSlider channel="hue">
        <div t0ColorPickerSliderThumb></div>
      </div>
      <div t0SegmentedControl [value]="format()" (valueChange)="writeAs($event)" size="sm" aria-label="Written as" class="w-full">
        <span t0SegmentedControlIndicator></span>
        @for (option of formats; track option.value) {
          <button t0SegmentedControlItem [value]="option.value">{{ option.name }}</button>
        }
      </div>
      <input t0ColorPickerInput aria-label="Color" />
    </div>
  `,
})
export class ColorPickerFormatDemo {
  protected readonly color = signal('#f97316');
  protected readonly format = signal<Format>('hex');
  protected readonly formats = [
    { name: 'HEX', value: 'hex' },
    { name: 'RGB', value: 'srgb' },
    { name: 'HSL', value: 'hsl' },
    { name: 'OKLCH', value: 'oklch' },
  ] as const;

  // The picker writes its next color in the new format. This writes the one it has.
  protected writeAs(format: Format) {
    this.format.set(format);
    this.color.update((color) => formatColor(parseColor(color)!, format));
  }
}
