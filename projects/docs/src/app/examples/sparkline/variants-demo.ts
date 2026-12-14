import { Component } from '@angular/core';
import { Sparkline } from '@/components/ui/sparkline/sparkline';

@Component({
  selector: 'docs-sparkline-variants-demo',
  imports: [Sparkline],
  template: `
    <div class="flex flex-wrap items-center justify-center gap-8">
      <span t0Sparkline [data]="visits" label="Visits as a line"></span>
      <span t0Sparkline variant="area" [data]="visits" label="Visits as an area"></span>
      <span t0Sparkline variant="bars" [data]="visits" label="Visits as bars"></span>
    </div>
  `,
})
export class SparklineVariantsDemo {
  protected readonly visits = [12, 18, 9, 14, 22, 19, 27, 24, 31, 28];
}
