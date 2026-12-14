import { Component, computed, signal } from '@angular/core';
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card/card';
import { SegmentedControl, SegmentedControlIndicator, SegmentedControlItem } from '@/components/ui/segmented-control/segmented-control';
import { Treemap, TreemapItem, TreemapLabel, TreemapValue } from '@/components/ui/treemap/treemap';

const SPENDING: Readonly<Record<string, Readonly<Record<string, number>>>> = {
  spring: { Rent: 1200, Food: 640, Travel: 220, Health: 180, Books: 90 },
  summer: { Rent: 1200, Food: 520, Travel: 1480, Health: 60, Books: 160 },
};

@Component({
  selector: 'docs-treemap-period-demo',
  imports: [Card, CardAction, CardContent, CardHeader, CardTitle, SegmentedControl, SegmentedControlIndicator, SegmentedControlItem, Treemap, TreemapItem, TreemapLabel, TreemapValue],
  template: `
    <div t0Card class="w-full max-w-md">
      <div t0CardHeader>
        <h3 t0CardTitle>Spending</h3>
        <div t0CardAction>
          <div t0SegmentedControl size="sm" [(value)]="period" aria-label="Period">
            <span t0SegmentedControlIndicator></span>
            <button t0SegmentedControlItem value="spring">Spring</button>
            <button t0SegmentedControlItem value="summer">Summer</button>
          </div>
        </div>
      </div>
      <div t0CardContent>
        <ul t0Treemap [attr.aria-label]="'Spending in ' + period()">
          @for (part of parts(); track part.name) {
            <li [t0TreemapItem]="part.name" [value]="part.amount">
              <span t0TreemapLabel>{{ part.name }}</span>
              <span t0TreemapValue>{{ '$' + part.amount }}</span>
            </li>
          }
        </ul>
      </div>
    </div>
  `,
})
export class TreemapPeriodDemo {
  protected readonly period = signal('spring');
  protected readonly parts = computed(() =>
    Object.entries(SPENDING[this.period()]!)
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount),
  );
}
