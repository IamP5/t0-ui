import { Component, signal } from '@angular/core';
import { Button as ButtonPrimitive, type ButtonAction } from '@ui-sdk/angular/button';
import { ActionSwap, ActionSwapItem } from '@/components/ui/action-swap/action-swap';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import { AutoSize } from '@/lib/auto-size';
import { Flip, FlipItem } from '@/lib/flip';

type Name = 'name' | 'email' | 'password' | 'confirm';

@Component({
  selector: 't0-signup-form',
  imports: [ActionSwap, ActionSwapItem, AutoSize, ButtonPrimitive, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Field, FieldDescription, FieldError, FieldGroup, FieldLabel, Flip, FlipItem, Input],
  host: { class: 'flex flex-col gap-6' },
  template: `
    <div t0Card>
      <div t0CardHeader class="text-center">
        <div t0CardTitle class="text-xl">Create your account</div>
        <div t0CardDescription>Enter your email below to create your account</div>
      </div>
      <div t0CardContent>
        <form #form method="post">
          <!-- A message opens its own height, and what is under it glides there. -->
          <div t0AutoSize class="motion-morph -my-1 flow-root overflow-y-clip py-1">
            <div t0FieldGroup t0Flip>
              <div t0Field [invalid]="!!errors().name" [shake]="shakes().name">
                <label t0FieldLabel for="name">Full Name</label>
                <input
                  t0Input
                  id="name"
                  name="name"
                  type="text"
                  placeholder="John Doe"
                  required
                  (invalid)="refuse('name', $event)"
                  (valueChange)="clear('name')"
                />
                <p t0FieldError>{{ errors().name }}</p>
              </div>
              <div t0Field t0FlipItem="email" [invalid]="!!errors().email" [shake]="shakes().email">
                <label t0FieldLabel for="email">Email</label>
                <input
                  t0Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="m@example.com"
                  required
                  (invalid)="refuse('email', $event)"
                  (valueChange)="clear('email')"
                />
                <p t0FieldError>{{ errors().email }}</p>
              </div>
              <div t0Field t0Flip t0FlipItem="passwords">
                <div t0Field class="grid grid-cols-2 gap-4">
                  <div t0Field [invalid]="!!errors().password" [shake]="shakes().password">
                    <label t0FieldLabel for="password"><span class="sr-only">New </span>Password</label>
                    <input
                      t0Input
                      id="password"
                      name="password"
                      type="password"
                      required
                      minlength="8"
                      (invalid)="refuse('password', $event)"
                      (valueChange)="clear('password', 'confirm')"
                    />
                    <p t0FieldError>{{ errors().password }}</p>
                  </div>
                  <div t0Field [invalid]="!!errors().confirm" [shake]="shakes().confirm">
                    <label t0FieldLabel for="confirm-password">Confirm Password</label>
                    <input
                      t0Input
                      id="confirm-password"
                      name="confirm-password"
                      type="password"
                      required
                      (invalid)="refuse('confirm', $event)"
                      (valueChange)="clear('confirm')"
                    />
                    <p t0FieldError>{{ errors().confirm }}</p>
                  </div>
                </div>
                <p t0FieldDescription t0FlipItem="note">Must be at least 8 characters long.</p>
              </div>
              <div t0Field t0FlipItem="submit">
                <button t0Button #submit="t0Button" type="submit" pendingAnnouncement="Creating account" (action)="signUp($event, form)">
                  <span t0ActionSwap stable [value]="submit.state().pending ? 'pending' : 'idle'">
                    <span t0ActionSwapItem value="idle">Create Account</span>
                    <span t0ActionSwapItem value="pending">Creating account…</span>
                  </span>
                </button>
                <p t0FieldDescription class="text-center">Already have an account? <a uiButton href="#">Sign in</a></p>
              </div>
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
  /** What each field says is wrong. It shows until the person changes the value, and comes back with the next submit. */
  protected readonly errors = signal<Partial<Record<Name, string>>>({});
  /** How often each field was refused. Each new number shakes it. */
  protected readonly shakes = signal({ name: 0, email: 0, password: 0, confirm: 0 });

  /** Your request goes here. Give back a message to refuse the sign-up, such as "That email has an account." A promise that rejects says that it failed, and to try again. */
  protected request(values: FormData): Promise<string | void> {
    return new Promise((resolve) => setTimeout(resolve, 1500));
  }

  protected signUp({ event, waitUntil }: ButtonAction, form: HTMLFormElement): void {
    // The form has `method="post"`, so a submit before this script runs does not put the password in the address.
    event?.preventDefault();
    this.errors.set({});
    // An empty or a malformed value stops here: its field shows the browser's message and shakes.
    if (!form.checkValidity()) return form.querySelector<HTMLElement>(':invalid')?.focus();
    const values = new FormData(form);
    if (values.get('password') === values.get('confirm-password')) return waitUntil(this.send(values));
    this.refuse('confirm', 'The passwords do not match.');
    (form.elements.namedItem('confirm-password') as HTMLInputElement).focus();
  }

  protected refuse(field: Name, why: Event | string): void {
    const message = typeof why === 'string' ? why : (why.target as HTMLInputElement).validationMessage;
    this.errors.update((errors) => ({ ...errors, [field]: message }));
    this.shakes.update((counts) => ({ ...counts, [field]: counts[field] + 1 }));
  }

  protected clear(...fields: Name[]): void {
    this.errors.update((errors) => ({ ...errors, ...Object.fromEntries(fields.map((field) => [field, ''])) }));
  }

  private async send(values: FormData): Promise<void> {
    const refusal = await this.request(values).catch(() => 'We could not create your account. Try again.');
    if (!refusal) return;
    this.refuse('email', refusal);
  }
}
