import { Component } from '@angular/core';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@/components/ui/segmented-control/segmented-control';

@Component({
  selector: 'docs-segmented-control-full-width-demo',
  imports: [Field, FieldDescription, FieldLabel, SegmentedControl, SegmentedControlIndicator, SegmentedControlItem],
  template: `
    <div t0Field class="w-full max-w-sm">
      <label t0FieldLabel>Delivery</label>
      <div t0SegmentedControl class="w-full" defaultValue="standard">
        <span t0SegmentedControlIndicator></span>
        <button t0SegmentedControlItem value="standard">Standard</button>
        <button t0SegmentedControlItem value="express">Express</button>
        <button t0SegmentedControlItem value="pickup">Pickup</button>
      </div>
      <p t0FieldDescription>Express orders leave the same day.</p>
    </div>
  `,
})
export class SegmentedControlFullWidthDemo {}
