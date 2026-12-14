import { Component, computed, signal } from '@angular/core';
import { ActivityHeatmap } from '@/components/ui/activity-heatmap/activity-heatmap';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card/card';
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@/components/ui/segmented-control/segmented-control';

@Component({
  selector: 'docs-activity-heatmap-year-demo',
  imports: [
    ActivityHeatmap,
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
    SegmentedControl,
    SegmentedControlIndicator,
    SegmentedControlItem,
  ],
  template: `
    <div t0Card class="w-full max-w-4xl">
      <div t0CardHeader>
        <h3 t0CardTitle>Activity</h3>
        <p t0CardDescription aria-live="polite">{{ total() }} commits in {{ year() }}</p>
        <div t0CardAction>
          <div t0SegmentedControl size="sm" [(value)]="year" aria-label="Year">
            <span t0SegmentedControlIndicator></span>
            <button t0SegmentedControlItem value="2025">2025</button>
            <button t0SegmentedControlItem value="2026">2026</button>
          </div>
        </div>
      </div>
      <div t0CardContent>
        <div
          t0ActivityHeatmap
          [label]="'Commits in ' + year()"
          [data]="commits()"
          [from]="year() + '-01-01'"
          [to]="year() + '-12-31'"
        ></div>
      </div>
    </div>
  `,
})
export class ActivityHeatmapYearDemo {
  protected readonly year = signal('2026');
  protected readonly commits = computed(() => {
    const year = Number(this.year());
    return Object.fromEntries(
      Array.from({ length: 365 }, (_, day) => [
        new Date(Date.UTC(year, 0, 1 + day)).toISOString().slice(0, 10),
        Math.max(0, Math.round(9 * Math.sin(day * day + year) * (1 + Math.cos(day / 30 + year)))),
      ]),
    );
  });
  protected readonly total = computed(() => Object.values(this.commits()).reduce((sum, count) => sum + count, 0));
}
