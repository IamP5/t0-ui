import { Component } from '@angular/core';
import { Field, FieldDescription, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field/field';
import { Radio, RadioGroup } from '@/components/ui/radio-group/radio-group';

@Component({
  selector: 'docs-radio-group-invalid-demo',
  imports: [Field, FieldDescription, FieldLabel, FieldLegend, FieldSet, Radio, RadioGroup],
  template: `
    <fieldset t0FieldSet class="w-full max-w-xs">
      <legend t0FieldLegend variant="label">Notification Preferences</legend>
      <p t0FieldDescription>Choose how you want to receive notifications.</p>
      <div t0RadioGroup aria-label="Notification Preferences" defaultValue="email">
        <div t0Field orientation="horizontal" [invalid]="true">
          <button t0Radio value="email"></button>
          <label t0FieldLabel class="font-normal">Email only</label>
        </div>
        <div t0Field orientation="horizontal" [invalid]="true">
          <button t0Radio value="sms"></button>
          <label t0FieldLabel class="font-normal">SMS only</label>
        </div>
        <div t0Field orientation="horizontal" [invalid]="true">
          <button t0Radio value="both"></button>
          <label t0FieldLabel class="font-normal">Both Email &amp; SMS</label>
        </div>
      </div>
    </fieldset>
  `,
})
export class RadioGroupInvalidDemo {}
