import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { ActionButton } from '@/components/ui/action-button/action-button';

@Component({
  selector: 'app-root',
  imports: [ActionButton],
  template: `
    <div class="flex flex-col items-start gap-6 p-10">
      <button id="send" t0ActionButton arrow resetAfter="0" pendingLabel="Sending the invite" successLabel="Sent" (action)="$event.waitUntil(work())">
        Send invite
      </button>
      <button id="rtl" dir="rtl" t0ActionButton arrow resetAfter="0" (action)="$event.waitUntil(work())">إرسال</button>
      <button id="back" t0ActionButton arrow resetAfter="4000" (action)="$event.waitUntil(work())">Save</button>
      <button id="fails" t0ActionButton (action)="$event.waitUntil(work())" (actionError)="errors = errors + 1">Delete</button>
    </div>
  `,
})
export class App {
  errors = 0;
  #pending: { resolve(): void; reject(error: Error): void }[] = [];

  /** A promise that settles when the test says so. */
  work(): Promise<void> {
    return new Promise((resolve, reject) => this.#pending.push({ resolve, reject }));
  }
  finish(): void {
    for (const work of this.#pending.splice(0)) work.resolve();
  }
  fail(): void {
    for (const work of this.#pending.splice(0)) work.reject(new Error('refused'));
  }

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
