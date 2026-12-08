import { Component, signal } from '@angular/core';
import { Progress } from '@/components/ui/progress/progress';
import { Slider } from '@/components/ui/slider/slider';

@Component({
  selector: 'docs-progress-controlled-demo',
  imports: [Progress, Slider],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-4">
      <div t0Progress [value]="value()" aria-label="Task progress" class="w-full"></div>
      <div t0Slider [value]="value()" (valueChange)="setValue($event)" aria-label="Set value" [min]="0" [max]="100" [step]="1"></div>
    </div>
  `,
})
export class ProgressControlledDemo {
  protected readonly value = signal(50);

  protected setValue(value: number | number[]): void {
    this.value.set(Array.isArray(value) ? value[0] : value);
  }
}
