import { Component, computed, inject } from '@angular/core';
import { LucideX } from '@lucide/angular';
import { GroupedBar } from '@unovis/ts/components/grouped-bar';
import { XYContainer } from '@unovis/ts/containers/xy-container';
import { PREVIEW_CONTEXT } from '@/blocks/preview-context';
import { Button } from '@/components/ui/button/button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card/card';
import {
  ChartContainer,
  ChartCrosshair,
  chartBands,
  chartTicks,
  type ChartConfig,
  type ChartFactory,
} from '@/components/ui/chart/chart';
import { Item, ItemContent, ItemDescription, ItemGroup, ItemTitle } from '@/components/ui/item/item';

interface Row {
  q: string;
  value: number;
}

interface Holding {
  name: string;
  shares: string;
  amount: string;
  data: Row[];
}

const HOLDINGS: Holding[] = [
  {
    name: 'Vanguard VIG',
    shares: '450 Shares',
    amount: '$1,842.10',
    data: [
      { q: 'Q1', value: 380 },
      { q: 'Q2', value: 420 },
      { q: 'Q3', value: 390 },
      { q: 'Q4', value: 652 },
    ],
  },
  {
    name: 'S&P 500 VOO',
    shares: '112 Shares',
    amount: '$928.40',
    data: [
      { q: 'Q1', value: 180 },
      { q: 'Q2', value: 210 },
      { q: 'Q3', value: 320 },
      { q: 'Q4', value: 218 },
    ],
  },
  {
    name: 'Apple AAPL',
    shares: '85 Shares',
    amount: '$340.00',
    data: [
      { q: 'Q1', value: 60 },
      { q: 'Q2', value: 70 },
      { q: 'Q3', value: 120 },
      { q: 'Q4', value: 90 },
    ],
  },
  {
    name: 'Realty Income',
    shares: '320 Shares',
    amount: '$1,139.50',
    data: [
      { q: 'Q1', value: 240 },
      { q: 'Q2', value: 260 },
      { q: 'Q3', value: 280 },
      { q: 'Q4', value: 360 },
    ],
  },
];

const miniChartConfig = {
  value: {
    label: 'Dividend',
    color: 'var(--chart-2)',
  },
} satisfies ChartConfig;

const color = 'var(--color-value)';

const miniChart =
  (data: Row[], roundedCorners: number): ChartFactory =>
  (element, chart) =>
    new XYContainer<Row>(
      element,
      {
        margin: { top: 0, right: 0, bottom: 0, left: 0 },
        xDomain: chartBands(data.length).xDomain,
        yDomain: [0, chartTicks(0, Math.max(...data.map((row) => row.value))).at(-1)],
        components: [
          new GroupedBar<Row>({
            x: (_, index) => index,
            y: (row) => row.value,
            color,
            roundedCorners,
            groupPadding: chartBands(data.length).groupPadding,
          }),
        ],
        crosshair: new ChartCrosshair<Row>({
          getCircles: () => [],
          template: (row) =>
            chart.tooltipContent({
              hideLabel: true,
              payload: [{ dataKey: 'value', name: 'value', value: row.value, color, payload: row }],
            }),
        }),
      },
      data,
    );

@Component({
  selector: 't0-dividend-income',
  imports: [
    Button,
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
    ChartContainer,
    Item,
    ItemContent,
    ItemDescription,
    ItemGroup,
    ItemTitle,
    LucideX,
  ],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Q2 Dividend Income</div>
        <div t0CardDescription>Quarterly dividend payouts across your portfolio holdings.</div>
        <div t0CardAction>
          <button t0Button variant="ghost" size="icon-sm" class="bg-muted" aria-label="Close dividend income">
            <svg lucideX />
          </button>
        </div>
      </div>
      <div t0CardContent>
        <div t0ItemGroup>
          @for (holding of holdings; track holding.name) {
            <div t0Item variant="muted">
              <div t0ItemContent>
                <div t0ItemTitle>{{ holding.name }}</div>
                <p t0ItemDescription>{{ holding.shares }}</p>
              </div>
              <div
                t0ChartContainer
                [config]="config"
                [cursor]="false"
                [chart]="charts()[$index]"
                [label]="holding.name + ' dividend per quarter, Q1 to Q4, bar chart'"
                class="hidden h-8 w-24 md:block"
              >
                <div class="sr-only">
                  <table>
                    <caption>{{ holding.name }} dividend per quarter, Q1 to Q4</caption>
                    <thead>
                      <tr>
                        <th scope="col">Quarter</th>
                        <th scope="col">Dividend</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (row of holding.data; track row.q) {
                        <tr>
                          <th scope="row">{{ row.q }}</th>
                          <td>{{ row.value }}</td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              </div>
              <span class="hidden text-sm font-semibold tabular-nums md:block">{{ holding.amount }}</span>
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class DividendIncome {
  private readonly context = inject(PREVIEW_CONTEXT);

  protected readonly config = miniChartConfig;
  protected readonly holdings = HOLDINGS;

  protected readonly charts = computed(() => {
    const roundedCorners = this.context().rounded ? 3 : 0;
    return HOLDINGS.map((holding) => miniChart(holding.data, roundedCorners));
  });
}
