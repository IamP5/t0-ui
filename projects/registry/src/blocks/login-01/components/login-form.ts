import { Component, signal } from '@angular/core';
import { Button as ButtonPrimitive, type ButtonAction } from '@ui-sdk/angular/button';
import { ActionSwap, ActionSwapItem } from '@/components/ui/action-swap/action-swap';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';

@Component({
  selector: 't0-login-form',
  imports: [ActionSwap, ActionSwapItem, ButtonPrimitive, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Field, FieldDescription, FieldError, FieldGroup, FieldLabel, Input],
  host: { class: 'flex flex-col gap-6' },
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Login to your account</div>
        <div t0CardDescription>Enter your email below to login to your account</div>
      </div>
      <div t0CardContent>
        <form #form method="post">
          <div t0FieldGroup>
            <div t0Field [shake]="shakes().email">
              <label t0FieldLabel for="email">Email</label>
              <input
                t0Input
                id="email"
                name="email"
                type="email"
                placeholder="m@example.com"
                required
                (invalid)="shake('email')"
                (valueChange)="error.set('')"
              />
              <p t0FieldError></p>
            </div>
            <div t0Field [invalid]="error() ? true : undefined" [shake]="shakes().password">
              <div class="flex items-center">
                <label t0FieldLabel for="password">Password</label>
                <a uiButton href="#" class="ml-auto inline-block text-sm underline-offset-4 hover:underline">Forgot your password?</a>
              </div>
              <input
                t0Input
                id="password"
                name="password"
                type="password"
                required
                (invalid)="shake('password')"
                (valueChange)="error.set('')"
              />
              @if (error(); as message) {
                <p t0FieldError>{{ message }}</p>
              } @else {
                <p t0FieldError></p>
              }
            </div>
            <div t0Field>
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
        </form>
      </div>
    </div>
  `,
})
export class LoginForm {
  /** Why your server refused the last login. It shows until the person changes a value. */
  protected readonly error = signal('');
  /** How often each field was refused. Each new number shakes it. */
  protected readonly shakes = signal({ email: 0, password: 0 });

  /** Your request goes here. Give back a message to refuse the login, such as "Wrong email or password." */
  protected request(values: FormData): Promise<string | void> {
    return new Promise((resolve) => setTimeout(resolve, 1500));
  }

  protected logIn({ event, waitUntil }: ButtonAction, form: HTMLFormElement): void {
    // The form has `method="post"`, so a submit before this script runs does not put the password in the address.
    event?.preventDefault();
    // An empty or a malformed value stops here: its field shows the browser's message and shakes.
    if (!form.reportValidity()) return;
    waitUntil(this.send(new FormData(form)));
  }

  protected shake(field: 'email' | 'password'): void {
    this.shakes.update((counts) => ({ ...counts, [field]: counts[field] + 1 }));
  }

  private async send(values: FormData): Promise<void> {
    const refusal = await this.request(values);
    if (!refusal) return;
    this.error.set(refusal);
    this.shake('password');
  }
}
