import { Component } from '@angular/core';
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@/components/ui/segmented-control/segmented-control';

@Component({
  selector: 'docs-segmented-control-demo',
  imports: [SegmentedControl, SegmentedControlIndicator, SegmentedControlItem],
  template: `
    <div t0SegmentedControl defaultValue="week" aria-label="Range">
      <span t0SegmentedControlIndicator></span>
      <button t0SegmentedControlItem value="day">Day</button>
      <button t0SegmentedControlItem value="week">Week</button>
      <button t0SegmentedControlItem value="month">Month</button>
      <button t0SegmentedControlItem value="year">Year</button>
    </div>
  `,
})
export class SegmentedControlDemo {}
