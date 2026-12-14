import { Component } from '@angular/core';
import { VisitorsChart } from './components/visitors-chart';
import { days } from './data';

@Component({
  selector: 't0-chart-brush-01',
  imports: [VisitorsChart],
  host: { class: 'flex min-h-svh w-full items-center justify-center p-4 md:p-10' },
  template: `<t0-visitors-chart [days]="days" class="w-full max-w-4xl" />`,
})
export class ChartBrush01 {
  protected readonly days = days;
}
