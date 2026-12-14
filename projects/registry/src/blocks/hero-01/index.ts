import { Component } from '@angular/core';
import { LucideArrowRight } from '@lucide/angular';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import {
  AnnouncementBar,
  AnnouncementBarClose,
  AnnouncementBarContent,
  AnnouncementBarItem,
} from '@/components/ui/announcement-bar/announcement-bar';
import { BadgeLink } from '@/components/ui/badge/badge';
import { Button } from '@/components/ui/button/button';
import { InboxPreview } from './components/inbox-preview';

// The headline, the text and the buttons do not move. They are on the screen at load, and hiding them
// to show them again would make a visitor wait for what the page has to say.
@Component({
  selector: 't0-hero-01',
  imports: [
    AnnouncementBar,
    AnnouncementBarClose,
    AnnouncementBarContent,
    AnnouncementBarItem,
    BadgeLink,
    Button,
    ButtonPrimitive,
    InboxPreview,
    LucideArrowRight,
  ],
  host: { class: 'flex w-full flex-col items-center' },
  template: `
    <div t0AnnouncementBar class="rounded-none border-x-0 border-t-0 after:hidden">
      <div t0AnnouncementBarContent>
        <p t0AnnouncementBarItem>We show the new inbox live on 12 March. <a uiButton href="#">Save your seat</a></p>
      </div>
      <button t0AnnouncementBarClose></button>
    </div>
    <section aria-labelledby="hero-01-title" class="flex w-full max-w-3xl flex-col items-center gap-6 px-6 pt-16 pb-12 text-center md:pt-24">
      <a t0BadgeLink variant="outline" href="#">New: shared drafts <svg lucideArrowRight data-icon="inline-end" class="rtl:rotate-180" /></a>
      <h1 id="hero-01-title" class="font-heading text-4xl font-semibold tracking-tight text-balance md:text-5xl">Answer every customer from one inbox</h1>
      <p class="max-w-xl text-base text-pretty text-muted-foreground md:text-lg">
        Acme puts email, chat and phone calls in one list. Your team sees who answers what, and no customer is asked twice.
      </p>
      <div class="flex w-full flex-col justify-center gap-3 sm:flex-row">
        <a t0Button size="lg" href="#">Start for free</a>
        <a t0Button size="lg" variant="outline" href="#">Book a demo</a>
      </div>
    </section>
    <div class="w-full max-w-2xl px-6 pb-16 md:pb-24">
      <t0-inbox-preview />
    </div>
  `,
})
export class Hero01 {}
