import { Component } from '@angular/core';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';

@Component({
  selector: 'docs-input-field-demo',
  imports: [Field, FieldDescription, FieldLabel, Input],
  template: `
    <div t0Field>
      <label t0FieldLabel>Username</label>
      <input t0Input type="text" placeholder="Enter your username" />
      <p t0FieldDescription>Choose a unique username for your account.</p>
    </div>
  `,
})
export class InputFieldDemo {}
