import { Component } from '@angular/core';
import { ActivityHeatmap } from '@/components/ui/activity-heatmap/activity-heatmap';

const QUARTER = Array.from({ length: 91 }, (_, day) => new Date(Date.UTC(2026, 3, 1 + day)).toISOString().slice(0, 10));
const series = (seed: number) => Object.fromEntries(QUARTER.map((date, day) => [date, Math.round(5 + 5 * Math.sin(day * day + seed))]));

@Component({
  selector: 'docs-activity-heatmap-colors-demo',
  imports: [ActivityHeatmap],
  template: `
    <div class="flex flex-wrap justify-center gap-8">
      <div t0ActivityHeatmap label="Reviews in spring" [data]="reviews" [legend]="false" class="[--heatmap-color:var(--color-emerald-600)] dark:[--heatmap-color:var(--color-emerald-400)]"></div>
      <div t0ActivityHeatmap label="Incidents in spring" [data]="incidents" [legend]="false" class="[--heatmap-color:var(--destructive)]"></div>
    </div>
  `,
})
export class ActivityHeatmapColorsDemo {
  protected readonly reviews = series(1);
  protected readonly incidents = series(7);
}
