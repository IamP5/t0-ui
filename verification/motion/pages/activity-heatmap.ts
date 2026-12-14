import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { ActivityHeatmap } from '@/components/ui/activity-heatmap/activity-heatmap';

@Component({
  selector: 'app-root',
  imports: [ActivityHeatmap],
  template: `
    <div class="p-10">
      <button id="before">Before</button>
      <div id="top" t0ActivityHeatmap label="Top" [data]="data" from="2026-05-03" to="2026-06-27"></div>
      <div [hidden]="closed()"><div class="w-60"><div id="closed" t0ActivityHeatmap label="Closed" [data]="data" from="2026-01-01" to="2026-12-31"></div></div></div>
      <div class="w-60"><div id="grows" t0ActivityHeatmap label="Grows" [data]="data" [from]="first()" [to]="last()"></div></div>
      <div class="w-60"><div id="narrow" t0ActivityHeatmap label="Narrow" [data]="data" from="2026-01-01" to="2026-12-31"></div></div>
      <div class="w-60" dir="rtl"><div id="rtl" t0ActivityHeatmap label="Right to left" [data]="data" [from]="from()" to="2026-12-31"></div></div>
    </div>
    <div class="h-[200vh]"></div>
    <div id="below" t0ActivityHeatmap label="Below" [data]="data" from="2026-05-03" to="2026-06-27"></div>
    <div class="h-[50vh]"></div>
  `,
})
export class App {
  readonly closed = signal(true);
  readonly first = signal('2026-01-01');
  readonly last = signal('2026-09-30');
  readonly from = signal('2026-01-01');
  readonly data = { '2026-05-04': 1, '2026-05-12': 2, '2026-05-20': 3, '2026-06-24': 4 };

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
