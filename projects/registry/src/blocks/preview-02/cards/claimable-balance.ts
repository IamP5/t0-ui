import { Component } from '@angular/core';
import { Badge } from '@/components/ui/badge/badge';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Item, ItemContent } from '@/components/ui/item/item';
import { Separator } from '@/components/ui/separator/separator';

@Component({
  selector: 't0-claimable-balance',
  imports: [Badge, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Item, ItemContent, Separator],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardDescription>Claimable Balance</div>
        <div t0CardTitle class="text-5xl tabular-nums">$0.00</div>
        <span t0Badge variant="outline">
          <span class="size-2 rounded-full bg-yellow-500"></span>
          Pending Setup
        </span>
      </div>
      <div t0CardContent class="flex flex-1 flex-col justify-end">
        <div t0Item variant="muted" class="flex-col items-stretch">
          <div t0ItemContent class="gap-3">
            <div class="flex items-center justify-between">
              <span class="text-sm text-muted-foreground">Net Royalties</span>
              <span class="text-sm font-medium tabular-nums">$0.00</span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-sm text-muted-foreground">Processing Fee</span>
              <span class="text-sm font-medium tabular-nums">-$0.00</span>
            </div>
            <div t0Separator></div>
            <div class="flex items-center justify-between">
              <span class="text-sm text-muted-foreground">Total Ready to Claim</span>
              <span class="text-sm font-semibold tabular-nums">$0.00 USD</span>
            </div>
          </div>
        </div>
      </div>
      <div t0CardFooter>
        <div t0CardDescription>
          Once your bank is connected, balances over $10.00 are automatically eligible for monthly distribution on the
          15th of each month.
        </div>
      </div>
    </div>
  `,
})
export class ClaimableBalance {}
