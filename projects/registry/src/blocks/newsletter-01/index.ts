import { Component } from '@angular/core';
import { NewsletterForm } from './components/newsletter-form';

@Component({
  selector: 't0-newsletter-01',
  imports: [NewsletterForm],
  host: { class: 'block w-full px-6 py-16 md:py-24' },
  template: `
    <section aria-labelledby="newsletter-01-title" class="mx-auto flex w-full max-w-xl flex-col items-center gap-8 text-center">
      <div class="flex flex-col gap-3">
        <h2 id="newsletter-01-title" class="font-heading text-3xl font-semibold tracking-tight text-balance md:text-4xl">
          Know what changed this month
        </h2>
        <p class="text-base text-pretty text-muted-foreground">
          Every release, one customer story, and what we learned from your support tickets.
        </p>
      </div>
      <t0-newsletter-form class="max-w-md" />
    </section>
  `,
})
export class Newsletter01 {}
