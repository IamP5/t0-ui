import { Component } from '@angular/core';
import { Gauge, GaugeLabel, GaugeValue } from '@/components/ui/gauge/gauge';

@Component({
  selector: 'docs-gauge-shapes-demo',
  imports: [Gauge, GaugeLabel, GaugeValue],
  template: `
    <div class="flex flex-wrap items-center justify-center gap-8">
      <div t0Gauge [value]="72">
        <span t0GaugeValue></span>
        <span t0GaugeLabel>Arc</span>
      </div>
      <div t0Gauge shape="half" [value]="72">
        <span t0GaugeValue></span>
        <span t0GaugeLabel>Half</span>
      </div>
      <div t0Gauge shape="ring" [value]="72">
        <span t0GaugeValue></span>
        <span t0GaugeLabel>Ring</span>
      </div>
    </div>
  `,
})
export class GaugeShapesDemo {}
