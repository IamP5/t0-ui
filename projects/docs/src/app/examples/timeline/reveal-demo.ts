import { Component } from '@angular/core';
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

@Component({
  selector: 'docs-timeline-reveal-demo',
  imports: [
    InView,
    Timeline,
    TimelineConnector,
    TimelineDescription,
    TimelineItem,
    TimelineMarker,
    TimelineTime,
    TimelineTitle,
  ],
  template: `
    <div t0Timeline aria-label="Company history" class="w-full max-w-sm">
      @for (event of events; track event.title) {
        <div t0TimelineItem status="complete" t0InView class="motion-reveal [--motion-index:var(--timeline-index)]">
          <div t0TimelineMarker></div>
          <div t0TimelineConnector></div>
          <div t0TimelineTitle>{{ event.title }}</div>
          <time t0TimelineTime [attr.datetime]="event.date">{{ event.date }}</time>
          <div t0TimelineDescription>{{ event.description }}</div>
        </div>
      }
    </div>
  `,
})
export class TimelineRevealDemo {
  protected readonly events = [
    { title: 'First customer', date: '2019', description: 'A bakery that wanted to take orders online.' },
    { title: 'Second office', date: '2021', description: 'Twelve people moved to Lisbon.' },
    { title: 'A million orders', date: '2023', description: 'The millionth was for two croissants.' },
    { title: 'Open source', date: '2025', description: 'The order form went public.' },
  ];
}
