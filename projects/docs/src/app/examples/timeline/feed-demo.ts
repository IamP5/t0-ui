import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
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

@Component({
  selector: 'docs-timeline-feed-demo',
  imports: [
    Button,
    Timeline,
    TimelineConnector,
    TimelineDescription,
    TimelineItem,
    TimelineMarker,
    TimelineTime,
    TimelineTitle,
  ],
  template: `
    <div class="flex w-full max-w-sm flex-col items-start gap-6">
      <div t0Timeline feed [busy]="busy()" aria-label="Team updates">
        @for (update of shown(); track update.text) {
          <div t0TimelineItem animate.enter="motion-enter motion-fade motion-slide">
            <div t0TimelineMarker></div>
            <div t0TimelineConnector></div>
            <div t0TimelineTitle>{{ update.author }}</div>
            <time t0TimelineTime [attr.datetime]="update.date">{{ update.time }}</time>
            <div t0TimelineDescription>{{ update.text }}</div>
          </div>
        }
      </div>
      <button t0Button variant="outline" [disabled]="busy() || shown().length === updates.length" (action)="more()">
        {{ busy() ? 'Loading' : 'Load more' }}
      </button>
    </div>
  `,
})
export class TimelineFeedDemo {
  protected readonly updates = [
    { author: 'Ada', date: '2026-11-10', time: 'Nov 10', text: 'Shipped the new onboarding.' },
    { author: 'Grace', date: '2026-11-10', time: 'Nov 10', text: 'Fixed the upload test.' },
    { author: 'Linus', date: '2026-11-09', time: 'Nov 9', text: 'Moved the docs to the new theme.' },
    { author: 'Margaret', date: '2026-11-09', time: 'Nov 9', text: 'Wrote the launch checklist.' },
    { author: 'Ada', date: '2026-11-08', time: 'Nov 8', text: 'Cut the search time in half.' },
    { author: 'Grace', date: '2026-11-07', time: 'Nov 7', text: 'Added shortcuts to the editor.' },
  ];
  readonly #count = signal(2);
  protected readonly shown = computed(() => this.updates.slice(0, this.#count()));
  protected readonly busy = signal(false);
  #timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.#timer));
  }

  protected more() {
    this.busy.set(true);
    // Your request goes here.
    this.#timer = setTimeout(() => {
      this.#count.update((count) => count + 2);
      this.busy.set(false);
    }, 600);
  }
}
