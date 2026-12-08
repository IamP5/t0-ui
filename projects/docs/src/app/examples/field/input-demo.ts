import { Component } from '@angular/core';
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldSet } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';

@Component({
  selector: 'docs-field-input-demo',
  imports: [Field, FieldDescription, FieldGroup, FieldLabel, FieldSet, Input],
  template: `
    <fieldset t0FieldSet class="w-full max-w-xs">
      <div t0FieldGroup>
        <div t0Field>
          <label t0FieldLabel>Username</label>
          <input t0Input type="text" placeholder="Max Leiter" />
          <p t0FieldDescription>Choose a unique username for your account.</p>
        </div>
        <div t0Field>
          <label t0FieldLabel>Password</label>
          <p t0FieldDescription>Must be at least 8 characters long.</p>
          <input t0Input type="password" placeholder="••••••••" />
        </div>
      </div>
    </fieldset>
  `,
})
export class FieldInputDemo {}
