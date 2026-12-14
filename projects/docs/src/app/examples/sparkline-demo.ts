import { Component } from '@angular/core';
import { Sparkline } from '@/components/ui/sparkline/sparkline';

@Component({
  selector: 'docs-sparkline-demo',
  imports: [Sparkline],
  template: `
    <div class="flex items-center gap-4">
      <div>
        <p class="text-sm text-muted-foreground">Revenue</p>
        <p class="text-2xl font-semibold tabular-nums">$12,480</p>
      </div>
      <span t0Sparkline [data]="revenue" label="Revenue in the last 12 weeks, going up" class="h-10 w-32"></span>
    </div>
  `,
})
export class SparklineDemo {
  protected readonly revenue = [82, 88, 79, 91, 97, 90, 104, 112, 103, 118, 121, 134];
}
