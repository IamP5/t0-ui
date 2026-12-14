import { Component, signal } from '@angular/core';
import { AnimatedCounter } from '@/components/ui/animated-counter/animated-counter';
import { Button } from '@/components/ui/button/button';

@Component({
  selector: 'docs-animated-counter-percent-demo',
  imports: [AnimatedCounter, Button],
  template: `
    <div class="flex flex-col items-center gap-4">
      <p class="text-sm text-muted-foreground">Sales against last week</p>
      <p t0AnimatedCounter [value]="changes[week()]!" [format]="format" class="text-4xl font-semibold tracking-tight"></p>
      <button t0Button variant="outline" size="sm" (action)="week.set((week() + 1) % changes.length)">Next week</button>
    </div>
  `,
})
export class AnimatedCounterPercentDemo {
  protected readonly changes = [0.124, 0.087, -0.032, 0, 1.05];
  protected readonly week = signal(0);
  protected readonly format: Intl.NumberFormatOptions = {
    style: 'percent',
    minimumFractionDigits: 1,
    signDisplay: 'exceptZero',
  };
}
