import { Component } from '@angular/core';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';

@Component({
  selector: 'docs-input-disabled-demo',
  imports: [Field, FieldDescription, FieldLabel, Input],
  template: `
    <div t0Field disabled>
      <label t0FieldLabel>Email</label>
      <input t0Input type="email" placeholder="Email" />
      <p t0FieldDescription>This field is currently disabled.</p>
    </div>
  `,
})
export class InputDisabledDemo {}
