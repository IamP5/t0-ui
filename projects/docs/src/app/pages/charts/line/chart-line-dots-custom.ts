import { Component } from '@angular/core';
import { LucideTrendingUp } from '@lucide/angular';
import { Line } from '@unovis/ts/components/line';
import { XYContainer } from '@unovis/ts/containers/xy-container';
import { CurveType } from '@unovis/ts/types/curve';
import { ChartMarks } from './chart-marks';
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

// Lucide's GitCommitVertical, 24px wide, around each point. Upstream fills it with `hsl(var(--background))`, which
// names no color since the theme's colors are oklch: the circle takes the black every svg starts with.
const r = 24;
const gitCommitVertical = `
  <svg x="${-r / 2}" y="${-r / 2}" width="${r}" height="${r}" viewBox="0 0 24 24" fill="hsl(var(--background))"
    stroke="var(--color-desktop)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 3v6" /><circle cx="12" cy="12" r="3" /><path d="M12 15v6" />
  </svg>`;

const series = ['desktop'] as const;
const yTicks = chartTicks(0, Math.max(...chartData.map((row) => row.desktop)));

const chart: ChartFactory = (element, context) =>
  new XYContainer<Row>(
    element,
    {
      ...chartFrame({ left: 12, right: 12 }),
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
          mark: () => gitCommitVertical,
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
          context.tooltipContent({ hideLabel: true, payload: chartPayload(series, row) }),
      }),
    },
    chartData,
  );

@Component({
  selector: 'docs-chart-line-dots-custom',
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
        <div t0CardTitle>Line Chart - Custom Dots</div>
        <div t0CardDescription>January - June 2024</div>
      </div>
      <div t0CardContent>
        <div
          t0ChartContainer
          [config]="config"
          [cursor]="false"
          [chart]="chart"
          label="Desktop visitors per month, January to June, line chart with a dot at each month"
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
export class ChartLineDotsCustom {
  protected readonly config = chartConfig;
  protected readonly data = chartData;
  protected readonly chart = chart;
}
