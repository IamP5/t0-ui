import { Component, computed, signal } from '@angular/core';
import { LucideCheck } from '@lucide/angular';
import type { ButtonAction } from '@ui-sdk/angular/button';
import { ActionSwap, ActionSwapItem } from '@/components/ui/action-swap/action-swap';
import { Button } from '@/components/ui/button/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import { Spinner } from '@/components/ui/spinner/spinner';
import { Textarea } from '@/components/ui/textarea/textarea';

@Component({
  selector: 't0-contact-form',
  imports: [ActionSwap, ActionSwapItem, Button, Field, FieldDescription, FieldError, FieldGroup, FieldLabel, Input, LucideCheck, Spinner, Textarea],
  host: { class: 'block' },
  // The fields are read-only while the message is sent, because the form is emptied when it arrived.
  // What a person typed in the meantime would be lost, and the button would say it was sent.
  template: `
    <form #form method="post" aria-labelledby="contact-01-title">
      <div t0FieldGroup>
        <div t0Field [shake]="shakes().name">
          <label t0FieldLabel>Name</label>
          <input
            t0Input
            name="name"
            autocomplete="name"
            required
            [readOnly]="submit.state().pending"
            (invalid)="shake('name')"
            (valueChange)="edit($event)"
          />
          <p t0FieldError></p>
        </div>
        <div t0Field [shake]="shakes().email">
          <label t0FieldLabel>Email</label>
          <input
            t0Input
            name="email"
            type="email"
            autocomplete="email"
            placeholder="m@example.com"
            required
            [readOnly]="submit.state().pending"
            (invalid)="shake('email')"
            (valueChange)="edit($event)"
          />
          <p t0FieldError></p>
        </div>
        <div t0Field [shake]="shakes().message">
          <label t0FieldLabel>Message</label>
          <textarea
            t0Textarea
            name="message"
            class="min-h-32"
            required
            [readOnly]="submit.state().pending"
            (invalid)="shake('message')"
            (valueChange)="edit($event)"
          ></textarea>
          <p t0FieldError></p>
        </div>
        <div t0Field [invalid]="failed() ? true : undefined" [shake]="shakes().send">
          <button
            t0Button
            #submit="t0Button"
            type="submit"
            pendingAnnouncement="Sending"
            [disabled]="sentTo() !== ''"
            focusableWhenDisabled
            class="data-disabled:opacity-100"
            (action)="send($event, form)"
          >
            <span t0ActionSwap [value]="submit.state().pending ? 'sending' : sentTo() ? 'sent' : 'idle'">
              <span t0ActionSwapItem value="idle">Send message</span>
              <span t0ActionSwapItem value="sending"><svg t0Spinner aria-hidden="true" /> Sending</span>
              <span t0ActionSwapItem value="sent"><svg lucideCheck /> Sent</span>
            </span>
          </button>
          @if (failed()) {
            <p t0FieldError>We could not send your message. It is still here, so try again.</p>
          }
          <p t0FieldDescription aria-live="polite" class="wrap-anywhere">{{ note() }}</p>
        </div>
      </div>
    </form>
  `,
})
export class ContactForm {
  /** The address the last message came from. Empty again once the person writes another one. */
  protected readonly sentTo = signal('');
  protected readonly failed = signal(false);
  /** How often each field, or the request, was refused. Each new number shakes it. */
  protected readonly shakes = signal({ name: 0, email: 0, message: 0, send: 0 });
  protected readonly note = computed(() =>
    this.sentTo() ? 'Thank you. We reply to ' + this.sentTo() + ' within one business day.' : 'We reply within one business day.',
  );

  /** Your request goes here. Reject the promise when the message did not arrive. */
  protected request(values: FormData): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, 1500));
  }

  protected send({ event, waitUntil }: ButtonAction, form: HTMLFormElement): void {
    event?.preventDefault();
    // An empty or a malformed value stops here: its field shows the browser's message and shakes.
    if (form.reportValidity()) waitUntil(this.deliver(form));
  }

  protected shake(part: 'name' | 'email' | 'message' | 'send'): void {
    this.shakes.update((counts) => ({ ...counts, [part]: counts[part] + 1 }));
  }

  protected edit(value: string): void {
    this.failed.set(false);
    // The reset after a message that was sent reports its empty values here too.
    if (value) this.sentTo.set('');
  }

  private async deliver(form: HTMLFormElement): Promise<void> {
    const values = new FormData(form);
    this.failed.set(false);
    try {
      await this.request(values);
    } catch {
      this.failed.set(true);
      this.shake('send');
      return;
    }
    form.reset();
    this.sentTo.set(String(values.get('email')));
  }
}
