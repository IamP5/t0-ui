import { Component } from '@angular/core';
import { Meter, MeterLabel, MeterValue } from '@/components/ui/usage-meter/usage-meter';

@Component({
  selector: 'docs-usage-meter-levels-demo',
  imports: [Meter, MeterLabel, MeterValue],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-6">
      @for (project of projects; track project.name) {
        <div t0Meter [value]="project.used" [low]="75" [high]="90" [optimum]="0">
          <span t0MeterLabel>{{ project.name }}</span>
          <span t0MeterValue></span>
        </div>
      }
    </div>
  `,
})
export class UsageMeterLevelsDemo {
  protected readonly projects = [
    { name: 'Website', used: 48 },
    { name: 'Mobile app', used: 82 },
    { name: 'Video archive', used: 96 },
  ];
}
