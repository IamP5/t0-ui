import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { ChartBrush01 } from '@/blocks/chart-brush-01/index';

@Component({
  selector: 'app-root',
  imports: [ChartBrush01],
  template: `<t0-chart-brush-01 />`,
})
export class App {
  constructor() {
    Object.assign(globalThis, { app: this });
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
