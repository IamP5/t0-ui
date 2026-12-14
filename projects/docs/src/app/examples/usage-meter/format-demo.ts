import { Component } from '@angular/core';
import { Meter, MeterLabel, MeterValue } from '@/components/ui/usage-meter/usage-meter';

@Component({
  selector: 'docs-usage-meter-format-demo',
  imports: [Meter, MeterLabel, MeterValue],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-6">
      <div t0Meter [value]="120" [max]="250" [format]="gigabytes">
        <span t0MeterLabel>Storage</span>
        <span t0MeterValue></span>
      </div>
      <div t0Meter [value]="18" [max]="25" [format]="seats">
        <span t0MeterLabel>Team seats</span>
        <span t0MeterValue></span>
      </div>
    </div>
  `,
})
export class UsageMeterFormatDemo {
  protected readonly gigabytes = { style: 'unit', unit: 'gigabyte' } as const;
  protected readonly seats = (value: number) => value + ' of 25';
}
