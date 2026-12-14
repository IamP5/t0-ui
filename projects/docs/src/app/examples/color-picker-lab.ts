import { Component, signal } from '@angular/core';
import { createColorPickerController } from '@ui-sdk/angular/color-picker';
import { Button } from '@/components/ui/button/button';
import {
  ColorPicker,
  ColorPickerArea,
  ColorPickerAreaCanvas,
  ColorPickerAreaThumb,
  ColorPickerChannelInput,
  ColorPickerEyeDropper,
  ColorPickerInput,
  ColorPickerSlider,
  ColorPickerSliderThumb,
  ColorPickerSwatch,
  ColorPickerSwatches,
  ColorPickerSwatchItem,
} from '@/components/ui/color-picker/color-picker';
import { InputGroup, InputGroupAddon, InputGroupText } from '@/components/ui/input-group/input-group';

@Component({
  selector: 'docs-color-picker-lab',
  imports: [
    Button,
    ColorPicker,
    ColorPickerArea,
    ColorPickerAreaCanvas,
    ColorPickerAreaThumb,
    ColorPickerChannelInput,
    ColorPickerEyeDropper,
    ColorPickerInput,
    ColorPickerSlider,
    ColorPickerSliderThumb,
    ColorPickerSwatch,
    ColorPickerSwatches,
    ColorPickerSwatchItem,
    InputGroup,
    InputGroupAddon,
    InputGroupText,
  ],
  template: `
    <div class="flex flex-wrap items-start gap-10">
      <!-- The corners of an area, where the thumb is on white, on black and on a full color. -->
      @for (corner of corners; track corner.name) {
        <div t0ColorPicker [defaultValue]="corner.value" [attr.aria-label]="corner.name" class="w-40">
          <div t0ColorPickerArea class="h-24"><div t0ColorPickerAreaThumb></div></div>
          <div t0ColorPickerSlider channel="hue"><div t0ColorPickerSliderThumb></div></div>
          <div t0ColorPickerSlider channel="alpha"><div t0ColorPickerSliderThumb></div></div>
        </div>
      }

      <!-- Other channels on the two axes, painted on a canvas, and a slider that stands. -->
      <div t0ColorPicker space="hsl" defaultValue="hsl(220 60% 50%)" aria-label="Standing slider" class="w-56 flex-row">
        <div t0ColorPickerArea x="hue" y="lightness">
          <canvas t0ColorPickerAreaCanvas></canvas>
          <div t0ColorPickerAreaThumb></div>
        </div>
        <div t0ColorPickerSlider channel="saturation" orientation="vertical"><div t0ColorPickerSliderThumb></div></div>
      </div>

      <div t0ColorPicker disabled defaultValue="#0ea5e980" aria-label="Locked" class="w-56">
        <div t0ColorPickerArea class="h-24"><div t0ColorPickerAreaThumb></div></div>
        <div t0ColorPickerSlider channel="hue"><div t0ColorPickerSliderThumb></div></div>
        <div class="flex gap-2">
          <div t0ColorPickerSwatch></div>
          <input t0ColorPickerInput aria-label="Locked hex" />
        </div>
        <div t0ColorPickerSwatches aria-label="Locked presets">
          @for (preset of presets; track preset) {
            <button t0ColorPickerSwatchItem [value]="preset"></button>
          }
        </div>
      </div>

      <div t0ColorPicker readOnly defaultValue="#0ea5e9" aria-label="Read only" class="w-56">
        <div t0ColorPickerSlider channel="hue"><div t0ColorPickerSliderThumb></div></div>
        <div class="flex gap-2">
          <div t0ColorPickerSwatch></div>
          <input t0ColorPickerInput aria-label="Read only hex" />
        </div>
        <div t0ColorPickerSwatches aria-label="Read only presets">
          @for (preset of presets; track preset) {
            <button t0ColorPickerSwatchItem [value]="preset"></button>
          }
        </div>
      </div>

      <div dir="rtl">
        <div t0ColorPicker defaultValue="#22c55ecc" aria-label="Right to left" class="w-56">
          <div t0ColorPickerArea class="h-24"><div t0ColorPickerAreaThumb></div></div>
          <div t0ColorPickerSlider channel="hue"><div t0ColorPickerSliderThumb></div></div>
          <div t0ColorPickerSlider channel="alpha"><div t0ColorPickerSliderThumb></div></div>
          <div class="flex gap-2">
            <div t0InputGroup>
              <div t0InputGroupAddon><div t0ColorPickerSwatch size="sm"></div></div>
              <input t0ColorPickerInput aria-label="Right to left hex" />
            </div>
            <button t0ColorPickerEyeDropper></button>
          </div>
        </div>
      </div>

      <div t0ColorPicker [(value)]="color" space="hsl" [controller]="picker" aria-label="Controlled" class="w-56">
        <div class="grid grid-cols-3 gap-2">
          @for (channel of channels; track channel.name) {
            <div t0InputGroup>
              <div t0InputGroupAddon><span t0InputGroupText>{{ channel.short }}</span></div>
              <input t0ColorPickerChannelInput [channel]="channel.name" />
            </div>
          }
        </div>
        <button t0Button size="sm" variant="outline" (action)="picker.setValue('rebeccapurple')">Use purple</button>
        <span class="text-sm text-muted-foreground">Color: {{ color() }}</span>
      </div>
    </div>
  `,
})
export class ColorPickerLab {
  protected readonly corners = [
    { name: 'White', value: '#ffffff' },
    { name: 'Black', value: '#000000' },
    { name: 'Red', value: '#ff0000' },
    { name: 'Faint', value: '#3b82f640' },
  ];
  protected readonly presets = ['#ffffff', '#0ea5e9', '#000000', '#22c55e66'];
  protected readonly channels = [
    { name: 'hue', short: 'H' },
    { name: 'saturation', short: 'S' },
    { name: 'lightness', short: 'L' },
  ] as const;
  protected readonly color = signal('hsl(340 82% 52%)');
  protected readonly picker = createColorPickerController();
}
