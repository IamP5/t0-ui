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
  chartXAxis,
  type ChartConfig,
  type ChartFactory,
} from '@/components/ui/chart/chart';
import { ChartBar } from './bars';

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
    color: 'var(--chart-2)',
  },
  mobile: {
    label: 'Mobile',
    color: 'var(--chart-2)',
  },
  label: {
    color: 'var(--background)',
  },
} satisfies ChartConfig;

const series = ['desktop'] as const;
const xTicks = chartTicks(0, Math.max(...chartData.map((row) => row.desktop)));

// Recharts' layout="vertical" with both axes hidden: the months down from the top, written in the bars, and the
// grid across the values. Unovis' Crosshair follows the x axis only, so the tooltip opens over a bar.
const chart: ChartFactory = (element, context) =>
  new XYContainer<Row>(
    element,
    {
      ...chartFrame({ right: 16 }, {}),
      xDomain: [0, xTicks.at(-1)],
      yDomain: [-0.5, chartData.length - 0.5],
      yDirection: Direction.South,
      components: [
        new ChartBar<Row>({
          orientation: Orientation.Horizontal,
          x: (_, index) => index,
          y: series.map((key) => (row: Row) => row[key]),
          color: series.map((key) => `var(--color-${key})`),
          radius: 4,
          labels: [
            {
              position: 'insideLeft',
              offset: 8,
              class: 'fill-(--color-label)',
              text: (row) => row.month,
            },
            {
              position: 'right',
              offset: 8,
              class: 'fill-foreground',
              text: (row) => `${row.desktop}`,
            },
          ],
        }),
      ],
      xAxis: chartXAxis<Row>({ gridLine: true, tickValues: xTicks, tickFormat: () => '' }),
      tooltip: new ChartTooltip({
        triggers: {
          [ChartBar.selectors.bar]: (row: Row) =>
            context.tooltipContent({
              indicator: 'line',
              label: row.month,
              payload: chartPayload(series, row),
            }),
        },
      }),
    },
    chartData,
  );

@Component({
  selector: 'docs-chart-bar-label-custom',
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
        <div t0CardTitle>Bar Chart - Custom Label</div>
        <div t0CardDescription>January - June 2024</div>
      </div>
      <div t0CardContent>
        <div
          t0ChartContainer
          [config]="config"
          [cursor]="false"
          [chart]="chart"
          label="Desktop visitors per month, January to June, horizontal bar chart with labels"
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
export class ChartBarLabelCustom {
  protected readonly config = chartConfig;
  protected readonly data = chartData;
  protected readonly chart = chart;
}
