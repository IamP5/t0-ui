import { Component, signal } from '@angular/core';
import { ActivityHeatmap } from '@/components/ui/activity-heatmap/activity-heatmap';
import { Button } from '@/components/ui/button/button';

const days = (from: number, length: number) =>
  Object.fromEntries(
    Array.from({ length }, (_, day) => [new Date(Date.UTC(2026, 0, from + day)).toISOString().slice(0, 10), (day * 7) % 12]),
  );

@Component({
  selector: 'docs-activity-heatmap-lab',
  imports: [ActivityHeatmap, Button],
  template: `
    <div class="flex flex-col gap-8">
      <div><button t0Button variant="secondary" (action)="from.set(from() + 45)">Later days</button></div>
      <div class="max-w-sm"><div t0ActivityHeatmap label="Days that scroll" [data]="days(from(), 365)"></div></div>
      <div t0ActivityHeatmap label="Tage auf Deutsch" locale="de-DE" [legend]="['Weniger', 'Mehr']" [data]="days(from(), 80)"></div>
      <div dir="rtl"><div t0ActivityHeatmap label="Days from right to left" locale="ar-EG" [data]="days(from(), 80)"></div></div>
      <div t0ActivityHeatmap label="Big days" [legend]="false" [data]="days(from(), 60)" class="[--cell-size:--spacing(6)]"></div>
      <div t0ActivityHeatmap label="One single day" [legend]="false" [data]="{ '2026-05-04': 1 }"></div>
      <div t0ActivityHeatmap label="No days at all" [data]="{}"></div>
    </div>
  `,
})
export class ActivityHeatmapLab {
  protected readonly from = signal(1);
  protected readonly days = days;
}
