import { Component } from '@angular/core';
import { AnimatedCounter } from '@/components/ui/animated-counter/animated-counter';
import { InView } from '@/lib/in-view';

@Component({
  selector: 'docs-animated-counter-in-view-demo',
  imports: [AnimatedCounter, InView],
  template: `
    <dl t0InView margin="0px" #view="t0InView" class="flex flex-wrap justify-center gap-10 text-center">
      @for (item of items; track item.label) {
        <div class="flex flex-col-reverse gap-1">
          <dt class="text-sm text-muted-foreground">{{ item.label }}</dt>
          <dd
            t0AnimatedCounter
            [value]="item.value"
            [format]="item.format"
            [start]="view.entered()"
            class="text-4xl font-semibold tracking-tight"
          ></dd>
        </div>
      }
    </dl>
  `,
})
export class AnimatedCounterInViewDemo {
  protected readonly items: readonly { label: string; value: number; format: Intl.NumberFormatOptions }[] = [
    { label: 'Requests a day', value: 48_250_000, format: { notation: 'compact', minimumFractionDigits: 1 } },
    { label: 'Uptime', value: 0.9998, format: { style: 'percent', minimumFractionDigits: 2 } },
    { label: 'Regions', value: 37, format: {} },
  ];
}
