import { Component } from '@angular/core';
import { Button } from '../../../create/generated/ui/button/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../../../create/generated/ui/card/card';
import { Item, ItemContent, ItemDescription } from '../../../create/generated/ui/item/item';

const DATA = [
  { month: 'Dec', amount: 800 },
  { month: 'Jan', amount: 1100 },
  { month: 'Feb', amount: 900 },
  { month: 'Mar', amount: 1300 },
  { month: 'Apr', amount: 750 },
];
const MAX = Math.max(...DATA.map((item) => item.amount));

// Upstream's app/(app)/(root)/cards/contribution-history.tsx: five bars drawn as elements, one chart color each.
// The two values are upstream's `text-base`, written as its size and line height: the new-york-v4
// stylesheet writes every class of the pages folder again after its own rules (scripts/style-layer.ts,
// `reasserted`), and `text-base` written again would beat the `md:text-sm` of the inputs of its blocks.
@Component({
  selector: 'docs-landing-contribution-history',
  imports: [Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Item, ItemContent, ItemDescription],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Contribution History</div>
        <div t0CardDescription>Last 6 months of activity</div>
      </div>
      <div t0CardContent>
        <div class="flex h-[200px] w-full items-end gap-3" role="img" aria-label="Last 6 months of contribution activity">
          @for (item of data; track item.month) {
            <div class="flex h-full flex-1 flex-col justify-end gap-2">
              <div
                [attr.data-index]="$index"
                class="min-h-2 rounded-lg data-[index=0]:bg-chart-1 data-[index=1]:bg-chart-2 data-[index=2]:bg-chart-3 data-[index=3]:bg-chart-4 data-[index=4]:bg-chart-5"
                [style.height.%]="item.height"
              ></div>
              <span class="text-center text-xs text-muted-foreground">{{ item.month }}</span>
            </div>
          }
        </div>
      </div>
      <div t0CardContent>
        <div class="grid w-full grid-cols-1 gap-3 xl:grid-cols-2">
          <div t0Item variant="muted" class="flex-col items-stretch">
            <div t0ItemContent class="gap-1">
              <p t0ItemDescription class="text-xs font-medium tracking-wider text-muted-foreground uppercase">Upcoming</p>
              <span class="font-heading text-[1rem]/6 font-semibold">May 2024</span>
              <span class="text-sm text-muted-foreground">Scheduled</span>
            </div>
          </div>
          <div t0Item variant="muted" class="hidden flex-col items-stretch xl:flex">
            <div t0ItemContent class="gap-1">
              <p t0ItemDescription class="text-xs font-medium tracking-wider text-muted-foreground uppercase">Savings Plan</p>
              <span class="font-heading text-[1rem]/6 font-semibold">Accelerated</span>
              <span class="text-sm text-muted-foreground">Recurring</span>
            </div>
          </div>
        </div>
      </div>
      <div t0CardFooter>
        <button t0Button class="w-full">View Full Report</button>
      </div>
    </div>
  `,
})
export class LandingContributionHistory {
  protected readonly data = DATA.map((item) => ({ ...item, height: (item.amount / MAX) * 100 }));
}
