import { Component } from '@angular/core';
import { Gauge, GaugeLabel, GaugeValue } from '@/components/ui/gauge/gauge';

@Component({
  selector: 'docs-gauge-demo',
  imports: [Gauge, GaugeLabel, GaugeValue],
  template: `
    <div t0Gauge [value]="64">
      <span t0GaugeValue></span>
      <span t0GaugeLabel>CPU load</span>
    </div>
  `,
})
export class GaugeDemo {}
