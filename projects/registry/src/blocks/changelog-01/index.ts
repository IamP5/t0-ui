import { DatePipe } from '@angular/common';
import { Component } from '@angular/core';
import { LucideRss } from '@lucide/angular';
import { Badge, type BadgeVariant } from '@/components/ui/badge/badge';
import { Button } from '@/components/ui/button/button';
import {
  Timeline,
  TimelineConnector,
  TimelineDescription,
  TimelineItem,
  TimelineMarker,
  TimelineTime,
  TimelineTitle,
} from '@/components/ui/timeline/timeline';
import { InView } from '@/lib/in-view';
import { RELEASES, type ChangeKind } from './data';

@Component({
  selector: 't0-changelog-01',
  imports: [
    Badge,
    Button,
    DatePipe,
    InView,
    LucideRss,
    Timeline,
    TimelineConnector,
    TimelineDescription,
    TimelineItem,
    TimelineMarker,
    TimelineTime,
    TimelineTitle,
  ],
  host: { class: 'block w-full px-6 py-16 md:py-24' },
  template: `
    <section aria-labelledby="changelog-title" class="mx-auto flex w-full max-w-2xl flex-col gap-10">
      <div class="flex flex-wrap items-end justify-between gap-6">
        <div class="flex flex-col gap-3">
          <h2 id="changelog-title" class="font-heading text-3xl font-semibold tracking-tight text-balance md:text-4xl">Changelog</h2>
          <p class="text-base text-pretty text-muted-foreground">What is new in Acme, every two weeks or so.</p>
        </div>
        <a t0Button variant="outline" href="#">
          <svg lucideRss data-icon="inline-start" />
          Follow by RSS
        </a>
      </div>

      <!-- Each release waits for its own turn on the screen, and the line grows to it. A link to a
           version stops below a sticky site header whose height is in --header-height. -->
      <div t0Timeline aria-label="Releases" class="[--timeline-gap:--spacing(12)]">
        @for (release of releases; track release.version) {
          <div t0TimelineItem status="complete" t0InView class="motion-reveal scroll-mt-[calc(var(--header-height,0px)+--spacing(6))]" [id]="'v' + release.version">
            <div t0TimelineMarker></div>
            <div t0TimelineConnector></div>
            <div class="flex flex-wrap items-center gap-2">
              <time t0TimelineTime [attr.datetime]="release.date">{{ release.date | date: 'longDate' }}</time>
              <span t0Badge variant="outline">v{{ release.version }}</span>
            </div>
            <h3 t0TimelineTitle class="text-lg text-balance">{{ release.title }}</h3>
            <p t0TimelineDescription class="text-pretty">{{ release.description }}</p>
            <ul class="mt-3 flex flex-col gap-3">
              @for (change of release.changes; track change.text) {
                <li class="grid grid-cols-[5.5rem_1fr] items-baseline gap-2">
                  <span t0Badge [variant]="variants[change.kind]">{{ change.kind }}</span>
                  {{ change.text }}
                </li>
              }
            </ul>
          </div>
        }
      </div>
    </section>
  `,
})
export class Changelog01 {
  protected readonly releases = RELEASES;
  protected readonly variants: Readonly<Record<ChangeKind, BadgeVariant>> = { New: 'default', Improved: 'secondary', Fixed: 'outline' };
}
