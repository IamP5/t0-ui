import { Component } from '@angular/core';
import { LucideTrendingUp } from '@lucide/angular';
import { Line } from '@unovis/ts/components/line';
import { XYContainer } from '@unovis/ts/containers/xy-container';
import { CurveType } from '@unovis/ts/types/curve';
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
  chartFrame,
  chartGrid,
  chartPayload,
  chartTicks,
  type ChartConfig,
  type ChartFactory,
} from '@/components/ui/chart/chart';
import { ChartMarks, dot } from './chart-marks';

interface Row {
  browser: 'chrome' | 'safari' | 'firefox' | 'edge' | 'other';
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
    color: 'var(--chart-2)',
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

const series = ['visitors'] as const;
const yTicks = chartTicks(0, Math.max(...chartData.map((row) => row.visitors)));

const chart: ChartFactory = (element, context) =>
  new XYContainer<Row>(
    element,
    {
      ...chartFrame({ top: 24, left: 24, right: 24 }, {}),
      yDomain: [0, yTicks.at(-1)],
      components: [
        new Line<Row>({
          x: (_, index) => index,
          y: (row) => row.visitors,
          color: 'var(--color-visitors)',
          curveType: CurveType.Natural,
          lineWidth: 2,
        }),
        // Recharts' `<Dot>` with a fill and a stroke, and the 1px stroke an svg shape starts with.
        new ChartMarks<Row>({
          x: (_, index) => index,
          y: (row) => row.visitors,
          mark: (row) => dot(5, row.fill, 1),
        }),
      ],
      yAxis: chartGrid<Row>(yTicks),
      crosshair: new ChartCrosshair<Row>({
        color: (row: Row) => row.fill,
        template: (row) =>
          context.tooltipContent({
            indicator: 'line',
            nameKey: 'visitors',
            hideLabel: true,
            payload: chartPayload(series, row),
          }),
      }),
    },
    chartData,
  );

@Component({
  selector: 'docs-chart-line-dots-colors',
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
        <div t0CardTitle>Line Chart - Dots Colors</div>
        <div t0CardDescription>January - June 2024</div>
      </div>
      <div t0CardContent>
        <div
          t0ChartContainer
          [config]="config"
          [cursor]="false"
          [chart]="chart"
          label="Visitors per browser, line chart with a dot in the color of each browser"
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
export class ChartLineDotsColors {
  protected readonly config = chartConfig;
  protected readonly data = chartData;
  protected readonly chart = chart;
}
