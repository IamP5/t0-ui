import { Component, computed, signal } from '@angular/core';
import { LucideCircle, LucideCircleCheck } from '@lucide/angular';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import {
  PasswordInput,
  PasswordInputControl,
  PasswordInputToggle,
} from '@/components/ui/password-field/password-field';

@Component({
  selector: 'docs-password-field-new-password-demo',
  imports: [
    Field,
    FieldDescription,
    FieldLabel,
    LucideCircle,
    LucideCircleCheck,
    PasswordInput,
    PasswordInputControl,
    PasswordInputToggle,
  ],
  template: `
    <div t0Field class="w-full max-w-xs">
      <label t0FieldLabel>New password</label>
      <div t0PasswordInput [(value)]="password" autoComplete="new-password">
        <input t0PasswordInputControl />
        <button t0PasswordInputToggle></button>
      </div>
      <ul t0FieldDescription class="flex flex-col gap-1">
        @for (rule of rules(); track rule.text) {
          <li class="motion-effects flex items-center gap-2" [class.text-foreground]="rule.met">
            <span class="motion-swap" aria-hidden="true">
              <svg lucideCircle class="size-4" [attr.data-swap]="rule.met ? 'out' : null" />
              <svg lucideCircleCheck class="size-4" [attr.data-swap]="rule.met ? null : 'out'" />
            </span>
            {{ rule.text }}
            <span class="sr-only">{{ rule.met ? '(met)' : '(not met)' }}</span>
          </li>
        }
      </ul>
    </div>
  `,
})
export class PasswordFieldNewPasswordDemo {
  protected readonly password = signal('');
  protected readonly rules = computed(() => [
    { text: 'At least 8 characters', met: this.password().length >= 8 },
    { text: 'A number', met: /\d/.test(this.password()) },
    { text: 'A capital letter', met: /\p{Lu}/u.test(this.password()) },
  ]);
}
