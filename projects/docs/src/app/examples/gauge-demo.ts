import { Component } from '@angular/core';
import { Gauge, GaugeLabel, GaugeValue } from '@/components/ui/gauge/gauge';

@Component({
  selector: 'docs-gauge-demo',
  imports: [Gauge, GaugeLabel, GaugeValue],
  template: `
    <div class="flex flex-wrap items-center justify-center gap-8">
      @for (reading of readings; track reading.name) {
        <div t0Gauge [value]="reading.load" [low]="75" [high]="90" [optimum]="0">
          <span t0GaugeValue></span>
          <span t0GaugeLabel>{{ reading.name }}</span>
        </div>
      }
    </div>
  `,
})
export class GaugeDemo {
  protected readonly readings = [
    { name: 'CPU load', load: 64 },
    { name: 'Memory', load: 82 },
    { name: 'Disk', load: 96 },
  ];
}
