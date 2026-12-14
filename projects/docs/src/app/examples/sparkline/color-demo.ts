import { Component } from '@angular/core';
import { Sparkline } from '@/components/ui/sparkline/sparkline';

@Component({
  selector: 'docs-sparkline-color-demo',
  imports: [Sparkline],
  template: `
    <div class="flex flex-wrap items-center justify-center gap-8 text-sm font-medium tabular-nums">
      <div class="flex items-center gap-3">
        +18%
        <span t0Sparkline variant="area" [data]="orders" class="text-emerald-600 dark:text-emerald-400"></span>
      </div>
      <div class="flex items-center gap-3">
        -24%
        <span t0Sparkline variant="area" [data]="returns" class="text-destructive"></span>
      </div>
      <div class="flex items-center gap-3">
        0%
        <span t0Sparkline variant="area" [data]="visits" class="text-muted-foreground"></span>
      </div>
    </div>
  `,
})
export class SparklineColorDemo {
  protected readonly orders = [61, 58, 64, 60, 66, 63, 69, 67, 70, 72];
  protected readonly returns = [50, 52, 47, 49, 44, 45, 40, 42, 37, 38];
  protected readonly visits = [30, 33, 28, 31, 34, 29, 32, 28, 31, 30];
}
