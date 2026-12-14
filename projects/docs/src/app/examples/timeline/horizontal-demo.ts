import { Component } from '@angular/core';
import {
  Timeline,
  TimelineConnector,
  TimelineItem,
  TimelineMarker,
  TimelineTime,
  TimelineTitle,
} from '@/components/ui/timeline/timeline';

@Component({
  selector: 'docs-timeline-horizontal-demo',
  imports: [
    Timeline,
    TimelineConnector,
    TimelineItem,
    TimelineMarker,
    TimelineTime,
    TimelineTitle,
  ],
  template: `
    <div t0Timeline orientation="horizontal" aria-label="Roadmap" class="w-full max-w-lg">
      @for (milestone of milestones; track milestone.title) {
        <div t0TimelineItem [status]="milestone.status">
          <div t0TimelineMarker></div>
          <div t0TimelineConnector></div>
          <div t0TimelineTitle>{{ milestone.title }}</div>
          <time t0TimelineTime [attr.datetime]="milestone.date">{{ milestone.time }}</time>
        </div>
      }
    </div>
  `,
})
export class TimelineHorizontalDemo {
  protected readonly milestones = [
    { title: 'Kickoff', date: '2026-01', time: 'January', status: 'complete' },
    { title: 'Design', date: '2026-03', time: 'March', status: 'complete' },
    { title: 'Beta', date: '2026-06', time: 'June', status: 'current' },
    { title: 'Launch', date: '2026-09', time: 'September', status: 'upcoming' },
  ] as const;
}
