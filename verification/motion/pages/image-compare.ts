import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import type { SliderValueChange } from '@ui-sdk/angular/slider';
import { ImageCompare, ImageCompareAfter, ImageCompareBefore, ImageCompareHandle } from '@/components/ui/image-compare/image-compare';

const picture = (color: string, width = 400, height = 200) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="${width}" height="${height}" fill="${color}"/></svg>`)}`;

@Component({
  selector: 'app-root',
  imports: [FormsModule, ImageCompare, ImageCompareAfter, ImageCompareBefore, ImageCompareHandle],
  template: `
    <div class="flex flex-col items-start gap-8 p-10">
      <div id="frame" t0ImageCompare class="w-100" [(value)]="place" (beforeValueChange)="log($event)" (valueCommit)="commits.push($event.value)">
        <img id="before" t0ImageCompareBefore [src]="red" alt="Before" />
        <img id="after" t0ImageCompareAfter [src]="blue" alt="After" width="400" height="200" />
        <div id="handle" t0ImageCompareHandle aria-label="Place"></div>
      </div>
      <div id="tall" t0ImageCompare class="w-100" orientation="vertical" [defaultValue]="25" (valueCommit)="heights.push($event.value)">
        <img id="tall-before" t0ImageCompareBefore [src]="red" alt="Before" />
        <img id="tall-after" t0ImageCompareAfter [src]="blue" alt="After" width="400" height="200" />
        <div id="tall-handle" t0ImageCompareHandle aria-label="Height"></div>
      </div>
    </div>
    <div class="flex flex-col p-10">
      <div id="framed" t0ImageCompare class="aspect-video w-80">
        <img t0ImageCompareBefore [src]="portrait" alt="Before" />
        <img t0ImageCompareAfter [src]="portrait" alt="After" />
        <div t0ImageCompareHandle aria-label="Framed"></div>
      </div>
    </div>
    <div class="flex flex-col p-10">
      <div id="model" t0ImageCompare class="w-100" [(ngModel)]="model">
        <img t0ImageCompareBefore [src]="red" alt="Before" />
        <img t0ImageCompareAfter [src]="blue" alt="After" width="400" height="200" />
        <div t0ImageCompareHandle aria-label="Model"></div>
      </div>
    </div>
    <div class="h-400"></div>
  `,
})
export class App {
  readonly red = picture('red');
  readonly blue = picture('blue');
  readonly portrait = picture('green', 400, 800);
  readonly place = signal<number | number[]>(50);
  readonly model = signal<number | number[]>(75);
  readonly reasons: string[] = [];
  readonly commits: (number | number[])[] = [];
  readonly heights: (number | number[])[] = [];

  constructor() {
    Object.assign(globalThis, { app: this });
  }

  log(change: SliderValueChange) {
    this.reasons.push(change.reason);
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
