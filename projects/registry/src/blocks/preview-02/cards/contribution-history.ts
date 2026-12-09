import { Component, computed, inject } from '@angular/core';
import { Axis } from '@unovis/ts/components/axis';
import { GroupedBar } from '@unovis/ts/components/grouped-bar';
import { XYContainer } from '@unovis/ts/containers/xy-container';
import { PREVIEW_CONTEXT } from '@/blocks/preview-context';
import { Button } from '@/components/ui/button/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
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
import { Item, ItemContent, ItemDescription } from '@/components/ui/item/item';

interface Row {
  month: string;
  amount: number;
}

const chartData: Row[] = [
  { month: 'Dec', amount: 800 },
  { month: 'Jan', amount: 1100 },
  { month: 'Feb', amount: 900 },
  { month: 'Mar', amount: 1300 },
  { month: 'Apr', amount: 750 },
  { month: 'May', amount: 1400 },
];

const chartConfig = {
  amount: {
    label: 'Contribution',
    color: 'var(--chart-2)',
  },
} satisfies ChartConfig;

const color = 'var(--color-amount)';
const bands = chartBands(chartData.length);
const yTicks = chartTicks(0, Math.max(...chartData.map((row) => row.amount)));

@Component({
  selector: 't0-contribution-history',
  imports: [
    Button,
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
    ChartContainer,
    Item,
    ItemContent,
    ItemDescription,
  ],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Contribution History</div>
        <div t0CardDescription>Last 6 months of activity</div>
      </div>
      <div t0CardContent>
        <div
          t0ChartContainer
          [config]="config"
          [cursor]="false"
          [chart]="chart()"
          label="Contributions per month, Dec to May, bar chart"
          class="h-[200px] w-full"
        >
          <div class="sr-only">
            <table>
              <caption>
                Contributions per month, Dec to May
              </caption>
              <thead>
                <tr>
                  <th scope="col">Month</th>
                  <th scope="col">Contribution</th>
                </tr>
              </thead>
              <tbody>
                @for (row of data; track row.month) {
                  <tr>
                    <th scope="row">{{ row.month }}</th>
                    <td>{{ row.amount }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <div t0CardContent>
        <div class="grid w-full grid-cols-1 gap-3 md:grid-cols-2">
          <div t0Item variant="muted" class="flex-col items-stretch">
            <div t0ItemContent class="gap-1">
              <p t0ItemDescription class="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                Upcoming
              </p>
              <span class="font-heading text-lg font-semibold">May 25, 2024</span>
              <span class="text-sm text-muted-foreground">$1,000 scheduled</span>
            </div>
          </div>
          <div t0Item variant="muted" class="flex-col items-stretch">
            <div t0ItemContent class="gap-1">
              <p t0ItemDescription class="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                Auto-Save Plan
              </p>
              <span class="font-heading text-lg font-semibold">Accelerated</span>
              <span class="text-sm text-muted-foreground">Recurring weekly</span>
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
export class ContributionHistory {
  private readonly context = inject(PREVIEW_CONTEXT);

  protected readonly config = chartConfig;
  protected readonly data = chartData;

  protected readonly chart = computed<ChartFactory>(() => {
    const roundedCorners = this.context().rounded ? 6 : 0;
    return (element, chart) =>
      new XYContainer<Row>(
        element,
        {
          // Recharts gives the x axis 30px. Unovis gives it the tick padding and 20px.
          margin: { left: 0, right: 0, top: 8, bottom: 3.5 },
          xDomain: bands.xDomain,
          yDomain: [0, yTicks.at(-1)],
          components: [
            new GroupedBar<Row>({
              x: (_, index) => index,
              y: (row) => row.amount,
              color,
              roundedCorners,
              groupMaxWidth: 40,
              groupPadding: bands.groupPadding,
            }),
          ],
          xAxis: new Axis<Row>({
            type: 'x',
            gridLine: false,
            domainLine: false,
            tickLine: false,
            tickPadding: 6.5,
            numTicks: chartData.length,
            tickFormat: (index) => chartData[Number(index)]?.month ?? '',
          }),
          crosshair: new ChartCrosshair<Row>({
            getCircles: () => [],
            template: (row) =>
              chart.tooltipContent({
                hideLabel: true,
                class: 'min-w-40',
                payload: [{ dataKey: 'amount', name: 'amount', value: row.amount, color, payload: row }],
              }),
          }),
        },
        chartData,
      );
  });
}
