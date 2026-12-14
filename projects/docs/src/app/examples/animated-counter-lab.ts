import { Component, computed, signal } from '@angular/core';
import { AnimatedCounter } from '@/components/ui/animated-counter/animated-counter';
import { Button } from '@/components/ui/button/button';

const VALUES = [999, 1000, 1234.5, -1234.5, 0.5, 98_765_432, 19, 20];

@Component({
  selector: 'docs-animated-counter-lab',
  imports: [AnimatedCounter, Button],
  template: `
    <div class="flex flex-col items-start gap-6 text-sm">
      <div class="flex gap-2">
        <button t0Button variant="secondary" (action)="step.set(step() + 1)">Next value</button>
        <button t0Button variant="outline" (action)="roll()">Roll from zero</button>
      </div>

      <div class="flex flex-wrap items-baseline gap-6">
        <span t0AnimatedCounter [value]="value()" [start]="start()" class="text-xs"></span>
        <span t0AnimatedCounter [value]="value()" [start]="start()" class="text-base"></span>
        <span t0AnimatedCounter [value]="value()" [start]="start()" class="text-3xl leading-none font-semibold"></span>
        <span t0AnimatedCounter [value]="value()" [start]="start()" class="font-heading text-6xl leading-none font-semibold"></span>
        <span t0AnimatedCounter [value]="value()" [start]="start()" class="font-mono text-3xl"></span>
      </div>

      <dl class="grid grid-cols-[auto_1fr] items-baseline gap-x-6 gap-y-2">
        @for (item of formats; track item.name) {
          <dt class="text-muted-foreground">{{ item.name }}</dt>
          <dd t0AnimatedCounter [value]="value()" [format]="item.format" [locale]="item.locale" [start]="start()" class="text-2xl font-medium"></dd>
        }
      </dl>

      <p>
        The total of the order is
        <span t0AnimatedCounter [value]="value()" [format]="formats[0]!.format" class="font-medium"></span>, with tax.
      </p>
    </div>
  `,
})
export class AnimatedCounterLab {
  protected readonly formats: readonly { name: string; locale: string; format: Intl.NumberFormatOptions }[] = [
    { name: 'Dollars', locale: 'en-US', format: { style: 'currency', currency: 'USD' } },
    { name: 'Dollars in books', locale: 'en-US', format: { style: 'currency', currency: 'USD', currencySign: 'accounting' } },
    { name: 'Euro', locale: 'de-DE', format: { style: 'currency', currency: 'EUR' } },
    { name: 'Compact', locale: 'en-US', format: { notation: 'compact' } },
    { name: 'Unit', locale: 'en-US', format: { style: 'unit', unit: 'kilometer-per-hour' } },
    { name: 'Egyptian pounds', locale: 'ar-EG', format: { style: 'currency', currency: 'EGP' } },
    { name: 'Shekel', locale: 'he-IL', format: { style: 'currency', currency: 'ILS' } },
    { name: 'Hindi digits', locale: 'hi-IN-u-nu-deva', format: {} },
  ];
  protected readonly step = signal(0);
  protected readonly value = computed(() => VALUES[this.step() % VALUES.length]!);
  protected readonly start = signal(true);

  protected roll() {
    this.start.set(false);
    setTimeout(() => this.start.set(true));
  }
}
