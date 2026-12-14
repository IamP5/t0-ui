import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Meter, MeterLabel, MeterValue } from '@/components/ui/usage-meter/usage-meter';

@Component({
  selector: 'app-root',
  imports: [Meter, MeterLabel, MeterValue],
  template: `
    <div class="flex flex-col gap-8 p-10">
      <div t0Meter id="storage" [value]="used()" [low]="50" [high]="90" [optimum]="0">
        <span t0MeterLabel>Storage</span>
        <span t0MeterValue></span>
      </div>
      <div id="critical" t0Meter [value]="95" [low]="50" [high]="90" [optimum]="0" aria-label="Critical"></div>
    </div>
  `,
})
export class App {
  readonly used = signal(20);

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
