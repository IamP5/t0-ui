import { Component } from '@angular/core';
import { Field, FieldLabel } from '@/components/ui/field/field';
import {
  PasswordInput,
  PasswordInputControl,
  PasswordInputToggle,
} from '@/components/ui/password-field/password-field';

@Component({
  selector: 'docs-password-field-demo',
  imports: [Field, FieldLabel, PasswordInput, PasswordInputControl, PasswordInputToggle],
  template: `
    <div t0Field name="password" class="w-full max-w-xs">
      <label t0FieldLabel>Password</label>
      <div t0PasswordInput defaultValue="correct horse battery">
        <input t0PasswordInputControl />
        <button t0PasswordInputToggle></button>
      </div>
    </div>
  `,
})
export class PasswordFieldDemo {}
