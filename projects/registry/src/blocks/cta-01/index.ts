import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent } from '@/components/ui/card/card';
import { TextReveal } from '@/components/ui/text-reveal/text-reveal';
import { InView } from '@/lib/in-view';

// The card stays where it is. The headline enters word by word, then the text and the buttons. When
// the band is on the screen at load, or under reduced motion, all of it is there at once.
@Component({
  selector: 't0-cta-01',
  imports: [Button, Card, CardContent, InView, TextReveal],
  host: { class: 'block w-full px-6 py-16 md:py-24' },
  template: `
    <section t0Card aria-labelledby="cta-01-title" class="mx-auto w-full max-w-5xl md:[--card-spacing:--spacing(10)]">
      <div t0CardContent>
        <div class="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div class="flex flex-col gap-3 md:flex-1">
            <h2 id="cta-01-title" class="font-heading text-3xl font-semibold tracking-tight text-balance md:text-4xl"><span t0TextReveal [text]="title"></span></h2>
            <p t0InView class="motion-reveal max-w-prose text-base text-balance text-muted-foreground" [style.--motion-index]="place">
              Connect your first channel in five minutes. The trial runs for 14 days, and we ask for no card.
            </p>
          </div>
          <div t0InView class="motion-reveal flex flex-col gap-3 sm:flex-row md:shrink-0" [style.--motion-index]="place + 1">
            <a t0Button size="lg" href="#">Start the trial</a>
            <a t0Button size="lg" variant="outline" href="#">Talk to us</a>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class Cta01 {
  protected readonly title = 'Give your team one inbox today';
  /** The place of the text in the stagger of the words: after the last one, and two more, because a word takes longer than the text to fade in. */
  protected readonly place = this.title.split(' ').length + 2;
}
