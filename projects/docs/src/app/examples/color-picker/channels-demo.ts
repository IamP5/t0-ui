import { Component } from '@angular/core';
import {
  ColorPicker,
  ColorPickerChannelInput,
  ColorPickerSlider,
  ColorPickerSliderThumb,
  ColorPickerSwatch,
} from '@/components/ui/color-picker/color-picker';

@Component({
  selector: 'docs-color-picker-channels-demo',
  imports: [ColorPicker, ColorPickerChannelInput, ColorPickerSlider, ColorPickerSliderThumb, ColorPickerSwatch],
  template: `
    <div t0ColorPicker space="srgb" defaultValue="rgb(99 102 241)" aria-label="Accent" class="max-w-72 gap-4">
      <div t0ColorPickerSwatch class="h-16 w-full"></div>
      @for (channel of channels; track channel) {
        <div class="flex items-center gap-4">
          <div t0ColorPickerSlider [channel]="channel" class="flex-1">
            <div t0ColorPickerSliderThumb></div>
          </div>
          <input t0ColorPickerChannelInput [channel]="channel" class="w-16 text-center" />
        </div>
      }
    </div>
  `,
})
export class ColorPickerChannelsDemo {
  protected readonly channels = ['red', 'green', 'blue'] as const;
}
