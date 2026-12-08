import { Component } from '@angular/core';
import { Field, FieldDescription, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field/field';
import { Radio, RadioGroup } from '@/components/ui/radio-group/radio-group';

@Component({
  selector: 'docs-radio-group-fieldset-demo',
  imports: [Field, FieldDescription, FieldLabel, FieldLegend, FieldSet, Radio, RadioGroup],
  template: `
    <fieldset t0FieldSet class="w-full max-w-xs">
      <legend t0FieldLegend variant="label">Subscription Plan</legend>
      <p t0FieldDescription>Yearly and lifetime plans offer significant savings.</p>
      <div t0RadioGroup aria-label="Subscription Plan" defaultValue="monthly">
        <div t0Field orientation="horizontal">
          <button t0Radio value="monthly"></button>
          <label t0FieldLabel class="font-normal">Monthly ($9.99/month)</label>
        </div>
        <div t0Field orientation="horizontal">
          <button t0Radio value="yearly"></button>
          <label t0FieldLabel class="font-normal">Yearly ($99.99/year)</label>
        </div>
        <div t0Field orientation="horizontal">
          <button t0Radio value="lifetime"></button>
          <label t0FieldLabel class="font-normal">Lifetime ($299.99)</label>
        </div>
      </div>
    </fieldset>
  `,
})
export class RadioGroupFieldsetDemo {}
