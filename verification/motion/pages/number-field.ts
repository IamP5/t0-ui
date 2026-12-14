import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Field, FieldLabel } from '@/components/ui/field/field';
import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
  NumberInputScrubArea,
  NumberInputScrubAreaCursor,
} from '@/components/ui/number-field/number-field';

@Component({
  selector: 'app-root',
  imports: [
    Field,
    FieldLabel,
    NumberInput,
    NumberInputControl,
    NumberInputDecrement,
    NumberInputGroup,
    NumberInputIncrement,
    NumberInputScrubArea,
    NumberInputScrubAreaCursor,
  ],
  template: `
    <div class="flex flex-col items-start gap-6 p-10">
      <div t0Field class="w-60">
        <div t0NumberInput [(value)]="value" [min]="0" [max]="max" (valueCommit)="commits.push($event.value)">
          <span id="scrub" t0NumberInputScrubArea [pixelsPerStep]="4">
            <label id="label" t0FieldLabel>Guests</label>
            <span id="cursor" t0NumberInputScrubAreaCursor></span>
          </span>
          <div id="group" t0NumberInputGroup>
            <button id="less" t0NumberInputDecrement></button>
            <input id="control" t0NumberInputControl />
            <button id="more" t0NumberInputIncrement></button>
          </div>
        </div>
      </div>
      <div t0NumberInput [(value)]="plain" class="w-60">
        <span id="plain" t0NumberInputScrubArea>Drag</span>
        <div t0NumberInputGroup><input t0NumberInputControl aria-label="Plain" /></div>
      </div>
    </div>
  `,
})
export class App {
  readonly max = 100;
  readonly value = signal<number | null>(10);
  readonly plain = signal<number | null>(0);
  readonly commits: (number | null)[] = [];

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
