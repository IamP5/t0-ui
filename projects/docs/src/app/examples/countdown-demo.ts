import { Component } from '@angular/core';
import { Countdown, CountdownSegment } from '@/components/ui/countdown/countdown';

const DAY = 86_400_000;

@Component({
  selector: 'docs-countdown-demo',
  imports: [Countdown, CountdownSegment],
  template: `
    <div class="flex flex-col items-center gap-4">
      <p class="text-sm text-muted-foreground">The conference starts in</p>
      <div t0Countdown [to]="start" [now]="now" aria-label="Time until the conference">
        <div t0CountdownSegment unit="days"></div>
        <div t0CountdownSegment unit="hours"></div>
        <div t0CountdownSegment unit="minutes"></div>
        <div t0CountdownSegment unit="seconds"></div>
      </div>
    </div>
  `,
})
export class CountdownDemo {
  protected readonly now = Date.now();
  protected readonly start = this.now + 12.34 * DAY;
}
