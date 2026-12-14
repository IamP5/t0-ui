import { Component, computed, signal } from '@angular/core';
import { AnimatedCounter } from '@/components/ui/animated-counter/animated-counter';
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@/components/ui/segmented-control/segmented-control';

@Component({
  selector: 'docs-animated-counter-currency-demo',
  imports: [AnimatedCounter, SegmentedControl, SegmentedControlIndicator, SegmentedControlItem],
  template: `
    <div class="flex flex-col items-center gap-6">
      <div t0SegmentedControl [(value)]="billing" aria-label="Billing">
        <span t0SegmentedControlIndicator></span>
        <button t0SegmentedControlItem value="monthly">Monthly</button>
        <button t0SegmentedControlItem value="yearly">Yearly</button>
      </div>
      <p aria-live="polite" class="text-sm text-muted-foreground">
        <span
          t0AnimatedCounter
          [value]="price()"
          [format]="{ style: 'currency', currency: 'USD' }"
          class="text-4xl font-semibold tracking-tight text-foreground"
        ></span>
        per month
      </p>
    </div>
  `,
})
export class AnimatedCounterCurrencyDemo {
  protected readonly billing = signal('monthly');
  protected readonly price = computed(() => (this.billing() === 'yearly' ? 9.5 : 12));
}
