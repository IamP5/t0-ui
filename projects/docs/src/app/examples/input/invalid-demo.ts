import { Component } from '@angular/core';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';

@Component({
  selector: 'docs-input-invalid-demo',
  imports: [Field, FieldDescription, FieldLabel, Input],
  template: `
    <div t0Field [invalid]="true">
      <label t0FieldLabel>Invalid Input</label>
      <input t0Input placeholder="Error" />
      <p t0FieldDescription>This field contains validation errors.</p>
    </div>
  `,
})
export class InputInvalidDemo {}
