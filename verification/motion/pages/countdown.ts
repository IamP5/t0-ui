import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Countdown, CountdownSegment } from '@/components/ui/countdown/countdown';

@Component({
  selector: 'app-root',
  imports: [Countdown, CountdownSegment],
  template: `
    <div class="flex flex-col items-start gap-6 p-10">
      <div id="countdown" t0Countdown [to]="to()" (complete)="done.set(done() + 1)" aria-label="Launch">
        <div t0CountdownSegment unit="minutes"></div>
        <div id="seconds" t0CountdownSegment unit="seconds"></div>
      </div>
      <div id="one" t0Countdown [to]="one()" aria-label="Plural">
        <div t0CountdownSegment unit="minutes"></div>
        <div t0CountdownSegment unit="seconds"></div>
      </div>
      <div id="dashes" t0Countdown to="soon" aria-label="Unknown">
        <div t0CountdownSegment unit="minutes"></div>
        <div t0CountdownSegment unit="seconds"></div>
      </div>
    </div>
  `,
})
export class App {
  readonly to = signal(Date.now() + 90_000);
  readonly one = signal(Date.now() + 62_000);
  readonly done = signal(0);

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
