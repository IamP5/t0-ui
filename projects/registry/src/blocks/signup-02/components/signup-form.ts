import { Component, ElementRef, inject, signal } from '@angular/core';
import { Button as ButtonPrimitive, type ButtonAction } from '@ui-sdk/angular/button';
import { ActionSwap, ActionSwapItem } from '@/components/ui/action-swap/action-swap';
import { Button } from '@/components/ui/button/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldSeparator } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import { AutoSize } from '@/lib/auto-size';
import { Flip, FlipItem } from '@/lib/flip';

type Name = 'name' | 'email' | 'password' | 'confirm';

@Component({
  selector: 'form[t0SignupForm]',
  imports: [ActionSwap, ActionSwapItem, AutoSize, ButtonPrimitive, Button, Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldSeparator, Flip, FlipItem, Input],
  host: { method: 'post', class: 'flex flex-col gap-6' },
  template: `
    <!-- A message opens its own height, and what is under it glides there. -->
    <div t0AutoSize class="motion-morph -my-1 flow-root overflow-y-clip py-1">
      <div t0FieldGroup t0Flip>
        <div class="flex flex-col items-center gap-1 text-center">
          <h1 class="text-2xl font-bold">Create your account</h1>
          <p class="text-sm text-balance text-muted-foreground">Fill in the form below to create your account</p>
        </div>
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
        <div t0Field t0Flip t0FlipItem="email" [invalid]="!!errors().email" [shake]="shakes().email">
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
          <p t0FieldDescription t0FlipItem="note">We&apos;ll use this to contact you. We will not share your email with anyone else.</p>
        </div>
        <div t0Field t0Flip t0FlipItem="password" [invalid]="!!errors().password" [shake]="shakes().password">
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
          <p t0FieldDescription t0FlipItem="note">Must be at least 8 characters long.</p>
        </div>
        <div t0Field t0Flip t0FlipItem="confirm" [invalid]="!!errors().confirm" [shake]="shakes().confirm">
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
          <p t0FieldDescription t0FlipItem="note">Please confirm your password.</p>
        </div>
        <div t0Field t0FlipItem="submit">
          <button t0Button #submit="t0Button" type="submit" pendingAnnouncement="Creating account" (action)="signUp($event, form)">
            <span t0ActionSwap stable [value]="submit.state().pending ? 'pending' : 'idle'">
              <span t0ActionSwapItem value="idle">Create Account</span>
              <span t0ActionSwapItem value="pending">Creating account…</span>
            </span>
          </button>
        </div>
        <div t0FieldSeparator t0FlipItem="or">Or continue with</div>
        <div t0Field t0FlipItem="providers">
          <button t0Button variant="outline" type="button">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
              <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" fill="currentColor" />
            </svg>
            Sign up with GitHub
          </button>
          <p t0FieldDescription class="px-6 text-center">Already have an account? <a uiButton href="#">Sign in</a></p>
        </div>
      </div>
    </div>
  `,
})
export class SignupForm {
  protected readonly form = inject<ElementRef<HTMLFormElement>>(ElementRef).nativeElement;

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
