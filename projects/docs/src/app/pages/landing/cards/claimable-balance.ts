import { Component } from '@angular/core';
import { Badge } from '../../../create/generated/ui/badge/badge';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../../../create/generated/ui/card/card';
import { Item, ItemContent } from '../../../create/generated/ui/item/item';
import { Separator } from '../../../create/generated/ui/separator/separator';

const NET_ROYALTIES = 1248.75;
const PROCESSING_FEE = 37.46;
const currency = (amount: number) => amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Upstream's app/(app)/(root)/cards/claimable-balance.tsx.
@Component({
  selector: 'docs-landing-claimable-balance',
  imports: [Badge, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Item, ItemContent, Separator],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardDescription>Claimable Balance</div>
        <div t0CardTitle class="text-4xl tabular-nums">\${{ total }}</div>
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
              <span class="text-sm font-medium tabular-nums">\${{ net }}</span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-sm text-muted-foreground">Processing Fee</span>
              <span class="text-sm font-medium tabular-nums">-\${{ fee }}</span>
            </div>
            <div t0Separator></div>
            <div class="flex items-center justify-between">
              <span class="text-sm text-muted-foreground">Total Ready to Claim</span>
              <span class="text-sm font-semibold tabular-nums">\${{ total }} USD</span>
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
export class LandingClaimableBalance {
  protected readonly net = currency(NET_ROYALTIES);
  protected readonly fee = currency(PROCESSING_FEE);
  protected readonly total = currency(NET_ROYALTIES - PROCESSING_FEE);
}
