import { Component } from '@angular/core';
import { ChartWaffle } from './components/chart-waffle';

@Component({
  selector: 't0-chart-waffle-01',
  imports: [ChartWaffle],
  host: { class: 'flex min-h-svh w-full items-center justify-center p-6 md:p-10' },
  template: `<t0-chart-waffle class="w-full max-w-xl" />`,
})
export class ChartWaffle01 {}
