import { Component } from '@angular/core';
import { LucideChevronDown } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@/components/ui/collapsible/collapsible';

@Component({
  selector: 'docs-card-expandable-demo',
  imports: [
    Button,
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
    Collapsible,
    CollapsiblePanel,
    CollapsibleTrigger,
    LucideChevronDown,
  ],
  template: `
    <div t0Collapsible class="w-full max-w-sm">
      <div t0Card class="gap-0">
        <div t0CardHeader>
          <div t0CardTitle>Order #4189</div>
          <div t0CardDescription>Arrives on Thursday</div>
          <div t0CardAction>
            <button t0CollapsibleTrigger variant="ghost" size="icon-sm" aria-label="Order details">
              <svg lucideChevronDown class="motion-morph group-aria-expanded/button:rotate-180" />
            </button>
          </div>
        </div>
        <div
          t0CollapsiblePanel
          class="motion-collapse data-ending-style:[transition-delay:calc(var(--motion-duration-instant)*var(--motion-speed)*var(--motion-movement)),0s]"
        >
          <div t0CardContent class="flex flex-col gap-4 pt-(--card-spacing)">
            <dl class="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
              @for (row of rows; track row.term) {
                <dt class="text-muted-foreground">{{ row.term }}</dt>
                <dd class="text-end">{{ row.value }}</dd>
              }
            </dl>
            <button t0Button variant="outline" class="w-full">Track the parcel</button>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class CardExpandableDemo {
  protected readonly rows = [
    { term: 'Items', value: '2 studio headphones' },
    { term: 'Address', value: '100 Market St, San Francisco' },
    { term: 'Total', value: '$398.00' },
  ];
}
