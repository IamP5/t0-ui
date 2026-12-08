import { Component } from '@angular/core';
import { Field, FieldContent, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import { Radio, RadioGroup } from '@/components/ui/radio-group/radio-group';

@Component({
  selector: 'docs-radio-group-description-demo',
  imports: [Field, FieldContent, FieldDescription, FieldLabel, Radio, RadioGroup],
  template: `
    <div t0RadioGroup aria-label="Density" defaultValue="comfortable" class="w-fit">
      <div t0Field orientation="horizontal">
        <button t0Radio value="default"></button>
        <div t0FieldContent>
          <label t0FieldLabel>Default</label>
          <p t0FieldDescription>Standard spacing for most use cases.</p>
        </div>
      </div>
      <div t0Field orientation="horizontal">
        <button t0Radio value="comfortable"></button>
        <div t0FieldContent>
          <label t0FieldLabel>Comfortable</label>
          <p t0FieldDescription>More space between elements.</p>
        </div>
      </div>
      <div t0Field orientation="horizontal">
        <button t0Radio value="compact"></button>
        <div t0FieldContent>
          <label t0FieldLabel>Compact</label>
          <p t0FieldDescription>Minimal spacing for dense layouts.</p>
        </div>
      </div>
    </div>
  `,
})
export class RadioGroupDescriptionDemo {}
