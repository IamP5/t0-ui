import { Component, signal } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Meter, MeterLabel, MeterValue } from '@/components/ui/usage-meter/usage-meter';

@Component({
  selector: 'docs-usage-meter-status-demo',
  imports: [Button, Meter, MeterLabel, MeterValue],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-4">
      <div t0Meter #meter="t0Meter" [value]="used()" [max]="50" [low]="35" [high]="45" [optimum]="0" [format]="gigabytes">
        <span t0MeterLabel>Backups</span>
        <span t0MeterValue></span>
      </div>
      <p class="text-sm text-muted-foreground" role="status">{{ messages[meter.level()] }}</p>
      <div class="flex gap-2">
        <button t0Button variant="outline" size="sm" [disabled]="used() === 50" (click)="used.set(used() + 10)">Add a backup</button>
        <button t0Button variant="outline" size="sm" [disabled]="used() === 0" (click)="used.set(used() - 10)">Delete a backup</button>
      </div>
    </div>
  `,
})
export class UsageMeterStatusDemo {
  protected readonly used = signal(30);
  protected readonly gigabytes = { style: 'unit', unit: 'gigabyte' } as const;
  protected readonly messages = {
    good: 'There is room for more backups.',
    warning: 'The space is almost full.',
    critical: 'The space is full. Delete a backup to make a new one.',
  };
}
