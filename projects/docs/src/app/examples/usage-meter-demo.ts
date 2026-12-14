import { Component } from '@angular/core';
import { Meter, MeterLabel, MeterValue } from '@/components/ui/usage-meter/usage-meter';

@Component({
  selector: 'docs-usage-meter-demo',
  imports: [Meter, MeterLabel, MeterValue],
  template: `
    <div t0Meter [value]="62" [low]="75" [high]="90" [optimum]="0" class="w-full max-w-sm">
      <span t0MeterLabel>Workspace storage</span>
      <span t0MeterValue></span>
    </div>
  `,
})
export class UsageMeterDemo {}
