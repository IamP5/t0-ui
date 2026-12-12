import { Component } from '@angular/core';
import { LucideTrendingUp } from '@lucide/angular';
import { Area } from '@unovis/ts/components/area';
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
  chartXAxis,
  type ChartConfig,
  type ChartFactory,
} from '@/components/ui/chart/chart';

interface Row {
  month: string;
  desktop: number;
  mobile: number;
  other: number;
}

const chartData: Row[] = [
  { month: 'January', desktop: 186, mobile: 80, other: 45 },
  { month: 'February', desktop: 305, mobile: 200, other: 100 },
  { month: 'March', desktop: 237, mobile: 120, other: 150 },
  { month: 'April', desktop: 73, mobile: 190, other: 50 },
  { month: 'May', desktop: 209, mobile: 130, other: 100 },
  { month: 'June', desktop: 214, mobile: 140, other: 160 },
];

const chartConfig = {
  desktop: {
    label: 'Desktop',
    color: 'var(--chart-1)',
  },
  mobile: {
    label: 'Mobile',
    color: 'var(--chart-2)',
  },
  other: {
    label: 'Other',
    color: 'var(--chart-3)',
  },
} satisfies ChartConfig;

// The areas from the bottom of the stack up, which is the order of upstream's `<Area>` elements.
const series = ['other', 'mobile', 'desktop'] as const;
// Recharts' `stackOffset="expand"`: each area is its share of the month's total.
const total = (row: Row) => row.other + row.mobile + row.desktop;
const yTicks = [0, 0.25, 0.5, 0.75, 1];

const chart: ChartFactory = (element, context) =>
  new XYContainer<Row>(
    element,
    {
      ...chartFrame({ left: 12, right: 12, top: 12 }),
      yDomain: [0, yTicks.at(-1)],
      components: [
        new Area<Row>({
          x: (_, index) => index,
          y: series.map((key) => (row: Row) => row[key] / total(row)),
          color: series.map((key) => `var(--color-${key})`),
          curveType: CurveType.Natural,
          opacity: (_, index) => (series[index] === 'other' ? 0.1 : 0.4),
          line: true,
          lineWidth: 1,
        }),
      ],
      xAxis: chartXAxis<Row>({
        numTicks: chartData.length,
        tickFormat: (index) => chartData[Number(index)]?.month.slice(0, 3) ?? '',
      }),
      yAxis: chartGrid<Row>(yTicks),
      crosshair: new ChartCrosshair<Row>({
        color: series.map((key) => `var(--color-${key})`),
        template: (row) =>
          context.tooltipContent({
            indicator: 'line',
            label: row.month,
            payload: chartPayload(series, row),
          }),
      }),
    },
    chartData,
  );

@Component({
  selector: 'docs-chart-area-stacked-expand',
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
        <div t0CardTitle>Area Chart - Stacked Expanded</div>
        <div t0CardDescription>Showing total visitors for the last 6months</div>
      </div>
      <div t0CardContent>
        <div
          t0ChartContainer
          [config]="config"
          [cursor]="false"
          [chart]="chart"
          label="Desktop, mobile and other visitors per month, January to June, stacked area chart"
        >
          <div class="sr-only">
            <table>
              <caption>
                Desktop, mobile and other visitors per month, January to June
              </caption>
              <thead>
                <tr>
                  <th scope="col">Month</th>
                  <th scope="col">Desktop</th>
                  <th scope="col">Mobile</th>
                  <th scope="col">Other</th>
                </tr>
              </thead>
              <tbody>
                @for (row of data; track row.month) {
                  <tr>
                    <th scope="row">{{ row.month }}</th>
                    <td>{{ row.desktop }}</td>
                    <td>{{ row.mobile }}</td>
                    <td>{{ row.other }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <div t0CardFooter>
        <div class="flex w-full items-start gap-2 text-sm">
          <div class="grid gap-2">
            <div class="flex items-center gap-2 leading-none font-medium">
              Trending up by 5.2% this month <svg lucideTrendingUp class="h-4 w-4" />
            </div>
            <div class="flex items-center gap-2 leading-none text-muted-foreground">
              January - June 2024
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class ChartAreaStackedExpand {
  protected readonly config = chartConfig;
  protected readonly data = chartData;
  protected readonly chart = chart;
}
