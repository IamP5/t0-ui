import { Component } from '@angular/core';
import { Meter, MeterLabel, MeterValue } from '@/components/ui/usage-meter/usage-meter';

@Component({
  selector: 'docs-usage-meter-battery-demo',
  imports: [Meter, MeterLabel, MeterValue],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-6">
      @for (device of devices; track device.name) {
        <div t0Meter [value]="device.charge" [low]="10" [high]="30" [optimum]="100">
          <span t0MeterLabel>{{ device.name }}</span>
          <span t0MeterValue></span>
        </div>
      }
    </div>
  `,
})
export class UsageMeterBatteryDemo {
  protected readonly devices = [
    { name: 'Headphones', charge: 74 },
    { name: 'Keyboard', charge: 22 },
    { name: 'Mouse', charge: 6 },
  ];
}
