import { Component } from '@angular/core';
import { Field, FieldLabel } from '@/components/ui/field/field';
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@/components/ui/segmented-control/segmented-control';

@Component({
  selector: 'docs-segmented-control-overflow-demo',
  imports: [Field, FieldLabel, SegmentedControl, SegmentedControlIndicator, SegmentedControlItem],
  template: `
    <div t0Field class="w-full max-w-64">
      <label t0FieldLabel>Delivery day</label>
      <div t0SegmentedControl defaultValue="friday">
        <span t0SegmentedControlIndicator></span>
        @for (day of days; track day.value) {
          <button t0SegmentedControlItem [value]="day.value">{{ day.label }}</button>
        }
      </div>
    </div>
  `,
})
export class SegmentedControlOverflowDemo {
  protected readonly days = [
    { value: 'monday', label: 'Monday' },
    { value: 'tuesday', label: 'Tuesday' },
    { value: 'wednesday', label: 'Wednesday' },
    { value: 'thursday', label: 'Thursday' },
    { value: 'friday', label: 'Friday' },
    { value: 'saturday', label: 'Saturday' },
  ];
}
