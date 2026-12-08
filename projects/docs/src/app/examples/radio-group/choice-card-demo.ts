import { Component } from '@angular/core';
import { Field, FieldContent, FieldDescription, FieldLabel, FieldTitle } from '@/components/ui/field/field';
import { Radio, RadioGroup } from '@/components/ui/radio-group/radio-group';

@Component({
  selector: 'docs-radio-group-choice-card-demo',
  imports: [Field, FieldContent, FieldDescription, FieldLabel, FieldTitle, Radio, RadioGroup],
  template: `
    <div t0RadioGroup aria-label="Plan" defaultValue="plus" class="max-w-sm">
      <label t0FieldLabel>
        <div t0Field orientation="horizontal">
          <div t0FieldContent>
            <div t0FieldTitle>Plus</div>
            <p t0FieldDescription>For individuals and small teams.</p>
          </div>
          <button t0Radio value="plus"></button>
        </div>
      </label>
      <label t0FieldLabel>
        <div t0Field orientation="horizontal">
          <div t0FieldContent>
            <div t0FieldTitle>Pro</div>
            <p t0FieldDescription>For growing businesses.</p>
          </div>
          <button t0Radio value="pro"></button>
        </div>
      </label>
      <label t0FieldLabel>
        <div t0Field orientation="horizontal">
          <div t0FieldContent>
            <div t0FieldTitle>Enterprise</div>
            <p t0FieldDescription>For large teams and enterprises.</p>
          </div>
          <button t0Radio value="enterprise"></button>
        </div>
      </label>
    </div>
  `,
})
export class RadioGroupChoiceCardDemo {}
