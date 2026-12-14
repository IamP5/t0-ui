import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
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
  ColorPickerSwatches,
  ColorPickerSwatchItem,
} from '@/components/ui/color-picker/color-picker';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover/popover';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 'app-root',
  imports: [
    ColorPicker,
    ColorPickerArea,
    ColorPickerAreaCanvas,
    ColorPickerAreaThumb,
    ColorPickerChannelInput,
    ColorPickerEyeDropper,
    ColorPickerInput,
    ColorPickerSlider,
    ColorPickerSliderThumb,
    ColorPickerSwatches,
    ColorPickerSwatchItem,
    Popover,
    PopoverContent,
    PopoverTrigger,
    PopupLazy,
  ],
  template: `
    <div class="flex items-start gap-12 p-10">
      <div t0ColorPicker [(value)]="color" aria-label="One" class="w-60">
        <div id="area" t0ColorPickerArea class="h-40"><div id="area-thumb" t0ColorPickerAreaThumb></div></div>
        <div id="hue" t0ColorPickerSlider channel="hue"><div id="hue-thumb" t0ColorPickerSliderThumb></div></div>
        <input id="text" t0ColorPickerInput aria-label="Color" />
        <input id="channel" t0ColorPickerChannelInput channel="hue" />
        <div t0ColorPickerSwatches aria-label="Presets">
          <button id="preset" t0ColorPickerSwatchItem value="#1a66cc"></button>
        </div>
        <button id="dropper" t0ColorPickerEyeDropper></button>
      </div>
      <div t0ColorPicker space="oklch" defaultValue="oklch(0.6 0.1 150)" aria-label="Two" class="w-60">
        <div id="wide" t0ColorPickerArea class="h-40">
          <canvas id="canvas" t0ColorPickerAreaCanvas></canvas>
          <div id="wide-thumb" t0ColorPickerAreaThumb></div>
        </div>
        <div id="upright" t0ColorPickerSlider channel="lightness" orientation="vertical">
          <div id="upright-thumb" t0ColorPickerSliderThumb></div>
        </div>
        <div id="oklch-hue" t0ColorPickerSlider channel="hue"><div t0ColorPickerSliderThumb></div></div>
        <ng-container t0Popover>
          <button id="open" t0PopoverTrigger>Open</button>
          <div t0PopoverContent aria-label="In a popover">
            <ng-container *t0PopupLazy>
              <div t0ColorPickerSlider channel="hue"><div id="popup-thumb" t0ColorPickerSliderThumb></div></div>
            </ng-container>
          </div>
        </ng-container>
      </div>
    </div>
  `,
})
export class App {
  readonly color = signal('#804040');

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
