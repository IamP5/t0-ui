import { Component } from '@angular/core';
import { LucideTrendingUp } from '@lucide/angular';
import { Line } from '@unovis/ts/components/line';
import { XYContainer } from '@unovis/ts/containers/xy-container';
import { CurveType } from '@unovis/ts/types/curve';
import { ChartMarks, dot, label } from './chart-marks';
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
  chartXAxis,
  type ChartConfig,
  type ChartFactory,
} from '@/components/ui/chart/chart';

interface Row {
  month: string;
  desktop: number;
  mobile: number;
}

const chartData: Row[] = [
  { month: 'January', desktop: 186, mobile: 80 },
  { month: 'February', desktop: 305, mobile: 200 },
  { month: 'March', desktop: 237, mobile: 120 },
  { month: 'April', desktop: 73, mobile: 190 },
  { month: 'May', desktop: 209, mobile: 130 },
  { month: 'June', desktop: 214, mobile: 140 },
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
} satisfies ChartConfig;

const series = ['desktop'] as const;
const yTicks = chartTicks(0, Math.max(...chartData.map((row) => row.desktop)));

const chart: ChartFactory = (element, context) =>
  new XYContainer<Row>(
    element,
    {
      ...chartFrame({ top: 20, left: 12, right: 12 }),
      yDomain: [0, yTicks.at(-1)],
      components: [
        new Line<Row>({
          x: (_, index) => index,
          y: (row) => row.desktop,
          color: 'var(--color-desktop)',
          curveType: CurveType.Natural,
          lineWidth: 2,
        }),
        new ChartMarks<Row>({
          x: (_, index) => index,
          y: (row) => row.desktop,
          mark: (row) => dot(3, 'var(--color-desktop)') + label(row.desktop),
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
  selector: 'docs-chart-line-label',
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
        <div t0CardTitle>Line Chart - Label</div>
        <div t0CardDescription>January - June 2024</div>
      </div>
      <div t0CardContent>
        <div
          t0ChartContainer
          [config]="config"
          [cursor]="false"
          [chart]="chart"
          label="Desktop visitors per month, January to June, line chart with each value over its dot"
        >
          <div class="sr-only">
            <table>
              <caption>
                Desktop visitors per month, January to June
              </caption>
              <thead>
                <tr>
                  <th scope="col">Month</th>
                  <th scope="col">Desktop</th>
                </tr>
              </thead>
              <tbody>
                @for (row of data; track row.month) {
                  <tr>
                    <th scope="row">{{ row.month }}</th>
                    <td>{{ row.desktop }}</td>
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
export class ChartLineLabel {
  protected readonly config = chartConfig;
  protected readonly data = chartData;
  protected readonly chart = chart;
}
