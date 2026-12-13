import { Component } from '@angular/core';
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@/components/ui/segmented-control/segmented-control';

@Component({
  selector: 'docs-segmented-control-sizes-demo',
  imports: [SegmentedControl, SegmentedControlIndicator, SegmentedControlItem],
  template: `
    <div class="flex flex-col items-center gap-4">
      <div t0SegmentedControl size="sm" defaultValue="left" aria-label="Small alignment">
        <span t0SegmentedControlIndicator></span>
        <button t0SegmentedControlItem value="left">Left</button>
        <button t0SegmentedControlItem value="center">Center</button>
        <button t0SegmentedControlItem value="right">Right</button>
      </div>
      <div t0SegmentedControl defaultValue="left" aria-label="Default alignment">
        <span t0SegmentedControlIndicator></span>
        <button t0SegmentedControlItem value="left">Left</button>
        <button t0SegmentedControlItem value="center">Center</button>
        <button t0SegmentedControlItem value="right">Right</button>
      </div>
      <div t0SegmentedControl size="lg" defaultValue="left" aria-label="Large alignment">
        <span t0SegmentedControlIndicator></span>
        <button t0SegmentedControlItem value="left">Left</button>
        <button t0SegmentedControlItem value="center">Center</button>
        <button t0SegmentedControlItem value="right">Right</button>
      </div>
    </div>
  `,
})
export class SegmentedControlSizesDemo {}
