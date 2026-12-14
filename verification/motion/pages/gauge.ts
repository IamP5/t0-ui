import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Gauge, GaugeLabel, GaugeValue } from '@/components/ui/gauge/gauge';
import { CountUp } from '@/lib/text';

@Component({
  selector: 'app-root',
  imports: [CountUp, Gauge, GaugeLabel, GaugeValue],
  template: `
    <div class="flex flex-wrap gap-8 p-10">
      <div id="top" t0Gauge [value]="load()" [low]="50" [high]="90" [optimum]="0">
        <span t0GaugeValue></span>
        <span t0GaugeLabel>Load</span>
      </div>
      <div t0Gauge #seen="t0Gauge" [value]="load()" [format]="{ style: 'decimal' }" aria-label="Seen">
        <span t0GaugeValue><span id="count-seen" t0CountUp [value]="load()" [start]="!seen.pending()"></span></span>
      </div>
      <div id="own" t0Gauge [value]="95" [low]="50" [high]="90" [optimum]="0" aria-label="Own color" class="[&_[data-slot=gauge-indicator]]:stroke-chart-2"></div>
      @for (shape of shapes; track shape) {
        @for (value of [0, 50, 100]; track value) {
          <div [id]="shape + value" t0Gauge [shape]="shape" [value]="value" [attr.aria-label]="shape + value"></div>
        }
      }
    </div>
    <div t0Gauge id="words" [value]="50" class="m-10">
      <span t0GaugeValue></span>
      <span id="label" t0GaugeLabel>Requests answered from the cache</span>
    </div>
    <div [hidden]="!shown()">
      <div id="panel" t0Gauge #panel="t0Gauge" [value]="80" [format]="{ style: 'decimal' }" aria-label="Panel">
        <span t0GaugeValue><span id="count-panel" t0CountUp [value]="80" [start]="!panel.pending()"></span></span>
      </div>
    </div>
    @if (late()) {
      <div id="late" t0Gauge #later="t0Gauge" [value]="80" [format]="{ style: 'decimal' }" aria-label="Late">
        <span t0GaugeValue><span id="count-late" t0CountUp [value]="80" [start]="!later.pending()"></span></span>
      </div>
    }
    <div class="h-[200vh]"></div>
    <div id="below" t0Gauge #gauge="t0Gauge" [value]="80" [format]="{ style: 'decimal' }" aria-label="Score">
      <span id="value" t0GaugeValue><span id="count" t0CountUp [value]="80" [start]="!gauge.pending()"></span></span>
    </div>
    <div class="h-[50vh]"></div>
  `,
})
export class App {
  readonly load = signal(20);
  readonly shown = signal(false);
  readonly late = signal(false);
  readonly shapes = ['arc', 'half', 'ring'] as const;

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
