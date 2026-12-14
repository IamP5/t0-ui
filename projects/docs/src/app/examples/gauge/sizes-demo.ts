import { Component } from '@angular/core';
import { Gauge, GaugeLabel, GaugeValue } from '@/components/ui/gauge/gauge';

@Component({
  selector: 'docs-gauge-sizes-demo',
  imports: [Gauge, GaugeLabel, GaugeValue],
  template: `
    <div class="flex flex-wrap items-center justify-center gap-8">
      <div t0Gauge size="sm" [value]="45" aria-label="Small">
        <span t0GaugeValue></span>
      </div>
      <div t0Gauge [value]="45">
        <span t0GaugeValue></span>
        <span t0GaugeLabel>Default</span>
      </div>
      <div t0Gauge size="lg" [value]="45">
        <span t0GaugeValue></span>
        <span t0GaugeLabel>Large</span>
      </div>
    </div>
  `,
})
export class GaugeSizesDemo {}
