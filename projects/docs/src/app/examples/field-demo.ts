import { Component, signal } from '@angular/core';
import { FormField, email, form, required } from '@angular/forms/signals';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';

@Component({
  selector: 'docs-field-demo',
  imports: [Field, FieldDescription, FieldError, FieldLabel, FormField, Input],
  template: `
    <div t0Field [invalid]="profile.email().touched() && profile.email().invalid()" class="max-w-sm">
      <label t0FieldLabel>Email</label>
      <input t0Input type="email" placeholder="ada@example.com" [formField]="profile.email" />
      <p t0FieldDescription>We send receipts to this address.</p>
      <p t0FieldError>{{ profile.email().errors()[0]?.message }}</p>
    </div>
  `,
})
export class FieldDemo {
  protected readonly model = signal({ email: '' });
  protected readonly profile = form(this.model, (path) => {
    required(path.email, { message: 'Enter your email address.' });
    email(path.email, { message: 'Enter an email address like ada@example.com.' });
  });
}
