import { Component } from '@angular/core';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import {
  PasswordInput,
  PasswordInputControl,
  PasswordInputToggle,
} from '@/components/ui/password-field/password-field';

@Component({
  selector: 'docs-password-field-disabled-demo',
  imports: [Field, FieldDescription, FieldLabel, PasswordInput, PasswordInputControl, PasswordInputToggle],
  template: `
    <div t0Field disabled class="w-full max-w-xs">
      <label t0FieldLabel>Password</label>
      <div t0PasswordInput defaultValue="made-up-value">
        <input t0PasswordInputControl />
        <button t0PasswordInputToggle></button>
      </div>
      <p t0FieldDescription>Your company signs you in.</p>
    </div>
  `,
})
export class PasswordFieldDisabledDemo {}
