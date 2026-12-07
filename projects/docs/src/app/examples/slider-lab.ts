import { Component, signal } from '@angular/core';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import { Slider } from '@/components/ui/slider/slider';

@Component({
  selector: 'docs-slider-lab',
  imports: [Field, FieldDescription, FieldLabel, Slider],
  template: `
    <div class="flex max-w-sm flex-col gap-8">
      <div t0Slider aria-label="Brightness" [defaultValue]="40"></div>
      <div
        t0Slider
        aria-label="Price range"
        [thumbLabels]="['Minimum price', 'Maximum price']"
        [defaultValue]="[25, 50]"
        [step]="5"
      ></div>
      <div
        t0Slider
        aria-label="Alert thresholds"
        [thumbLabels]="['Low alert', 'Medium alert', 'High alert']"
        [defaultValue]="[10, 20, 70]"
        [step]="10"
      ></div>
      <div
        t0Slider
        aria-label="Opening hours"
        [thumbLabels]="['Opens', 'Closes']"
        [defaultValue]="[540, 1020]"
        [max]="1440"
        [step]="15"
        [minStepsBetweenThumbs]="16"
        [format]="time"
      ></div>
      <div t0Slider aria-label="Opacity" [defaultValue]="0.5" [max]="1" [step]="0.05" [format]="{ style: 'percent' }"></div>
      <div t0Slider aria-label="Zoom" [defaultValue]="100" [min]="25" [max]="400" [largeStep]="25"></div>
      <div t0Slider aria-label="Edge aligned contrast" [defaultValue]="0" thumbAlignment="edge"></div>
      <div t0Slider aria-label="Managed quota" [defaultValue]="50" disabled></div>
      <div t0Slider aria-label="Locked storage" [defaultValue]="50" readOnly></div>
      <div t0Slider aria-label="Temperature" [(value)]="temperature" [max]="30"></div>
      <div class="flex h-44 gap-8">
        <div t0Slider aria-label="Bass" orientation="vertical" [defaultValue]="50"></div>
        <div t0Slider aria-label="Treble" orientation="vertical" [defaultValue]="25"></div>
        <div
          t0Slider
          aria-label="Midrange band"
          [thumbLabels]="['Band start', 'Band end']"
          orientation="vertical"
          [defaultValue]="[30, 60]"
        ></div>
        <div t0Slider aria-label="Muted channel" orientation="vertical" [defaultValue]="40" disabled></div>
      </div>
      <div t0Field>
        <label t0FieldLabel>Notification loudness</label>
        <div t0Slider name="loudness" [defaultValue]="30" required></div>
        <p t0FieldDescription>How loud notifications play.</p>
      </div>
    </div>
  `,
})
export class SliderLab {
  protected readonly temperature = signal<number | number[]>(21);
  protected readonly time = (minutes: number) => `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
}
