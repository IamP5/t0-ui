import { Component, computed, signal } from '@angular/core';
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@/components/ui/segmented-control/segmented-control';
import { TextMorph } from '@/components/ui/text-morph/text-morph';

const TITLES: Readonly<Record<string, string>> = { day: 'Active today', week: 'Active this week', month: 'Active this month' };

@Component({
  selector: 'docs-text-morph-heading-demo',
  imports: [SegmentedControl, SegmentedControlIndicator, SegmentedControlItem, TextMorph],
  template: `
    <div class="flex flex-col items-center gap-6">
      <h3 t0TextMorph [text]="title()" class="text-3xl font-semibold tracking-tight"></h3>
      <div t0SegmentedControl [(value)]="range" aria-label="Range">
        <span t0SegmentedControlIndicator></span>
        <button t0SegmentedControlItem value="day">Day</button>
        <button t0SegmentedControlItem value="week">Week</button>
        <button t0SegmentedControlItem value="month">Month</button>
      </div>
    </div>
  `,
})
export class TextMorphHeadingDemo {
  protected readonly range = signal('day');
  protected readonly title = computed(() => TITLES[this.range()]!);
}
