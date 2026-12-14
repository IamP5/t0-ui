import { Component } from '@angular/core';
import { Countdown, CountdownSegment } from '@/components/ui/countdown/countdown';

const HOUR = 3_600_000;

@Component({
  selector: 'docs-countdown-separator-demo',
  imports: [Countdown, CountdownSegment],
  template: `
    <div t0Countdown dir="ltr" [to]="end" [now]="now" aria-label="Time left in the auction" class="gap-2 text-5xl">
      <div t0CountdownSegment unit="hours" [digits]="2"></div>
      <span aria-hidden="true" class="text-muted-foreground">:</span>
      <div t0CountdownSegment unit="minutes"></div>
      <span aria-hidden="true" class="text-muted-foreground">:</span>
      <div t0CountdownSegment unit="seconds"></div>
    </div>
  `,
})
export class CountdownSeparatorDemo {
  protected readonly now = Date.now();
  protected readonly end = this.now + 4.2 * HOUR;
}
