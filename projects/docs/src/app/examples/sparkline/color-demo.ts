import { Component } from '@angular/core';
import { Sparkline } from '@/components/ui/sparkline/sparkline';

@Component({
  selector: 'docs-sparkline-color-demo',
  imports: [Sparkline],
  template: `
    <div class="flex flex-wrap items-center justify-center gap-8">
      <span t0Sparkline [data]="latency" class="text-muted-foreground"></span>
      <span t0Sparkline variant="area" [data]="latency" class="text-chart-2"></span>
      <span t0Sparkline variant="bars" [data]="latency" class="text-destructive"></span>
    </div>
  `,
})
export class SparklineColorDemo {
  protected readonly latency = [41, 38, 44, 40, 52, 47, 58, 61, 55, 67];
}
