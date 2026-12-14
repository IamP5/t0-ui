import { Component, signal } from '@angular/core';
import { Button as ButtonPrimitive, type ButtonAction } from '@ui-sdk/angular/button';
import { LucideGalleryVerticalEnd } from '@lucide/angular';
import { ActionSwap, ActionSwapItem } from '@/components/ui/action-swap/action-swap';
import { Button } from '@/components/ui/button/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldSeparator } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import { AutoSize } from '@/lib/auto-size';
import { Flip, FlipItem } from '@/lib/flip';

@Component({
  selector: 't0-signup-form',
  imports: [ActionSwap, ActionSwapItem, AutoSize, ButtonPrimitive, Button, Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldSeparator, Flip, FlipItem, Input, LucideGalleryVerticalEnd],
  host: { class: 'flex flex-col gap-6' },
  template: `
    <form #form method="post">
      <!-- A message opens its own height, and what is under it glides there. -->
      <div t0AutoSize class="motion-morph -my-1 flow-root overflow-y-clip py-1">
        <div t0FieldGroup t0Flip>
          <div class="flex flex-col items-center gap-2 text-center">
            <a uiButton href="#" class="flex flex-col items-center gap-2 font-medium">
              <div class="flex size-8 items-center justify-center rounded-md">
                <svg lucideGalleryVerticalEnd class="size-6" />
              </div>
              <span class="sr-only">Acme Inc.</span>
            </a>
            <h1 class="text-xl font-bold">Welcome to Acme Inc.</h1>
            <p t0FieldDescription>Already have an account? <a uiButton href="#">Sign in</a></p>
          </div>
          <div t0Field [invalid]="!!error()" [shake]="shakes()">
            <label t0FieldLabel for="email">Email</label>
            <input
              t0Input
              id="email"
              name="email"
              type="email"
              placeholder="m@example.com"
              required
              (invalid)="refuse($event)"
              (valueChange)="error.set('')"
            />
            <p t0FieldError>{{ error() }}</p>
          </div>
          <div t0Field t0FlipItem="submit">
            <button t0Button #submit="t0Button" type="submit" pendingAnnouncement="Creating account" (action)="signUp($event, form)">
              <span t0ActionSwap stable [value]="submit.state().pending ? 'pending' : 'idle'">
                <span t0ActionSwapItem value="idle">Create Account</span>
                <span t0ActionSwapItem value="pending">Creating account…</span>
              </span>
            </button>
          </div>
          <div t0FieldSeparator t0FlipItem="or">Or</div>
          <div t0Field t0FlipItem="providers" class="grid gap-4 sm:grid-cols-2">
            <button t0Button variant="outline" type="button">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
                <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" fill="currentColor" />
              </svg>
              Continue with Apple
            </button>
            <button t0Button variant="outline" type="button">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
                <path d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z" fill="currentColor" />
              </svg>
              Continue with Google
            </button>
          </div>
        </div>
      </div>
    </form>
    <p t0FieldDescription class="px-6 text-center">
      By clicking continue, you agree to our <a uiButton href="#">Terms of Service</a>
      and <a uiButton href="#">Privacy Policy</a>.
    </p>
  `,
})
export class SignupForm {
  /** What the email says is wrong. It shows until the person changes the value, and comes back with the next submit. */
  protected readonly error = signal('');
  /** How often the email was refused. Each new number shakes it. */
  protected readonly shakes = signal(0);

  /** Your request goes here. Give back a message to refuse the sign-up, such as "That email has an account." A promise that rejects says that it failed, and to try again. */
  protected request(values: FormData): Promise<string | void> {
    return new Promise((resolve) => setTimeout(resolve, 1500));
  }

  protected signUp({ event, waitUntil }: ButtonAction, form: HTMLFormElement): void {
    // The form has `method="post"`, so a submit before this script runs does not put the email in the address.
    event?.preventDefault();
    this.error.set('');
    // An empty or a malformed value stops here: its field shows the browser's message and shakes.
    if (!form.checkValidity()) return form.querySelector<HTMLElement>(':invalid')?.focus();
    waitUntil(this.send(new FormData(form)));
  }

  protected refuse(why: Event | string): void {
    this.error.set(typeof why === 'string' ? why : (why.target as HTMLInputElement).validationMessage);
    this.shakes.update((count) => count + 1);
  }

  private async send(values: FormData): Promise<void> {
    const refusal = await this.request(values).catch(() => 'We could not create your account. Try again.');
    if (!refusal) return;
    this.refuse(refusal);
  }
}
