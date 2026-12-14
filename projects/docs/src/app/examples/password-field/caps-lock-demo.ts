import { Component } from '@angular/core';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import {
  PasswordInput,
  PasswordInputControl,
  PasswordInputToggle,
} from '@/components/ui/password-field/password-field';

@Component({
  selector: 'docs-password-field-caps-lock-demo',
  imports: [Field, FieldDescription, FieldLabel, PasswordInput, PasswordInputControl, PasswordInputToggle],
  template: `
    <div t0Field class="w-full max-w-xs">
      <label t0FieldLabel>Passphrase</label>
      <div t0PasswordInput #field="t0PasswordInput">
        <input t0PasswordInputControl />
        <button t0PasswordInputToggle></button>
      </div>
      <p t0FieldDescription aria-live="polite">
        {{ field.state().capsLock ? 'Caps Lock is on.' : 'Use at least 8 characters.' }}
      </p>
    </div>
  `,
})
export class PasswordFieldCapsLockDemo {}
