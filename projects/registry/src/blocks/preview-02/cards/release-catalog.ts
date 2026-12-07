import { Component } from '@angular/core';
import { LucideSearch } from '@lucide/angular';
import { Badge } from '@/components/ui/badge/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card/card';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group/input-group';
import { Item, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from '@/components/ui/item/item';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group/toggle-group';

const HOLDINGS = [
  { ticker: 'VOO', name: 'Vanguard S&P 500 ETF', type: 'ETF', added: 'Jan 2021', shares: '112', value: '$48,230.40' },
  { ticker: 'VIG', name: 'Vanguard Dividend Appreciation', type: 'ETF', added: 'Mar 2022', shares: '450', value: '$26,033.79' },
  { ticker: 'AAPL', name: 'Apple Inc.', type: 'Stock', added: 'Nov 2020', shares: '85', value: '$18,488.90' },
  { ticker: 'O', name: 'Realty Income Corp', type: 'REIT', added: 'Jun 2023', shares: '320', value: '$15,136.59' },
];

@Component({
  selector: 't0-release-catalog',
  imports: [
    Badge,
    Card,
    CardContent,
    CardHeader,
    InputGroup,
    InputGroupAddon,
    InputGroupInput,
    Item,
    ItemContent,
    ItemDescription,
    ItemGroup,
    ItemMedia,
    ItemTitle,
    LucideSearch,
    ToggleGroup,
    ToggleGroupItem,
  ],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div class="flex items-center justify-between gap-3">
          <div t0InputGroup class="max-w-sm">
            <div t0InputGroupAddon><svg lucideSearch /></div>
            <input t0InputGroupInput aria-label="Search holdings" placeholder="Search holdings or tickers..." />
          </div>
          <div t0ToggleGroup variant="outline" [spacing]="1" aria-label="Holding type" [defaultValue]="['etfs']">
            <button t0ToggleGroupItem value="stocks">Stocks</button>
            <button t0ToggleGroupItem value="etfs">ETFs</button>
            <button t0ToggleGroupItem value="reits">REITs</button>
          </div>
        </div>
      </div>
      <div t0CardContent>
        <div t0ItemGroup>
          @for (holding of holdings; track holding.ticker) {
            <div t0Item variant="muted" role="listitem">
              <div t0ItemMedia>
                <div class="flex size-12 items-center justify-center rounded-lg border text-sm font-semibold">
                  {{ holding.ticker }}
                </div>
              </div>
              <div t0ItemContent>
                <div t0ItemTitle>{{ holding.name }}</div>
                <p t0ItemDescription class="text-xs tracking-wider uppercase">{{ holding.shares }} Shares · {{ holding.added }}</p>
              </div>
              <div class="flex shrink-0 items-center gap-6">
                <span t0Badge variant="outline">{{ holding.type }}</span>
                <div class="flex flex-col items-end gap-0.5">
                  <span class="text-xs tracking-wider text-muted-foreground uppercase">Value</span>
                  <span class="font-medium tabular-nums">{{ holding.value }}</span>
                </div>
              </div>
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class ReleaseCatalog {
  protected readonly holdings = HOLDINGS;
}
