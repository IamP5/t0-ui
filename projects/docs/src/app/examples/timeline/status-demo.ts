import { Component, computed, signal } from '@angular/core';
import { LucideCheck, LucideDynamicIcon, LucideHouse, LucidePackage, LucideReceipt, LucideTruck } from '@lucide/angular';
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

const STEPS = [
  { title: 'Order placed', icon: LucideReceipt, date: '2026-11-01', time: 'Nov 1' },
  { title: 'Packed', icon: LucidePackage, date: '2026-11-02', time: 'Nov 2' },
  { title: 'Shipped', icon: LucideTruck, date: '2026-11-03', time: 'Nov 3' },
  { title: 'Delivered', icon: LucideHouse, date: '2026-11-05', time: 'Nov 5' },
];
const STATUS = { complete: 'Done', current: 'In progress', upcoming: 'Not started' } as const;

@Component({
  selector: 'docs-timeline-status-demo',
  imports: [
    Button,
    LucideDynamicIcon,
    Timeline,
    TimelineConnector,
    TimelineDescription,
    TimelineItem,
    TimelineMarker,
    TimelineTime,
    TimelineTitle,
  ],
  template: `
    <div class="flex w-full max-w-xs flex-col items-start gap-6">
      <div t0Timeline variant="icon" aria-label="Order status">
        @for (step of steps(); track step.title) {
          <div t0TimelineItem [status]="step.status">
            <div t0TimelineMarker>
              <svg [lucideIcon]="step.icon"></svg>
            </div>
            <div t0TimelineConnector></div>
            <div t0TimelineTitle>{{ step.title }}</div>
            <time t0TimelineTime [attr.datetime]="step.date">{{ step.time }}</time>
            <div t0TimelineDescription>{{ step.text }}</div>
          </div>
        }
      </div>
      <button t0Button variant="outline" (action)="next()">{{ at() < 4 ? 'Next step' : 'Start over' }}</button>
    </div>
  `,
})
export class TimelineStatusDemo {
  protected readonly at = signal(2);
  protected readonly steps = computed(() =>
    STEPS.map((step, index) => {
      const status = index < this.at() ? 'complete' : index === this.at() ? 'current' : 'upcoming';
      return { ...step, status, icon: status === 'complete' ? LucideCheck : step.icon, text: STATUS[status] } as const;
    }),
  );

  protected next() {
    this.at.update((at) => (at < STEPS.length ? at + 1 : 0));
  }
}
