import { Component } from '@angular/core';
import { Gauge, GaugeLabel, GaugeValue } from '@/components/ui/gauge/gauge';

@Component({
  selector: 'docs-gauge-levels-demo',
  imports: [Gauge, GaugeLabel, GaugeValue],
  template: `
    <div class="flex flex-wrap items-center justify-center gap-8">
      @for (region of regions; track region.name) {
        <div t0Gauge [value]="region.latency" [max]="400" [low]="150" [high]="300" [optimum]="0" [format]="milliseconds">
          <span t0GaugeValue></span>
          <span t0GaugeLabel>{{ region.name }}</span>
        </div>
      }
    </div>
  `,
})
export class GaugeLevelsDemo {
  protected readonly milliseconds = { style: 'unit', unit: 'millisecond' } as const;
  protected readonly regions = [
    { name: 'Frankfurt', latency: 86 },
    { name: 'São Paulo', latency: 212 },
    { name: 'Sydney', latency: 340 },
  ];
}
