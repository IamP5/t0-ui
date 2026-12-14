import { Component } from '@angular/core';
import { formatDate } from '@ui-sdk/core/date';
import { ActivityHeatmap, type ActivityDay } from '@/components/ui/activity-heatmap/activity-heatmap';

@Component({
  selector: 'docs-activity-heatmap-labels-demo',
  imports: [ActivityHeatmap],
  template: `
    <div
      t0ActivityHeatmap
      label="Runs this spring"
      from="2026-03-01"
      to="2026-05-31"
      [data]="runs"
      [thresholds]="[1, 5, 10, 20]"
      [weekStartsOn]="1"
      [legend]="['Rest', 'Long run']"
      [getDayLabel]="describe"
      class="[--cell-size:--spacing(5)]"
    ></div>
  `,
})
export class ActivityHeatmapLabelsDemo {
  /** Kilometers by day. A day that is not here has 0. */
  protected readonly runs = {
    '2026-03-03': 5, '2026-03-07': 12, '2026-03-11': 6, '2026-03-15': 14, '2026-03-18': 4,
    '2026-03-22': 16, '2026-03-26': 8, '2026-03-29': 18, '2026-04-01': 5, '2026-04-05': 20,
    '2026-04-08': 10, '2026-04-12': 22, '2026-04-15': 7, '2026-04-19': 24, '2026-04-23': 10,
    '2026-04-26': 28, '2026-04-29': 4, '2026-05-03': 21, '2026-05-06': 9, '2026-05-10': 32,
    '2026-05-13': 6, '2026-05-17': 18, '2026-05-20': 3, '2026-05-24': 42, '2026-05-30': 4,
  };

  protected readonly describe = ({ date, count }: ActivityDay) => {
    const day = formatDate(date, 'en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    return count ? day + ': ' + count + ' km' : day + ': rest';
  };
}
