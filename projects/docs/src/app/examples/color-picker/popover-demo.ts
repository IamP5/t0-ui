import { Component } from '@angular/core';
import {
  ColorPicker,
  ColorPickerArea,
  ColorPickerAreaThumb,
  ColorPickerInput,
  ColorPickerSlider,
  ColorPickerSliderThumb,
  ColorPickerSwatch,
} from '@/components/ui/color-picker/color-picker';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover/popover';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 'docs-color-picker-popover-demo',
  imports: [
    ColorPicker,
    ColorPickerArea,
    ColorPickerAreaThumb,
    ColorPickerInput,
    ColorPickerSlider,
    ColorPickerSliderThumb,
    ColorPickerSwatch,
    Field,
    FieldLabel,
    Popover,
    PopoverContent,
    PopoverTrigger,
    PopupLazy,
  ],
  template: `
    <div t0Field class="w-full max-w-64">
      <label t0FieldLabel>Background</label>
      <div t0ColorPicker #picker="t0ColorPicker" defaultValue="#22c55e">
        <ng-container t0Popover>
          <button t0PopoverTrigger variant="outline" class="w-full justify-start font-normal">
            <span t0ColorPickerSwatch size="sm"></span>
            {{ picker.state().value }}
          </button>
          <div t0PopoverContent align="start" class="w-64" aria-label="Background">
            <ng-container *t0PopupLazy>
              <div t0ColorPickerArea>
                <div t0ColorPickerAreaThumb></div>
              </div>
              <div t0ColorPickerSlider channel="hue">
                <div t0ColorPickerSliderThumb></div>
              </div>
              <input t0ColorPickerInput aria-label="Hex" />
            </ng-container>
          </div>
        </ng-container>
      </div>
    </div>
  `,
})
export class ColorPickerPopoverDemo {}
