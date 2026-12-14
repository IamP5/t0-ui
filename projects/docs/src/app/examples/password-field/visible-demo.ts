import { Component } from '@angular/core';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import {
  PasswordInput,
  PasswordInputControl,
  PasswordInputToggle,
} from '@/components/ui/password-field/password-field';

@Component({
  selector: 'docs-password-field-visible-demo',
  imports: [Field, FieldDescription, FieldLabel, PasswordInput, PasswordInputControl, PasswordInputToggle],
  template: `
    <div t0Field class="w-full max-w-xs">
      <label t0FieldLabel>Wi-Fi password</label>
      <div t0PasswordInput defaultValue="quiet-harbor-42" defaultVisible readOnly autoComplete="off">
        <input t0PasswordInputControl />
        <button t0PasswordInputToggle></button>
      </div>
      <p t0FieldDescription>Share it with your guests.</p>
    </div>
  `,
})
export class PasswordFieldVisibleDemo {}
