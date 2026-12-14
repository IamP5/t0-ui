import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import type { Day } from '@/blocks/chart-brush-01/components/days';
import { VisitorsChart } from '@/blocks/chart-brush-01/components/visitors-chart';
import { ChartBrush01 } from '@/blocks/chart-brush-01/index';

/** Rows of `count` days from the first of 2023, all with about as many visitors. */
const rows = (count: number): Day[] =>
  Array.from({ length: count }, (_, index) => ({ date: new Date(Date.UTC(2023, 0, 1 + index)).toISOString().slice(0, 10), visitors: 2_000 + (index % 7) * 100 }));

// The block as it is, or, for a test that sets `count`, two charts of its component with as many made-up days, with room to scroll.
@Component({
  selector: 'app-root',
  imports: [ChartBrush01, VisitorsChart],
  template: `
    @if (count) {
      <t0-visitors-chart [days]="days()" />
      <t0-visitors-chart [days]="days()" />
      <div style="height: 100vh"></div>
    } @else {
      <t0-chart-brush-01 />
    }
  `,
})
export class App {
  protected readonly count = (globalThis as { count?: number }).count;
  protected readonly days = signal(rows(this.count ?? 0));

  constructor() {
    Object.assign(globalThis, { app: this });
  }

  give(count: number): void {
    this.days.set(rows(count));
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] }).then(() => {
  const brush = document.querySelector('t0-chart-brush')!;
  brush.id = 'strip';
  const [move, ends] = brush.querySelectorAll('[data-slot=slider]');
  move!.querySelector('[data-slot=slider-thumb]')!.id = 'window';
  ends!.querySelectorAll('[data-slot=slider-thumb]').forEach((thumb, index) => (thumb.id = ['first', 'last'][index]!));
  ends!.querySelector('[data-slot=slider-indicator]')!.id = 'frame';
  document.querySelector('t0-range-chart')!.id = 'chart';
});
