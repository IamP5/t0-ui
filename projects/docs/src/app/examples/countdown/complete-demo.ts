import { Component, signal } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Countdown, CountdownSegment } from '@/components/ui/countdown/countdown';

@Component({
  selector: 'docs-countdown-complete-demo',
  imports: [Button, Countdown, CountdownSegment],
  template: `
    <div class="flex flex-col items-center gap-5">
      <div t0Countdown [to]="end()" [now]="now" (complete)="live.set(true)" aria-label="Time until the stream" class="text-5xl">
        <div t0CountdownSegment unit="minutes"></div>
        <div t0CountdownSegment unit="seconds"></div>
      </div>
      <p aria-live="polite" class="text-sm text-muted-foreground">{{ live() ? 'The stream is live.' : 'The stream starts soon.' }}</p>
      <button t0Button variant="outline" size="sm" (action)="restart()">Start at 10 seconds</button>
    </div>
  `,
})
export class CountdownCompleteDemo {
  protected readonly now = Date.now();
  protected readonly end = signal(this.now + 90_000);
  protected readonly live = signal(false);

  protected restart() {
    this.live.set(false);
    this.end.set(Date.now() + 10_000);
  }
}
