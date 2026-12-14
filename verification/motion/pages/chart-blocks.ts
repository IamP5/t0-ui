import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { ChartSlope01 } from '../../../projects/registry/src/blocks/chart-slope-01/index';
import { ChartWaffle01 } from '../../../projects/registry/src/blocks/chart-waffle-01/index';
import { Stats01 } from '../../../projects/registry/src/blocks/stats-01/index';

// Each block is as high as the window, and starts under the screen. A test that wants all three on the screen at load sets `atTop`.
@Component({
  selector: 'app-root',
  imports: [ChartSlope01, ChartWaffle01, Stats01],
  template: `
    @if (!atTop) {
      <div style="height: 150vh"></div>
    }
    <t0-chart-waffle-01 id="waffle" [style.min-height]="atTop ? '0' : null" />
    <t0-chart-slope-01 id="slope" [style.min-height]="atTop ? '0' : null" />
    <t0-stats-01 id="stats" [style.min-height]="atTop ? '0' : null" />
  `,
})
export class App {
  protected readonly atTop = 'atTop' in globalThis;

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
