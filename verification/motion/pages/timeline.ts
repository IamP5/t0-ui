import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { InView } from '@/lib/in-view';
import { Timeline, TimelineConnector, TimelineDescription, TimelineItem, TimelineMarker, TimelineTitle } from '@/components/ui/timeline/timeline';

const PARTS = [InView, Timeline, TimelineConnector, TimelineDescription, TimelineItem, TimelineMarker, TimelineTitle];

// In a window of 900 by 700px: `column`, `icons` and `row` are on the screen, and `below` is not.
// `icons` starts in a paragraph's text size, and its second title takes two lines.
@Component({
  selector: 'app-root',
  imports: PARTS,
  template: `
    @for (list of lists; track list.id) {
      <div [style.height.px]="list.space"></div>
      <div t0Timeline [id]="list.id" [variant]="list.variant" [orientation]="list.orientation" [attr.aria-label]="list.id" [class]="list.class">
        @for (title of titles; track title; let i = $index) {
          <div t0TimelineItem [id]="list.id + i" [status]="i < at() ? 'complete' : i === at() ? 'current' : 'upcoming'">
            <div t0TimelineMarker [id]="list.id + '-marker' + i"></div>
            <div t0TimelineConnector [id]="list.id + '-line' + i"></div>
            <div t0TimelineTitle>{{ title }}</div>
            <div t0TimelineDescription>About it.</div>
            @if (list.id === 'icons' && i === 2) {
              <div t0Timeline aria-label="Nested">
                <div t0TimelineItem status="upcoming"><div t0TimelineConnector id="nested-line"></div><div t0TimelineTitle>Picked up</div></div>
                <div t0TimelineItem status="upcoming"><div t0TimelineTitle>On the road</div></div>
              </div>
            }
          </div>
        }
      </div>
    }
    <div t0Timeline id="narrow" orientation="horizontal" aria-label="narrow" class="w-64">
      @for (title of ['Internationalization', 'Kickoff', 'Documentation', 'Launch']; track title) {
        <div t0TimelineItem>
          <div t0TimelineMarker></div>
          <div t0TimelineConnector></div>
          <div t0TimelineTitle>{{ title }}</div>
        </div>
      }
    </div>
    <div style="height: 900px"></div>
    <div t0Timeline id="below" aria-label="below">
      @for (title of titles; track title; let i = $index) {
        <div t0TimelineItem t0InView class="motion-reveal [--motion-index:var(--timeline-index)]" status="complete" [id]="'below' + i">
          <div t0TimelineMarker></div>
          <div t0TimelineConnector [id]="'below-line' + i"></div>
          <div t0TimelineTitle>{{ title }}</div>
        </div>
      }
    </div>
    <div t0Timeline id="many" aria-label="many">
      @for (place of places; track place) {
        <div t0TimelineItem t0InView class="motion-reveal [--motion-index:mod(var(--timeline-index),5)]">
          <div t0TimelineMarker></div>
          <div t0TimelineTitle>{{ place }}</div>
        </div>
      }
    </div>
    <div style="height: 900px"></div>
  `,
})
export class App {
  readonly at = signal(0);
  readonly places = Array.from({ length: 12 }, (_, at) => `Event ${at + 1}`);
  readonly titles = ['Placed', 'Packed at the warehouse in Lisbon', 'Shipped'];
  readonly lists = [
    { id: 'column', variant: 'default', orientation: 'vertical', class: 'w-40', space: 0 },
    { id: 'icons', variant: 'icon', orientation: 'vertical', class: 'w-40 [--timeline-gap:--spacing(10)]', space: 20 },
    { id: 'row', variant: 'default', orientation: 'horizontal', class: 'w-96', space: 20 },
  ] as const;

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
