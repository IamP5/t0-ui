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

@Component({
  selector: 'docs-timeline-demo',
  imports: [
    Timeline,
    TimelineConnector,
    TimelineDescription,
    TimelineItem,
    TimelineMarker,
    TimelineTime,
    TimelineTitle,
  ],
  template: `
    <div t0Timeline aria-label="Activity" class="w-full max-w-sm">
      @for (event of events; track event.title) {
        <div t0TimelineItem>
          <div t0TimelineMarker></div>
          <div t0TimelineConnector></div>
          <div t0TimelineTitle>{{ event.title }}</div>
          <time t0TimelineTime [attr.datetime]="event.date">{{ event.time }}</time>
          <div t0TimelineDescription>{{ event.description }}</div>
        </div>
      }
    </div>
  `,
})
export class TimelineDemo {
  protected readonly events = [
    {
      title: 'Deployed to production',
      date: '2026-11-10T14:32',
      time: 'Today, 2:32 PM',
      description: 'Version 2.4.1 is live in every region.',
    },
    {
      title: 'Checks passed',
      date: '2026-11-10T14:20',
      time: 'Today, 2:20 PM',
      description: '312 tests and the bundle size budget.',
    },
    {
      title: 'Pull request merged',
      date: '2026-11-10T13:58',
      time: 'Today, 1:58 PM',
      description: 'Ada merged Cache search results into main.',
    },
    {
      title: 'Review requested',
      date: '2026-11-09T17:05',
      time: 'Yesterday, 5:05 PM',
      description: 'Grace and Linus were asked to review.',
    },
  ];
}
