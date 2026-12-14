import { Component, signal } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Countdown, CountdownSegment, type CountdownUnit } from '@/components/ui/countdown/countdown';

const UNITS: readonly (readonly CountdownUnit[])[] = [
  ['days', 'hours', 'minutes', 'seconds'],
  ['hours', 'minutes', 'seconds'],
  ['days', 'minutes'],
  ['days'],
];

@Component({
  selector: 'docs-countdown-lab',
  imports: [Button, Countdown, CountdownSegment],
  template: `
    <div class="flex flex-col items-start gap-6">
      <div class="flex gap-2">
        <button t0Button variant="secondary" (action)="to.set(next(2))">End in two seconds</button>
        <button t0Button variant="outline" (action)="to.set(next(3602))">End in an hour</button>
      </div>
      @for (units of sets; track $index) {
        <div t0Countdown announce [to]="to()" [now]="now" [attr.aria-label]="'Time left in ' + units.join(' and ')">
          @for (unit of units; track unit) {
            <div t0CountdownSegment [unit]="unit"></div>
          }
        </div>
      }
      <div t0Countdown [to]="to()" aria-label="Time left in German" locale="de-DE" class="text-6xl">
        <div t0CountdownSegment unit="days"></div>
        <div t0CountdownSegment unit="hours">Std.</div>
      </div>
      <div t0Countdown [to]="to()" aria-label="Time left in Hindi digits" locale="hi-IN-u-nu-deva">
        <div t0CountdownSegment unit="days"></div>
        <div t0CountdownSegment unit="hours"></div>
      </div>
      <div t0Countdown variant="inline" [to]="to()" [now]="now" aria-label="Time left on one line" class="text-sm">
        <span t0CountdownSegment unit="days"></span>
        <span t0CountdownSegment unit="hours"></span>
        <span t0CountdownSegment unit="minutes"></span>
        <span t0CountdownSegment unit="seconds"></span>
      </div>
      <div t0Countdown to="not a date" aria-label="Time left to no date">
        <div t0CountdownSegment unit="days"></div>
        <div t0CountdownSegment unit="hours"></div>
      </div>
    </div>
  `,
})
export class CountdownLab {
  protected readonly sets = UNITS;
  protected readonly now = Date.now();
  protected readonly to = signal(this.next(100 * 86_400));

  protected next(seconds: number) {
    return Date.now() + seconds * 1000;
  }
}
