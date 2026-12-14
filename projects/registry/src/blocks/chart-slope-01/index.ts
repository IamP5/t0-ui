import { Component } from '@angular/core';
import { ChartSlope } from './components/chart-slope';

@Component({
  selector: 't0-chart-slope-01',
  imports: [ChartSlope],
  host: { class: 'flex min-h-svh w-full items-center justify-center p-6 md:p-10' },
  template: `<t0-chart-slope class="w-full max-w-xl" />`,
})
export class ChartSlope01 {}
