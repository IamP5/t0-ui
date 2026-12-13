import { Component } from '@angular/core';
import { LucideTrendingUp } from '@lucide/angular';
import { XYContainer } from '@unovis/ts/containers/xy-container';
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
import { ChartBar, hiddenAxisTicks } from './bars';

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

const series = ['desktop', 'mobile'] as const;
const yTicks = chartTicks(0, Math.max(...chartData.flatMap((row) => [row.desktop, row.mobile])));

const chart: ChartFactory = (element, context) => {
  const frame = chartFrame();
  return new XYContainer<Row>(
    element,
    {
      ...frame,
      xDomain: [-0.5, chartData.length - 0.5],
      yDomain: [0, yTicks.at(-1)],
      components: [
        new ChartBar<Row>({
          x: (_, index) => index,
          y: series.map((key) => (row: Row) => row[key]),
          color: series.map((key) => `var(--color-${key})`),
          radius: 4,
        }),
      ],
      xAxis: chartXAxis<Row>({
        tickValues: chartData.map((_, index) => index),
        tickPadding: 8.5,
        tickFormat: (index) => chartData[Number(index)]?.month.slice(0, 3) ?? '',
      }),
      yAxis: chartGrid<Row>(
        hiddenAxisTicks(yTicks, frame.margin.top, element.clientHeight - frame.margin.bottom),
      ),
      crosshair: new ChartCrosshair<Row>({
        getCircles: () => [],
        template: (row) =>
          context.tooltipContent({
            indicator: 'dashed',
            label: row.month,
            payload: chartPayload(series, row),
          }),
      }),
    },
    chartData,
  );
};

@Component({
  selector: 'docs-chart-bar-multiple',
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
        <div t0CardTitle>Bar Chart - Multiple</div>
        <div t0CardDescription>January - June 2024</div>
      </div>
      <div t0CardContent>
        <div
          t0ChartContainer
          [config]="config"
          [cursor]="false"
          [chart]="chart"
          label="Desktop and mobile visitors per month, January to June, grouped bar chart"
        >
          <div class="sr-only">
            <table>
              <caption>
                Desktop and mobile visitors per month, January to June
              </caption>
              <thead>
                <tr>
                  <th scope="col">Month</th>
                  <th scope="col">Desktop</th>
                  <th scope="col">Mobile</th>
                </tr>
              </thead>
              <tbody>
                @for (row of data; track row.month) {
                  <tr>
                    <th scope="row">{{ row.month }}</th>
                    <td>{{ row.desktop }}</td>
                    <td>{{ row.mobile }}</td>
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
export class ChartBarMultiple {
  protected readonly config = chartConfig;
  protected readonly data = chartData;
  protected readonly chart = chart;
}
