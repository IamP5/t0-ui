import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { SegmentedControl, SegmentedControlIndicator, SegmentedControlItem } from '@/components/ui/segmented-control/segmented-control';

@Component({
  selector: 'app-root',
  imports: [SegmentedControl, SegmentedControlIndicator, SegmentedControlItem],
  template: `
    <div class="flex flex-col items-start gap-8 p-10">
      <button id="before">Before</button>
      <div t0SegmentedControl [(value)]="range" aria-label="Range">
        <span id="pill" t0SegmentedControlIndicator></span>
        <button t0SegmentedControlItem id="day" value="day" [style.padding-inline.px]="pad()">Day</button>
        <button t0SegmentedControlItem id="week" value="week" [style.padding-inline.px]="pad()">A whole week</button>
        <button t0SegmentedControlItem id="month" value="month" [style.padding-inline.px]="pad()">Month</button>
      </div>
      <div t0SegmentedControl defaultValue="a" [disabled]="off()" aria-label="Locked">
        <span id="locked" t0SegmentedControlIndicator></span>
        <button t0SegmentedControlItem id="locked-a" value="a" [disabled]="itemOff()">A</button>
        <button t0SegmentedControlItem value="b" disabled>B</button>
      </div>
      <div t0SegmentedControl orientation="vertical" defaultValue="top" aria-label="Position">
        <span id="tall" t0SegmentedControlIndicator></span>
        <button t0SegmentedControlItem id="top" value="top">Top</button>
        <button t0SegmentedControlItem id="bottom" value="bottom">Bottom of the page</button>
      </div>
    </div>
  `,
})
export class App {
  readonly range = signal<string | null>('day');
  readonly pad = signal(12.3);
  readonly off = signal(false);
  readonly itemOff = signal(false);

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
