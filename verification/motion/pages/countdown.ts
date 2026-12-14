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
      <div id="dashes" t0Countdown to="soon" aria-label="Unknown">
        <div t0CountdownSegment unit="minutes"></div>
        <div t0CountdownSegment unit="seconds"></div>
      </div>
      @for (size of sizes; track size) {
        <div class="size" [style.font-size.px]="size">
          <span t0Countdown variant="inline" to="2000-01-01" aria-label="Over" class="leading-[1.45]">
            <span t0CountdownSegment unit="hours" [digits]="6"></span>
          </span>
        </div>
      }
    </div>
  `,
})
export class App {
  readonly to = signal(Date.now() + 90_000);
  readonly done = signal(0);
  readonly sizes = [10, 11, 12, 13, 14, 15, 16] as const;

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
