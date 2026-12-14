import { Component, signal } from '@angular/core';
import { Button as ButtonPrimitive, type ButtonAction } from '@ui-sdk/angular/button';
import { ActionSwap, ActionSwapItem } from '@/components/ui/action-swap/action-swap';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent } from '@/components/ui/card/card';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldSeparator } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import { AutoSize } from '@/lib/auto-size';
import { Flip, FlipItem } from '@/lib/flip';

type Name = 'email' | 'password' | 'confirm';

@Component({
  selector: 't0-signup-form',
  imports: [ActionSwap, ActionSwapItem, AutoSize, ButtonPrimitive, Button, Card, CardContent, Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldSeparator, Flip, FlipItem, Input],
  host: { class: 'flex flex-col gap-6' },
  template: `
    <div t0Card class="overflow-hidden p-0">
      <div t0CardContent class="grid p-0 md:grid-cols-2">
        <form #form method="post" class="p-6 md:p-8">
          <!-- A message opens its own height, and what is under it glides there. -->
          <div t0AutoSize class="motion-morph -my-1 flow-root overflow-y-clip py-1">
            <div t0FieldGroup t0Flip>
              <div class="flex flex-col items-center gap-2 text-center">
                <h1 class="text-2xl font-bold">Create your account</h1>
                <p class="text-sm text-balance text-muted-foreground">Enter your email below to create your account</p>
              </div>
              <div t0Field t0Flip [invalid]="!!errors().email" [shake]="shakes().email">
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
              </div>
              <div t0FieldSeparator t0FlipItem="or" class="*:data-[slot=field-separator-content]:bg-card">Or continue with</div>
              <div t0Field t0FlipItem="providers" class="grid grid-cols-3 gap-4">
                <button t0Button variant="outline" type="button">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
                    <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" fill="currentColor" />
                  </svg>
                  <span class="sr-only">Sign up with Apple</span>
                </button>
                <button t0Button variant="outline" type="button">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
                    <path d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z" fill="currentColor" />
                  </svg>
                  <span class="sr-only">Sign up with Google</span>
                </button>
                <button t0Button variant="outline" type="button">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
                    <path d="M6.915 4.03c-1.968 0-3.683 1.28-4.871 3.113C.704 9.208 0 11.883 0 14.449c0 .706.07 1.369.21 1.973a6.624 6.624 0 0 0 .265.86 5.297 5.297 0 0 0 .371.761c.696 1.159 1.818 1.927 3.593 1.927 1.497 0 2.633-.671 3.965-2.444.76-1.012 1.144-1.626 2.663-4.32l.756-1.339.186-.325c.061.1.121.196.183.3l2.152 3.595c.724 1.21 1.665 2.556 2.47 3.314 1.046.987 1.992 1.22 3.06 1.22 1.075 0 1.876-.355 2.455-.843a3.743 3.743 0 0 0 .81-.973c.542-.939.861-2.127.861-3.745 0-2.72-.681-5.357-2.084-7.45-1.282-1.912-2.957-2.93-4.716-2.93-1.047 0-2.088.467-3.053 1.308-.652.57-1.257 1.29-1.82 2.05-.69-.875-1.335-1.547-1.958-2.056-1.182-.966-2.315-1.303-3.454-1.303zm10.16 2.053c1.147 0 2.188.758 2.992 1.999 1.132 1.748 1.647 4.195 1.647 6.4 0 1.548-.368 2.9-1.839 2.9-.58 0-1.027-.23-1.664-1.004-.496-.601-1.343-1.878-2.832-4.358l-.617-1.028a44.908 44.908 0 0 0-1.255-1.98c.07-.109.141-.224.211-.327 1.12-1.667 2.118-2.602 3.358-2.602zm-10.201.553c1.265 0 2.058.791 2.675 1.446.307.327.737.871 1.234 1.579l-1.02 1.566c-.757 1.163-1.882 3.017-2.837 4.338-1.191 1.649-1.81 1.817-2.486 1.817-.524 0-1.038-.237-1.383-.794-.263-.426-.464-1.13-.464-2.046 0-2.221.63-4.535 1.66-6.088.454-.687.964-1.226 1.533-1.533a2.264 2.264 0 0 1 1.088-.285z" fill="currentColor" />
                  </svg>
                  <span class="sr-only">Sign up with Meta</span>
                </button>
              </div>
              <p t0FieldDescription t0FlipItem="other" class="text-center">Already have an account? <a uiButton href="#">Sign in</a></p>
            </div>
          </div>
        </form>
        <div class="relative hidden bg-muted md:block">
          <img
            src="/placeholder.svg"
            alt="Image"
            class="absolute inset-0 h-full w-full object-cover dark:brightness-[0.2] dark:grayscale"
          />
        </div>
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
  protected readonly shakes = signal({ email: 0, password: 0, confirm: 0 });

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
