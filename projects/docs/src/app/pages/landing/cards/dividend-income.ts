import { Component } from '@angular/core';
import { Button } from '../../../create/generated/ui/button/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '../../../create/generated/ui/card/card';
import { Item, ItemContent, ItemDescription, ItemGroup, ItemTitle } from '../../../create/generated/ui/item/item';
import { LandingIcon } from './icons';

const HOLDINGS = [
  { name: 'Vanguard', shares: '450 Shares', data: [380, 420, 390, 652] },
  { name: 'S&P 500 VOO', shares: '112 Shares', data: [180, 210, 320, 218] },
  { name: 'Apple AAPL', shares: '85 Shares', data: [60, 70, 120, 90] },
  { name: 'Realty Income', shares: '320 Shares', data: [240, 260, 280, 360] },
];

// Upstream's app/(app)/(root)/cards/dividend-income.tsx: the quarters of a holding are four bars drawn as elements.
@Component({
  selector: 'docs-landing-dividend-income',
  imports: [Button, Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle, Item, ItemContent, ItemDescription, ItemGroup, ItemTitle, LandingIcon],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Q2 Dividend Income</div>
        <div t0CardDescription>Quarterly dividend payouts across your portfolio holdings.</div>
        <div t0CardAction>
          <button t0Button variant="ghost" size="icon-sm" class="bg-muted" aria-label="Dismiss dividend income">
            <svg landingIcon="cancel-01" />
          </button>
        </div>
      </div>
      <div t0CardContent>
        <div t0ItemGroup>
          @for (holding of holdings; track holding.name) {
            <div t0Item role="listitem" variant="muted">
              <div t0ItemContent>
                <div t0ItemTitle>{{ holding.name }}</div>
                <p t0ItemDescription>{{ holding.shares }}</p>
              </div>
              <div class="hidden h-8 w-24 items-end gap-1 md:flex" role="img" [attr.aria-label]="holding.name + ' quarterly dividends'">
                @for (height of holding.heights; track $index) {
                  <div class="min-h-1 flex-1 rounded-t-sm bg-chart-2" [style.height.%]="height"></div>
                }
              </div>
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class LandingDividendIncome {
  protected readonly holdings = HOLDINGS.map((holding) => ({
    ...holding,
    heights: holding.data.map((value) => (value / Math.max(...holding.data)) * 100),
  }));
}
