import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { ContactForm } from '@/blocks/contact-01/components/contact-form';
import { Contact01 } from '@/blocks/contact-01/index';
import { SiteHeader } from '@/blocks/header-01/components/site-header';
import { NewsletterForm } from '@/blocks/newsletter-01/components/newsletter-form';
import { Newsletter01 } from '@/blocks/newsletter-01/index';

@Component({
  selector: 'app-root',
  imports: [Contact01, Newsletter01, SiteHeader],
  template: `
    <t0-site-header />
    <div id="contact"><t0-contact-01 /></div>
    <div id="newsletter"><t0-newsletter-01 /></div>
  `,
})
export class App {
  /** How many requests ran. */
  requests = 0;
  #settle: { resolve: () => void; reject: () => void } | undefined;

  constructor() {
    for (const form of [ContactForm, NewsletterForm]) {
      Object.assign(form.prototype, {
        request: () => {
          this.requests++;
          return new Promise<void>((resolve, reject) => (this.#settle = { resolve, reject }));
        },
      });
    }
    Object.assign(globalThis, { app: this });
  }

  settle(how: 'resolve' | 'reject'): void {
    this.#settle![how]();
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
