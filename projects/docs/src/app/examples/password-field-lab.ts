import { Component, signal } from '@angular/core';
import { LucideKeyRound } from '@lucide/angular';
import { Field, FieldError, FieldLabel } from '@/components/ui/field/field';
import { InputGroupAddon } from '@/components/ui/input-group/input-group';
import {
  PasswordInput,
  PasswordInputControl,
  PasswordInputToggle,
} from '@/components/ui/password-field/password-field';

@Component({
  selector: 'docs-password-field-lab',
  imports: [
    Field,
    FieldError,
    FieldLabel,
    InputGroupAddon,
    LucideKeyRound,
    PasswordInput,
    PasswordInputControl,
    PasswordInputToggle,
  ],
  template: `
    <div class="flex w-72 flex-col gap-6">
      <div t0Field>
        <label t0FieldLabel>Filled and hidden</label>
        <div t0PasswordInput defaultValue="made-up-value">
          <input t0PasswordInputControl />
          <button t0PasswordInputToggle></button>
        </div>
      </div>

      <div t0Field>
        <label t0FieldLabel>Shown at first</label>
        <div t0PasswordInput defaultValue="made-up-value" defaultVisible>
          <input t0PasswordInputControl />
          <button t0PasswordInputToggle></button>
        </div>
      </div>

      <div t0Field [invalid]="true">
        <label t0FieldLabel>Wrong password</label>
        <div t0PasswordInput defaultValue="made-up-value" required>
          <input t0PasswordInputControl />
          <button t0PasswordInputToggle></button>
        </div>
        <p t0FieldError>This is not the password of the account.</p>
      </div>

      <div t0Field [disabled]="true">
        <label t0FieldLabel>Locked</label>
        <div t0PasswordInput defaultValue="made-up-value">
          <input t0PasswordInputControl />
          <button t0PasswordInputToggle></button>
        </div>
      </div>

      <div t0PasswordInput defaultValue="made-up-value" readOnly>
        <div t0InputGroupAddon><svg lucideKeyRound /></div>
        <input t0PasswordInputControl aria-label="Recovery key" />
        <button t0PasswordInputToggle aria-label="Show recovery key"></button>
      </div>

      <div t0PasswordInput #own="t0PasswordInput" [(visible)]="visible">
        <input t0PasswordInputControl aria-label="Own toggle" placeholder="Type here" />
        <button t0PasswordInputToggle class="w-auto px-1.5">{{ own.state().visible ? 'Hide' : 'Show' }}</button>
      </div>
    </div>
  `,
})
export class PasswordFieldLab {
  protected readonly visible = signal(false);
}
