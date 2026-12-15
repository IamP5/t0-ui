import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { bootstrapApplication } from '@angular/platform-browser';
import type { SliderValueChange, SliderValueCommit } from '@ui-sdk/angular/slider';
import { RulerSlider, RulerSliderIndicator, RulerSliderTrack } from '@/components/ui/ruler-slider/ruler-slider';

@Component({
  selector: 'app-root',
  imports: [FormsModule, RulerSlider, RulerSliderIndicator, RulerSliderTrack],
  template: `
    <div class="flex w-80 flex-col gap-8 p-10" style="box-sizing: content-box">
      <div id="ruler" t0RulerSlider [(value)]="value" [step]="step()" [disabled]="disabled()" (beforeValueChange)="log($event)" (valueCommit)="commit($event)" (touch)="touches = touches + 1">
        <div id="track" t0RulerSliderTrack [spacing]="spacing()"><div id="mark" t0RulerSliderIndicator aria-label="Place"></div></div>
      </div>
      <div id="model" t0RulerSlider [(ngModel)]="model">
        <div t0RulerSliderTrack><div t0RulerSliderIndicator aria-label="Model"></div></div>
      </div>
      <div id="fixed" t0RulerSlider [defaultValue]="50" readOnly>
        <div t0RulerSliderTrack><div t0RulerSliderIndicator aria-label="Fixed"></div></div>
      </div>
      <div [class.hidden]="hidden()">
        <div id="late" t0RulerSlider [defaultValue]="30">
          <div t0RulerSliderTrack><div t0RulerSliderIndicator aria-label="Late"></div></div>
        </div>
      </div>
      <div id="list">
        @for (name of order(); track name) {
          <div [id]="name" t0RulerSlider [defaultValue]="50">
            <div t0RulerSliderTrack><div t0RulerSliderIndicator [aria-label]="name"></div></div>
          </div>
        }
      </div>
      <button id="after">After</button>
    </div>
    <!-- A form: one column as wide as a phone, and a field around the ruler. -->
    <div id="form" class="grid w-80">
      <div id="field">
        <div t0RulerSlider [defaultValue]="50">
          <div t0RulerSliderTrack><div t0RulerSliderIndicator aria-label="In a form"></div></div>
        </div>
      </div>
    </div>
    <!-- A range below zero, in the language of the page, which is English. -->
    <div id="signed" t0RulerSlider [defaultValue]="0" [min]="-3" [max]="3" [step]="0.1">
      <div t0RulerSliderTrack><div t0RulerSliderIndicator aria-label="Below zero"></div></div>
    </div>
    <div class="h-400"></div>
  `,
})
export class App {
  readonly value = signal<number | number[]>(50);
  readonly model = signal<number | number[]>(75);
  readonly step = signal(1);
  readonly spacing = signal(10);
  readonly hidden = signal(true);
  readonly disabled = signal(false);
  readonly order = signal(['a', 'b', 'c']);
  readonly reasons: string[] = [];
  readonly commits: unknown[] = [];
  refuse = false;
  touches = 0;

  constructor() {
    Object.assign(globalThis, { app: this });
  }

  log(change: SliderValueChange) {
    this.reasons.push(change.reason);
    if (this.refuse) change.cancel();
  }

  commit({ value, reason, source }: SliderValueCommit) {
    this.commits.push([value, reason, source]);
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
