import { Component, computed, signal } from '@angular/core';
import { Field, FieldLabel } from '@/components/ui/field/field';
import {
  PasswordInput,
  PasswordInputControl,
  PasswordInputToggle,
} from '@/components/ui/password-field/password-field';
import { Meter, MeterLabel, MeterValue } from '@/components/ui/usage-meter/usage-meter';

@Component({
  selector: 'docs-password-field-strength-demo',
  imports: [Field, FieldLabel, Meter, MeterLabel, MeterValue, PasswordInput, PasswordInputControl, PasswordInputToggle],
  template: `
    <div class="flex w-full max-w-xs flex-col gap-4">
      <div t0Field>
        <label t0FieldLabel>New password</label>
        <div t0PasswordInput [(value)]="password" autoComplete="new-password">
          <input t0PasswordInputControl />
          <button t0PasswordInputToggle></button>
        </div>
      </div>
      <div t0Meter [value]="strength()" [max]="4" [low]="2" [high]="3" [optimum]="4" [format]="word">
        <span t0MeterLabel>Strength</span>
        <span t0MeterValue></span>
      </div>
    </div>
  `,
})
export class PasswordFieldStrengthDemo {
  protected readonly password = signal('Made-up');
  protected readonly strength = computed(() => {
    const text = this.password();
    return [text.length >= 8, text.length >= 12, /\d/.test(text), /\p{Lu}/u.test(text)].filter(Boolean).length;
  });
  protected readonly word = (value: number) => ['None', 'Weak', 'Fair', 'Good', 'Strong'][value]!;
}
