import { Component, computed, linkedSignal, signal } from '@angular/core';
import { AnimatedCounter } from '@/components/ui/animated-counter/animated-counter';
import { Sparkline } from '@/components/ui/sparkline/sparkline';

@Component({
  selector: 'docs-sparkline-scrub-demo',
  imports: [AnimatedCounter, Sparkline],
  template: `
    <div class="mx-auto flex w-full max-w-sm flex-col gap-3">
      <div class="flex items-baseline justify-between gap-4">
        <span
          t0AnimatedCounter
          [value]="spark.activeValue() ?? 0"
          [format]="usd"
          [direction]="direction()"
          class="text-3xl font-semibold tracking-tight"
        ></span>
        <span class="text-sm text-muted-foreground">{{ day() }}</span>
      </div>
      <span
        t0Sparkline
        #spark="t0Sparkline"
        interactive
        variant="area"
        label="Closing price"
        [data]="prices"
        [labels]="days"
        [format]="usd"
        [(activeIndex)]="index"
        class="h-20 w-full text-emerald-600 dark:text-emerald-400"
      ></span>
    </div>
  `,
})
export class SparklineScrubDemo {
  protected readonly usd: Intl.NumberFormatOptions = { style: 'currency', currency: 'USD' };
  protected readonly prices = [182.4, 185.1, 183.7, 188.2, 190.5, 187.9, 191.3, 194.8, 193.1, 196.4, 195.2, 199.7];
  protected readonly days = ['Jun 2', 'Jun 3', 'Jun 4', 'Jun 5', 'Jun 6', 'Jun 9', 'Jun 10', 'Jun 11', 'Jun 12', 'Jun 13', 'Jun 16', 'Jun 17'];
  protected readonly index = signal<number | null | undefined>(null);
  // The digits roll the way the cursor went, so a move to the left reads as going back.
  protected readonly direction = linkedSignal<number, 'up' | 'down'>({
    source: () => this.index() ?? this.prices.length - 1,
    computation: (now, before) => (before && now < before.source ? 'down' : 'up'),
  });
  protected readonly day = computed(() => (this.index() == null ? 'Today' : this.days[this.index()!]));
}
