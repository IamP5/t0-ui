import { Component, signal } from '@angular/core';
import { Button as ButtonPrimitive, type ButtonAction } from '@ui-sdk/angular/button';
import { ActionSwap, ActionSwapItem } from '@/components/ui/action-swap/action-swap';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import { AutoSize } from '@/lib/auto-size';
import { Flip, FlipItem } from '@/lib/flip';

type Name = 'email' | 'password';

@Component({
  selector: 't0-login-form',
  imports: [ActionSwap, ActionSwapItem, AutoSize, ButtonPrimitive, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Field, FieldDescription, FieldError, FieldGroup, FieldLabel, Flip, FlipItem, Input],
  host: { class: 'flex flex-col gap-6' },
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Login to your account</div>
        <div t0CardDescription>Enter your email below to login to your account</div>
      </div>
      <div t0CardContent>
        <form #form method="post">
          <!-- A message opens its own height, and what is under it glides there. -->
          <div t0AutoSize class="motion-morph -my-1 flow-root overflow-y-clip py-1">
            <div t0FieldGroup t0Flip>
              <div t0Field [invalid]="!!errors().email" [shake]="shakes().email">
                <label t0FieldLabel for="email">Email</label>
                <input
                  t0Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="m@example.com"
                  required
                  (invalid)="refuse('email', $event)"
                  (valueChange)="clear('email', 'password')"
                />
                <p t0FieldError>{{ errors().email }}</p>
              </div>
              <div t0Field t0FlipItem="password" [invalid]="!!errors().password" [shake]="shakes().password">
                <div class="flex items-center">
                  <label t0FieldLabel for="password">Password</label>
                  <a uiButton href="#" class="ml-auto inline-block text-sm text-foreground underline-offset-4 hover:underline">Forgot your password?</a>
                </div>
                <input
                  t0Input
                  id="password"
                  name="password"
                  type="password"
                  required
                  (invalid)="refuse('password', $event)"
                  (valueChange)="clear('password')"
                />
                <p t0FieldError>{{ errors().password }}</p>
              </div>
              <div t0Field t0FlipItem="submit">
                <button t0Button #submit="t0Button" type="submit" pendingAnnouncement="Logging in" (action)="logIn($event, form)">
                  <span t0ActionSwap stable [value]="submit.state().pending ? 'pending' : 'idle'">
                    <span t0ActionSwapItem value="idle">Login <span class="sr-only">with email</span></span>
                    <span t0ActionSwapItem value="pending">Logging in…</span>
                  </span>
                </button>
                <button t0Button variant="outline" type="button">Login with Google</button>
                <p t0FieldDescription class="text-center">Don&apos;t have an account? <a uiButton href="#">Sign up</a></p>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  `,
})
export class LoginForm {
  /** What each field says is wrong. It shows until the person changes the value, and comes back with the next submit. */
  protected readonly errors = signal<Partial<Record<Name, string>>>({});
  /** How often each field was refused. Each new number shakes it. */
  protected readonly shakes = signal({ email: 0, password: 0 });

  /** Your request goes here. Give back a message to refuse the login, such as "Wrong email or password." A promise that rejects says that it failed, and to try again. */
  protected request(values: FormData): Promise<string | void> {
    return new Promise((resolve) => setTimeout(resolve, 1500));
  }

  protected logIn({ event, waitUntil }: ButtonAction, form: HTMLFormElement): void {
    // The form has `method="post"`, so a submit before this script runs does not put the password in the address.
    event?.preventDefault();
    this.errors.set({});
    // An empty or a malformed value stops here: its field shows the browser's message and shakes.
    if (!form.checkValidity()) return form.querySelector<HTMLElement>(':invalid')?.focus();
    waitUntil(this.send(new FormData(form)));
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
    const refusal = await this.request(values).catch(() => 'We could not log you in. Try again.');
    if (!refusal) return;
    this.refuse('password', refusal);
  }
}
