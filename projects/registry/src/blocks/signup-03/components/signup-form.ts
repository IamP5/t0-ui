import { Component, signal } from '@angular/core';
import { Button as ButtonPrimitive, type ButtonAction } from '@ui-sdk/angular/button';
import { ActionSwap, ActionSwapItem } from '@/components/ui/action-swap/action-swap';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';

@Component({
  selector: 't0-signup-form',
  imports: [ActionSwap, ActionSwapItem, ButtonPrimitive, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Field, FieldDescription, FieldError, FieldGroup, FieldLabel, Input],
  host: { class: 'flex flex-col gap-6' },
  template: `
    <div t0Card>
      <div t0CardHeader class="text-center">
        <div t0CardTitle class="text-xl">Create your account</div>
        <div t0CardDescription>Enter your email below to create your account</div>
      </div>
      <div t0CardContent>
        <form #form method="post">
          <div t0FieldGroup>
            <div t0Field [shake]="shakes().name">
              <label t0FieldLabel for="name">Full Name</label>
              <input
                t0Input
                id="name"
                name="name"
                type="text"
                placeholder="John Doe"
                required
                (invalid)="shake('name')"
              />
              <p t0FieldError></p>
            </div>
            <div t0Field [invalid]="emailError() ? true : undefined" [shake]="shakes().email">
              <label t0FieldLabel for="email">Email</label>
              <input
                t0Input
                id="email"
                name="email"
                type="email"
                placeholder="m@example.com"
                required
                (invalid)="shake('email')"
                (valueChange)="emailError.set('')"
              />
              @if (emailError(); as message) {
                <p t0FieldError>{{ message }}</p>
              } @else {
                <p t0FieldError></p>
              }
            </div>
            <div t0Field>
              <div t0Field class="grid grid-cols-2 gap-4">
                <div t0Field [shake]="shakes().password">
                  <label t0FieldLabel for="password"><span class="sr-only">New </span>Password</label>
                  <input
                    t0Input
                    id="password"
                    name="password"
                    type="password"
                    required
                    minlength="8"
                    (invalid)="shake('password')"
                    (valueChange)="confirmError.set('')"
                  />
                  <p t0FieldError></p>
                </div>
                <div t0Field [invalid]="confirmError() ? true : undefined" [shake]="shakes().confirm">
                  <label t0FieldLabel for="confirm-password">Confirm Password</label>
                  <input
                    t0Input
                    id="confirm-password"
                    name="confirm-password"
                    type="password"
                    required
                    (invalid)="shake('confirm')"
                    (valueChange)="confirmError.set('')"
                  />
                  @if (confirmError(); as message) {
                    <p t0FieldError>{{ message }}</p>
                  } @else {
                    <p t0FieldError></p>
                  }
                </div>
              </div>
              <p t0FieldDescription>Must be at least 8 characters long.</p>
            </div>
            <div t0Field>
              <button t0Button #submit="t0Button" type="submit" pendingAnnouncement="Creating account" (action)="signUp($event, form)">
                <span t0ActionSwap stable [value]="submit.state().pending ? 'pending' : 'idle'">
                  <span t0ActionSwapItem value="idle">Create Account</span>
                  <span t0ActionSwapItem value="pending">Creating account…</span>
                </span>
              </button>
              <p t0FieldDescription class="text-center">Already have an account? <a uiButton href="#">Sign in</a></p>
            </div>
          </div>
        </form>
      </div>
    </div>
    <p t0FieldDescription class="px-6 text-center">
      By clicking continue, you agree to our <a uiButton href="#">Terms of Service</a>
      and <a uiButton href="#">Privacy Policy</a>.
    </p>
  `,
})
export class SignupForm {
  /** Why the last sign-up was refused, for the email and for the repeated password. Each shows until the person changes the value. */
  protected readonly emailError = signal('');
  protected readonly confirmError = signal('');
  /** How often each field was refused. Each new number shakes it. */
  protected readonly shakes = signal({ name: 0, email: 0, password: 0, confirm: 0 });

  /** Your request goes here. Give back a message to refuse the sign-up, such as "That email has an account." */
  protected request(values: FormData): Promise<string | void> {
    return new Promise((resolve) => setTimeout(resolve, 1500));
  }

  protected signUp({ event, waitUntil }: ButtonAction, form: HTMLFormElement): void {
    // The form has `method="post"`, so a submit before this script runs does not put the password in the address.
    event?.preventDefault();
    // An empty or a malformed value stops here: its field shows the browser's message and shakes.
    if (!form.reportValidity()) return;
    const values = new FormData(form);
    if (values.get('password') === values.get('confirm-password')) return waitUntil(this.send(values));
    this.confirmError.set('The passwords do not match.');
    this.shake('confirm');
    (form.elements.namedItem('confirm-password') as HTMLInputElement).focus();
  }

  protected shake(field: 'name' | 'email' | 'password' | 'confirm'): void {
    this.shakes.update((counts) => ({ ...counts, [field]: counts[field] + 1 }));
  }

  private async send(values: FormData): Promise<void> {
    const refusal = await this.request(values);
    if (!refusal) return;
    this.emailError.set(refusal);
    this.shake('email');
  }
}
