import { Component } from '@angular/core';
import { LucideTrendingUp } from '@lucide/angular';
import { XYContainer } from '@unovis/ts/containers/xy-container';
import { Direction } from '@unovis/ts/types/direction';
import { Orientation } from '@unovis/ts/types/position';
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
  ChartTooltip,
  chartFrame,
  chartPayload,
  chartTicks,
  chartYAxis,
  type ChartConfig,
  type ChartFactory,
} from '@/components/ui/chart/chart';
import { ChartBar } from './bars';

interface Row {
  browser: string;
  visitors: number;
  fill: string;
}

const chartData: Row[] = [
  { browser: 'chrome', visitors: 275, fill: 'var(--color-chrome)' },
  { browser: 'safari', visitors: 200, fill: 'var(--color-safari)' },
  { browser: 'firefox', visitors: 187, fill: 'var(--color-firefox)' },
  { browser: 'edge', visitors: 173, fill: 'var(--color-edge)' },
  { browser: 'other', visitors: 90, fill: 'var(--color-other)' },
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

const xTicks = chartTicks(0, Math.max(...chartData.map((row) => row.visitors)));

// Recharts' layout="vertical": the browsers down the y axis from the top, the values along a hidden x axis.
// Unovis' Crosshair follows the x axis only, so the tooltip opens over a bar.
const chart: ChartFactory = (element, context) =>
  new XYContainer<Row>(
    element,
    {
      ...chartFrame({ left: 0 }, { y: true }),
      xDomain: [0, xTicks.at(-1)],
      yDomain: [-0.5, chartData.length - 0.5],
      yDirection: Direction.South,
      components: [
        new ChartBar<Row>({
          orientation: Orientation.Horizontal,
          x: (_, index) => index,
          y: (row) => row.visitors,
          color: (row) => row.fill,
          radius: 5,
        }),
      ],
      yAxis: chartYAxis<Row>(
        chartData.map((_, index) => index),
        {
          gridLine: false,
          tickPadding: 10,
          tickFormat: (index) => {
            const browser = chartData[Number(index)]?.browser;
            return browser ? chartConfig[browser as keyof typeof chartConfig].label : '';
          },
        },
      ),
      tooltip: new ChartTooltip({
        triggers: {
          [ChartBar.selectors.bar]: (row: Row) =>
            context.tooltipContent({ hideLabel: true, payload: chartPayload(['visitors'], row) }),
        },
      }),
    },
    chartData,
  );

@Component({
  selector: 'docs-chart-bar-mixed',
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
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Bar Chart - Mixed</div>
        <div t0CardDescription>January - June 2024</div>
      </div>
      <div t0CardContent>
        <div
          t0ChartContainer
          [config]="config"
          [cursor]="false"
          [chart]="chart"
          label="Visitors per browser, horizontal bar chart"
        >
          <div class="sr-only">
            <table>
              <caption>
                Visitors per browser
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
      <div t0CardFooter class="flex-col items-start gap-2 text-sm">
        <div class="flex gap-2 leading-none font-medium">
          Trending up by 5.2% this month <svg lucideTrendingUp class="h-4 w-4" />
        </div>
        <div class="leading-none text-muted-foreground">
          Showing total visitors for the last 6 months
        </div>
      </div>
    </div>
  `,
})
export class ChartBarMixed {
  protected readonly config: Record<string, { label: string }> = chartConfig;
  protected readonly data = chartData;
  protected readonly chart = chart;
}
