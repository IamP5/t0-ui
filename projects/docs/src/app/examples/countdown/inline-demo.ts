import { Component } from '@angular/core';
import { Badge } from '@/components/ui/badge/badge';
import { Countdown, CountdownSegment } from '@/components/ui/countdown/countdown';

const HOUR = 3_600_000;

@Component({
  selector: 'docs-countdown-inline-demo',
  imports: [Badge, Countdown, CountdownSegment],
  template: `
    <div class="flex flex-col items-center gap-4 text-sm">
      <p>
        The sale ends in
        <span t0Countdown variant="inline" [to]="end" [now]="now" aria-label="Time until the sale ends">
          <span t0CountdownSegment unit="days"></span>
          <span t0CountdownSegment unit="hours"></span>
          <span t0CountdownSegment unit="minutes"></span>
        </span>
      </p>
      <span t0Badge variant="secondary">
        Next deploy
        <span t0Countdown variant="inline" [to]="deploy" [now]="now" aria-label="Time until the next deploy" class="gap-1">
          <span t0CountdownSegment unit="minutes"></span>
          <span t0CountdownSegment unit="seconds"></span>
        </span>
      </span>
    </div>
  `,
})
export class CountdownInlineDemo {
  protected readonly now = Date.now();
  protected readonly end = this.now + 52.4 * HOUR;
  protected readonly deploy = this.now + 0.21 * HOUR;
}
