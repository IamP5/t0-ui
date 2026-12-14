import { Component } from '@angular/core';
import { LucideChevronDown } from '@lucide/angular';
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@/components/ui/collapsible/collapsible';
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
  selector: 'docs-timeline-details-demo',
  imports: [
    Collapsible,
    CollapsiblePanel,
    CollapsibleTrigger,
    LucideChevronDown,
    Timeline,
    TimelineConnector,
    TimelineDescription,
    TimelineItem,
    TimelineMarker,
    TimelineTime,
    TimelineTitle,
  ],
  template: `
    <div t0Timeline aria-label="Changelog" class="w-full max-w-sm">
      @for (release of releases; track release.title) {
        <div t0TimelineItem>
          <div t0TimelineMarker></div>
          <div t0TimelineConnector></div>
          <h3 t0TimelineTitle>{{ release.title }}</h3>
          <time t0TimelineTime [attr.datetime]="release.date">{{ release.time }}</time>
          <div t0TimelineDescription>{{ release.description }}</div>
          <div t0Collapsible class="mt-1">
            <button t0CollapsibleTrigger variant="outline" size="sm" class="group">
              Changes in {{ release.title }}
              <svg lucideChevronDown data-icon="inline-end" class="motion-effects group-data-open:rotate-180" />
            </button>
            <div t0CollapsiblePanel class="motion-collapse">
              <ul class="list-disc ps-4 pt-2 text-sm text-muted-foreground">
                @for (change of release.changes; track change) {
                  <li>{{ change }}</li>
                }
              </ul>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class TimelineDetailsDemo {
  protected readonly releases = [
    {
      title: 'Version 2.4',
      date: '2026-10-28',
      time: 'October 28',
      description: 'Faster search and uploads that resume.',
      changes: ['Search reads the contents of a file.', 'An upload resumes after the connection drops.'],
    },
    {
      title: 'Version 2.3',
      date: '2026-09-30',
      time: 'September 30',
      description: 'Shared links and a new sidebar.',
      changes: ['A shared link opens the folder it came from.', 'The sidebar collapses to icons.'],
    },
  ];
}
