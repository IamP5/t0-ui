import { Component } from '@angular/core';
import { LucideMail, LucideMapPin, LucidePhone } from '@lucide/angular';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { Card, CardContent } from '@/components/ui/card/card';
import { ContactForm } from './components/contact-form';

@Component({
  selector: 't0-contact-01',
  imports: [ButtonPrimitive, Card, CardContent, ContactForm, LucideMail, LucideMapPin, LucidePhone],
  host: { class: 'block w-full px-6 py-16 md:py-24' },
  template: `
    <section aria-labelledby="contact-01-title" class="mx-auto grid w-full max-w-5xl gap-10 md:grid-cols-2 md:gap-16">
      <div class="flex flex-col gap-8">
        <div class="flex flex-col gap-3">
          <h2 id="contact-01-title" class="font-heading text-3xl font-semibold tracking-tight text-balance md:text-4xl">Talk to our team</h2>
          <p class="max-w-prose text-base text-pretty text-muted-foreground">
            Ask about plans, report a bug, or tell us what is missing. A person reads every message.
          </p>
        </div>
        <address class="flex flex-col gap-4 text-sm not-italic">
          <span class="flex items-center gap-3">
            <svg lucideMail class="size-4 shrink-0 text-muted-foreground" />
            <a uiButton href="mailto:hello@example.com" class="underline-offset-4 hover:underline">hello&#64;example.com</a>
          </span>
          <span class="flex items-center gap-3">
            <svg lucidePhone class="size-4 shrink-0 text-muted-foreground" />
            <a uiButton href="tel:+14155550132" dir="ltr" class="underline-offset-4 hover:underline">+1 415 555 0132</a>
          </span>
          <span class="flex items-center gap-3">
            <svg lucideMapPin class="size-4 shrink-0 text-muted-foreground" />
            100 Example Street, San Francisco
          </span>
        </address>
      </div>
      <div t0Card>
        <div t0CardContent>
          <t0-contact-form />
        </div>
      </div>
    </section>
  `,
})
export class Contact01 {}
