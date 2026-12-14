import { Component, ElementRef, afterNextRender, computed, signal, viewChild } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { CookieConsent, type CookieChoice } from './components/cookie-consent';

@Component({
  selector: 't0-cookie-consent-01',
  imports: [Button, CookieConsent],
  host: { class: 'flex min-h-svh w-full flex-col' },
  template: `
    <!-- The card is first in the page, so the Tab key reaches it first. -->
    <t0-cookie-consent [open]="open()" [choice]="choice()" (decide)="decide($event)" (focusin)="remember($event)" />
    <main #page tabindex="-1" class="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 p-4 outline-none md:p-6" aria-label="Your page">
      <div class="aspect-video max-h-72 w-full rounded-xl bg-muted/50"></div>
      <div class="grid flex-1 gap-4 sm:grid-cols-3">
        <div class="min-h-32 rounded-xl bg-muted/50"></div>
        <div class="min-h-32 rounded-xl bg-muted/50"></div>
        <div class="min-h-32 rounded-xl bg-muted/50"></div>
      </div>
    </main>
    <footer class="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-x-4 gap-y-2 px-4 pb-4 md:px-6 md:pb-6">
      <p role="status" class="text-sm text-muted-foreground">{{ summary() }}</p>
      <button #settings t0Button variant="outline" size="sm" (action)="reopen()">Cookie settings</button>
    </footer>
  `,
})
export class CookieConsent01 {
  protected readonly choice = signal<CookieChoice | null>(null);
  protected readonly open = signal(false);
  private readonly card = viewChild.required(CookieConsent);
  private readonly page = viewChild.required<ElementRef<HTMLElement>>('page');
  private readonly settings = viewChild.required<string, ElementRef<HTMLElement>>('settings', { read: ElementRef });
  /** What had focus before the card, if anything. */
  private before: HTMLElement | null = null;

  protected readonly summary = computed(() => {
    const choice = this.choice();
    if (!choice) return 'Only necessary cookies are on until you choose.';
    const on = Object.entries(choice).flatMap(([name, allowed]) => (allowed ? [name] : []));
    return on.length ? 'Cookies that are on: necessary, ' + on.join(', ') + '.' : 'Only necessary cookies are on.';
  });

  constructor() {
    // Only the browser knows whether a visitor has chosen before. Read the saved choice here, and open the card when
    // there is none.
    afterNextRender(() => this.open.set(true));
  }

  // The choice lives in this component. Save it here, and load analytics or ads only after a choice that allows them.
  protected decide(choice: CookieChoice): void {
    this.choice.set(choice);
    // The visitor goes on where they were, or with the page under the card. Nothing scrolls.
    const back = this.before?.isConnected ? this.before : this.page().nativeElement;
    back.focus({ preventScroll: true });
    this.before = null;
    this.open.set(false);
  }

  protected remember({ currentTarget, relatedTarget }: FocusEvent): void {
    if (relatedTarget instanceof HTMLElement && !(currentTarget as Element).contains(relatedTarget)) this.before = relatedTarget;
  }

  protected reopen(): void {
    // Safari gives a button that is clicked no focus, so the card would not hear where it came from.
    this.before = this.settings().nativeElement;
    this.open.set(true);
    this.card().focus();
  }
}
