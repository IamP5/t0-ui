import { Component, signal } from '@angular/core';
import { LucideCheck } from '@lucide/angular';
import type { ButtonAction } from '@ui-sdk/angular/button';
import { ActionSwap, ActionSwapItem } from '@/components/ui/action-swap/action-swap';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field/field';
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/components/ui/input-group/input-group';
import { Spinner } from '@/components/ui/spinner/spinner';

@Component({
  selector: 't0-newsletter-form',
  imports: [
    ActionSwap,
    ActionSwapItem,
    Field,
    FieldDescription,
    FieldError,
    FieldLabel,
    InputGroup,
    InputGroupAddon,
    InputGroupButton,
    InputGroupInput,
    LucideCheck,
    Spinner,
  ],
  host: { class: 'block w-full' },
  // The button keeps its width, because a wider one would cut off the end of the address. The address
  // is read-only while the request runs, so what the line under it says is about the address it shows.
  template: `
    <form #form method="post">
      <div t0Field [invalid]="failed() ? true : undefined" [shake]="shakes()">
        <label t0FieldLabel>Get the release notes by email</label>
        <div t0InputGroup>
          <input
            t0InputGroupInput
            name="email"
            type="email"
            autocomplete="email"
            placeholder="m@example.com"
            required
            [readOnly]="submit.state().pending"
            (invalid)="shake()"
            (valueChange)="edit()"
          />
          <div t0InputGroupAddon align="inline-end">
            <button
              t0InputGroupButton
              #submit="t0InputGroupButton"
              variant="default"
              type="submit"
              pendingAnnouncement="Subscribing"
              [disabled]="sent()"
              focusableWhenDisabled
              class="px-2.5 data-disabled:opacity-100"
              (action)="subscribe($event, form)"
            >
              <span t0ActionSwap stable [value]="submit.state().pending ? 'sending' : sent() ? 'sent' : 'idle'">
                <span t0ActionSwapItem value="idle">Subscribe</span>
                <span t0ActionSwapItem value="sending"><svg t0Spinner aria-hidden="true" class="size-3.5" /><span class="sr-only">Subscribing</span></span>
                <span t0ActionSwapItem value="sent"><svg lucideCheck class="size-3.5" /><span class="sr-only">Subscribed</span></span>
              </span>
            </button>
          </div>
        </div>
        @if (failed()) {
          <p t0FieldError>We could not add your address. Try again in a moment.</p>
        } @else {
          <p t0FieldError></p>
        }
        <div t0FieldDescription aria-live="polite">
          <div t0ActionSwap stable class="w-full justify-items-start" [value]="sent() ? 'sent' : 'idle'">
            <p t0ActionSwapItem value="idle">One email a month. Unsubscribe at any time.</p>
            <p t0ActionSwapItem value="sent" class="inline wrap-anywhere">Open the link we sent to {{ address() }} to confirm.</p>
          </div>
        </div>
      </div>
    </form>
  `,
})
export class NewsletterForm {
  /** Whether the address in the field was added. False again once the person changes it. */
  protected readonly sent = signal(false);
  protected readonly address = signal('');
  protected readonly failed = signal(false);
  /** How often the address was refused. Each new number shakes the field. */
  protected readonly shakes = signal(0);

  /** Your request goes here. Reject the promise when the address was not added. */
  protected request(email: string): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, 1200));
  }

  protected subscribe({ event, waitUntil }: ButtonAction, form: HTMLFormElement): void {
    event?.preventDefault();
    // An empty or a malformed address stops here: the field shows the browser's message and shakes.
    if (form.reportValidity()) waitUntil(this.add(String(new FormData(form).get('email'))));
  }

  protected shake(): void {
    this.shakes.update((count) => count + 1);
  }

  protected edit(): void {
    this.sent.set(false);
    this.failed.set(false);
  }

  private async add(email: string): Promise<void> {
    this.failed.set(false);
    try {
      await this.request(email);
      this.address.set(email);
      this.sent.set(true);
    } catch {
      this.failed.set(true);
      this.shake();
    }
  }
}
