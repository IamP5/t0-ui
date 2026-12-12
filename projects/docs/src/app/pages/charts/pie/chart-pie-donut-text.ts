import { Component } from '@angular/core';
import { LucideTrendingUp } from '@lucide/angular';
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
  type ChartConfig,
  type ChartFactory,
} from '@/components/ui/chart/chart';
import { chartPie } from './pie';

interface Row {
  browser: 'chrome' | 'safari' | 'firefox' | 'edge' | 'other';
  visitors: number;
  fill: string;
}

const chartData: Row[] = [
  { browser: 'chrome', visitors: 275, fill: 'var(--color-chrome)' },
  { browser: 'safari', visitors: 200, fill: 'var(--color-safari)' },
  { browser: 'firefox', visitors: 287, fill: 'var(--color-firefox)' },
  { browser: 'edge', visitors: 173, fill: 'var(--color-edge)' },
  { browser: 'other', visitors: 190, fill: 'var(--color-other)' },
];

const chartConfig = {
  visitors: {
    label: 'Visitors',
  },
  chrome: {
    label: 'Chrome',
    color: 'var(--chart-1)',
  },
  safari: {
    label: 'Safari',
    color: 'var(--chart-2)',
  },
  firefox: {
    label: 'Firefox',
    color: 'var(--chart-3)',
  },
  edge: {
    label: 'Edge',
    color: 'var(--chart-4)',
  },
  other: {
    label: 'Other',
    color: 'var(--chart-5)',
  },
} satisfies ChartConfig;

const totalVisitors = chartData.reduce((acc, curr) => acc + curr.visitors, 0);

const chart: ChartFactory = (element, context) =>
  chartPie<Row>(element, {
    data: chartData,
    value: (row) => row.visitors,
    innerRadius: 60,
    center: { value: totalVisitors.toLocaleString(), label: 'Visitors' },
    tooltip: (row) =>
      context.tooltipContent({
        hideLabel: true,
        payload: [{ name: row.browser, dataKey: 'visitors', value: row.visitors, payload: row }],
      }),
  });

@Component({
  selector: 'docs-chart-pie-donut-text',
  imports: [
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
    ChartContainer,
    LucideTrendingUp,
  ],
  template: `
    <div t0Card class="flex flex-col">
      <div t0CardHeader class="items-center pb-0">
        <div t0CardTitle>Pie Chart - Donut with Text</div>
        <div t0CardDescription>January - June 2024</div>
      </div>
      <div t0CardContent class="flex-1 pb-0">
        <div
          t0ChartContainer
          [config]="config"
          [chart]="chart"
          label="Visitors by browser, January to June, donut chart with the total in the middle"
          class="mx-auto aspect-square max-h-[250px]"
        >
          <div class="sr-only">
            <table>
              <caption>
                Visitors by browser, January to June
              </caption>
              <thead>
                <tr>
                  <th scope="col">Browser</th>
                  <th scope="col">Visitors</th>
                </tr>
              </thead>
              <tbody>
                @for (row of data; track row.browser) {
                  <tr>
                    <th scope="row">{{ config[row.browser].label }}</th>
                    <td>{{ row.visitors }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <div t0CardFooter class="flex-col gap-2 text-sm">
        <div class="flex items-center gap-2 leading-none font-medium">
          Trending up by 5.2% this month <svg lucideTrendingUp class="h-4 w-4" />
        </div>
        <div class="leading-none text-muted-foreground">Showing total visitors for the last 6 months</div>
      </div>
    </div>
  `,
})
export class ChartPieDonutText {
  protected readonly config = chartConfig;
  protected readonly data = chartData;
  protected readonly chart = chart;
}
