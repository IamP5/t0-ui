import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { LucideStar } from '@lucide/angular';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { Rating } from '@/components/ui/rating/rating';

@Component({
  selector: 'app-root',
  imports: [Field, FieldLabel, LucideStar, Rating],
  template: `
    <div class="flex flex-col items-start gap-8 p-10">
      <button id="before">Before</button>
      <div id="rating" t0Rating [(value)]="score" aria-label="Score"></div>
      <div id="half" t0Rating [step]="0.5" [defaultValue]="2.5" aria-label="Half"></div>
      <div id="small" t0Rating size="sm" aria-label="Small"></div>
      <div id="large" t0Rating aria-label="Large"><ng-template><svg lucideStar class="size-8" /></ng-template></div>
      <div t0Field class="w-80">
        <label t0FieldLabel>In a field</label>
        <div id="field" t0Rating [defaultValue]="2"></div>
      </div>
    </div>
  `,
})
export class App {
  readonly score = signal<number | null>(1);

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
