import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card/card';
import { TextReveal } from '@/components/ui/text-reveal/text-reveal';
import { InView, Stagger, StaggerItem } from '@/lib/in-view';

// The card stays where it is. The headline enters word by word, then the text and the buttons. When
// the band is on the screen at load, or under reduced motion, all of it is there at once.
@Component({
  selector: 't0-cta-01',
  imports: [Button, Card, CardContent, CardDescription, CardHeader, CardTitle, InView, Stagger, StaggerItem, TextReveal],
  host: { class: 'block w-full px-6 py-12 md:py-16' },
  template: `
    <section t0Card t0Stagger aria-labelledby="cta-01-title" class="mx-auto w-full max-w-5xl md:flex-row md:[--card-spacing:--spacing(10)] md:items-center md:justify-between">
      <div t0CardHeader class="md:flex-1">
        <h2 t0CardTitle id="cta-01-title" class="text-2xl font-semibold text-balance md:text-3xl"><span t0TextReveal text="Give your team one inbox today"></span></h2>
        <p t0CardDescription t0StaggerItem t0InView class="motion-reveal max-w-prose text-base text-balance">
          Connect your first channel in five minutes. The trial runs for 14 days, and we ask for no card.
        </p>
      </div>
      <div t0CardContent t0StaggerItem t0InView class="motion-reveal flex flex-col gap-3 sm:flex-row md:shrink-0">
        <a t0Button size="lg" href="#">Start the trial</a>
        <a t0Button size="lg" variant="outline" href="#">Talk to us</a>
      </div>
    </section>
  `,
})
export class Cta01 {}
