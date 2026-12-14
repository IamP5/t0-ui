import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { CardExpandableDemo } from '../../../projects/docs/src/app/examples/card/expandable-demo';
import { CardHoverDemo } from '../../../projects/docs/src/app/examples/card/hover-demo';
import { CardMetricDemo } from '../../../projects/docs/src/app/examples/card/metric-demo';

@Component({
  selector: 'app-root',
  imports: [CardExpandableDemo, CardHoverDemo, CardMetricDemo],
  template: `
    <div class="flex flex-col gap-10 p-10">
      <div id="metric" class="order-last mt-[200vh]"><docs-card-metric-demo /></div>
      <docs-card-hover-demo id="hover" />
      <docs-card-expandable-demo id="expandable" />
    </div>
  `,
})
export class App {
  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
