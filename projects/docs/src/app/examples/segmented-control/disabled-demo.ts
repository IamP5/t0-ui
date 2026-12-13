import { Component } from '@angular/core';
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@/components/ui/segmented-control/segmented-control';

@Component({
  selector: 'docs-segmented-control-disabled-demo',
  imports: [SegmentedControl, SegmentedControlIndicator, SegmentedControlItem],
  template: `
    <div class="flex flex-col items-center gap-4">
      <div t0SegmentedControl defaultValue="private" disabled aria-label="Visibility">
        <span t0SegmentedControlIndicator></span>
        <button t0SegmentedControlItem value="public">Public</button>
        <button t0SegmentedControlItem value="private">Private</button>
      </div>
      <div t0SegmentedControl defaultValue="monthly" aria-label="Billing">
        <span t0SegmentedControlIndicator></span>
        <button t0SegmentedControlItem value="monthly">Monthly</button>
        <button t0SegmentedControlItem value="yearly">Yearly</button>
        <button t0SegmentedControlItem value="lifetime" disabled>Lifetime</button>
      </div>
    </div>
  `,
})
export class SegmentedControlDisabledDemo {}
