import { Component } from '@angular/core';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { Radio, RadioGroup } from '@/components/ui/radio-group/radio-group';

@Component({
  selector: 'docs-radio-group-disabled-demo',
  imports: [Field, FieldLabel, Radio, RadioGroup],
  template: `
    <div t0RadioGroup aria-label="Options" defaultValue="option2" class="w-fit">
      <div t0Field orientation="horizontal" disabled>
        <button t0Radio value="option1"></button>
        <label t0FieldLabel class="font-normal">Disabled</label>
      </div>
      <div t0Field orientation="horizontal">
        <button t0Radio value="option2"></button>
        <label t0FieldLabel class="font-normal">Option 2</label>
      </div>
      <div t0Field orientation="horizontal">
        <button t0Radio value="option3"></button>
        <label t0FieldLabel class="font-normal">Option 3</label>
      </div>
    </div>
  `,
})
export class RadioGroupDisabledDemo {}
