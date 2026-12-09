import { Component } from '@angular/core';
import { Axis } from '@unovis/ts/components/axis';
import { GroupedBar } from '@unovis/ts/components/grouped-bar';
import { XYContainer } from '@unovis/ts/containers/xy-container';
import { Badge } from '@/components/ui/badge/badge';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent, CardDescription, CardTitle } from '@/components/ui/card/card';
import {
  ChartContainer,
  ChartCrosshair,
  chartBands,
  chartTicks,
  type ChartConfig,
  type ChartFactory,
} from '@/components/ui/chart/chart';

interface Row {
  month: string;
  amount: number;
}

const activityData: Row[] = [
  { month: 'Jan', amount: 40 },
  { month: 'Feb', amount: 55 },
  { month: 'Mar', amount: 35 },
  { month: 'Apr', amount: 60 },
  { month: 'May', amount: 45 },
  { month: 'Jun', amount: 50 },
  { month: 'Jul', amount: 65 },
  { month: 'Aug', amount: 40 },
  { month: 'Sep', amount: 55 },
  { month: 'Oct', amount: 70 },
  { month: 'Nov', amount: 45 },
  { month: 'Dec', amount: 80 },
];

const chartConfig = {
  amount: {
    label: 'Activity',
    color: 'var(--chart-2)',
  },
} satisfies ChartConfig;

const color = 'var(--color-amount)';
const bands = chartBands(activityData.length);
const yTicks = chartTicks(0, Math.max(...activityData.map((row) => row.amount)));

const chart: ChartFactory = (element, context) =>
  new XYContainer<Row>(
    element,
    {
      // Recharts gives the x axis 30px. Unovis gives it the tick padding and 17.5px at this font size.
      margin: { top: 4, right: 0, bottom: 10.5, left: 0 },
      xDomain: bands.xDomain,
      yDomain: [0, yTicks.at(-1)],
      components: [
        new GroupedBar<Row>({
          x: (_, index) => index,
          y: (row) => row.amount,
          color,
          roundedCorners: 3,
          groupPadding: bands.groupPadding,
        }),
      ],
      xAxis: new Axis<Row>({
        type: 'x',
        gridLine: false,
        domainLine: false,
        tickLine: false,
        tickPadding: 2,
        numTicks: activityData.length,
        tickFormat: (index) => activityData[Number(index)]?.month.slice(0, 1) ?? '',
      }),
      crosshair: new ChartCrosshair<Row>({
        getCircles: () => [],
        template: (row) =>
          context.tooltipContent({
            hideLabel: true,
            payload: [{ dataKey: 'amount', name: 'amount', value: row.amount, color, payload: row }],
          }),
      }),
    },
    activityData,
  );

@Component({
  selector: 't0-card-overview',
  imports: [Badge, Button, Card, CardContent, CardDescription, CardTitle, ChartContainer],
  template: `
    <div class="grid grid-cols-2 gap-3">
      <div t0Card>
        <div t0CardContent>
          <div t0CardDescription>Card Balance</div>
          <div t0CardTitle class="text-2xl tabular-nums">US$12.94</div>
          <div t0CardDescription class="tabular-nums">US$11,337.06 Available</div>
        </div>
      </div>
      <div t0Card class="flex flex-col justify-between">
        <div t0CardContent class="flex flex-1 flex-col justify-between">
          <div class="flex flex-col gap-1">
            <div t0CardDescription>Payment Due</div>
            <div t0CardTitle class="text-2xl">1 Apr</div>
          </div>
          <button
            t0Button
            variant="outline"
            size="sm"
            class="mt-3 w-full"
            data-agent-confirm="Pays the card balance of US$12.94 before it is due on 1 Apr"
          >
            Pay Early
          </button>
        </div>
      </div>
      <div t0Card class="col-span-2">
        <div t0CardContent class="flex flex-col gap-2">
          <div class="flex items-center justify-between">
            <div t0CardDescription>Yearly Activity</div>
            <span t0Badge variant="secondary">+US$0.25 Daily Cash</span>
          </div>
          <div
            t0ChartContainer
            [config]="config"
            [cursor]="false"
            [chart]="chart"
            label="Card activity per month, Jan to Dec, bar chart"
            class="h-20 w-full [--vis-axis-tick-label-font-size:10px]"
          >
            <div class="sr-only">
              <table>
                <caption>
                  Card activity per month, Jan to Dec
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Month</th>
                    <th scope="col">Activity</th>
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
      </div>
    </div>
  `,
})
export class CardOverview {
  protected readonly config = chartConfig;
  protected readonly data = activityData;
  protected readonly chart = chart;
}
