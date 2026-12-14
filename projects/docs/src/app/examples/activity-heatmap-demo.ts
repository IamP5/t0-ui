import { Component } from '@angular/core';
import { ActivityHeatmap } from '@/components/ui/activity-heatmap/activity-heatmap';

@Component({
  selector: 'docs-activity-heatmap-demo',
  imports: [ActivityHeatmap],
  template: `
    <div class="flex w-full max-w-md flex-col gap-4">
      <p class="text-sm font-medium">{{ total }} contributions in the last half year</p>
      <div t0ActivityHeatmap label="Contributions in the last half year" [data]="contributions"></div>
    </div>
  `,
})
export class ActivityHeatmapDemo {
  /** Half a year of made-up counts. In your app they come from your server. */
  protected readonly contributions = Object.fromEntries(
    Array.from({ length: 182 }, (_, day) => {
      const date = new Date(Date.UTC(2026, 0, 1 + day));
      const weekend = date.getUTCDay() % 6 === 0;
      const count = Math.round((weekend ? 2 : 7) * (1 + Math.sin(day * day)) * (1 + Math.sin(day / 20)) * 0.5);
      return [date.toISOString().slice(0, 10), count];
    }),
  );
  protected readonly total = Object.values(this.contributions).reduce((sum, count) => sum + count, 0);
}
