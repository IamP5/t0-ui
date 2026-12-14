import { Component } from '@angular/core';
import { Meter, MeterLabel, MeterValue } from '@/components/ui/usage-meter/usage-meter';

@Component({
  selector: 'docs-usage-meter-demo',
  imports: [Meter, MeterLabel, MeterValue],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-6">
      @for (limit of limits; track limit.name) {
        <div t0Meter [value]="limit.used" [low]="75" [high]="90" [optimum]="0">
          <span t0MeterLabel>{{ limit.name }}</span>
          <span t0MeterValue></span>
        </div>
      }
    </div>
  `,
})
export class UsageMeterDemo {
  protected readonly limits = [
    { name: 'Workspace storage', used: 62 },
    { name: 'Build minutes', used: 84 },
    { name: 'Team seats', used: 96 },
  ];
}
