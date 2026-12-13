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
}

const chartData: Row[] = [
  { month: 'January', desktop: 186 },
  { month: 'February', desktop: 305 },
  { month: 'March', desktop: 237 },
  { month: 'April', desktop: 73 },
  { month: 'May', desktop: 209 },
  { month: 'June', desktop: 214 },
];

const chartConfig = {
  desktop: {
    label: 'Desktop',
    color: 'var(--chart-1)',
  },
} satisfies ChartConfig;

const series = ['desktop'] as const;
const yTicks = chartTicks(0, Math.max(...chartData.map((row) => row.desktop)));

const chart: ChartFactory = (element, context) => {
  const frame = chartFrame({ top: 20 });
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
          radius: 8,
          labels: [
            {
              position: 'top',
              offset: 12,
              class: 'fill-foreground',
              text: (row) => `${row.desktop}`,
            },
          ],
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
          context.tooltipContent({ hideLabel: true, payload: chartPayload(series, row) }),
      }),
    },
    chartData,
  );
};

@Component({
  selector: 'docs-chart-bar-label',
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
        <div t0CardTitle>Bar Chart - Label</div>
        <div t0CardDescription>January - June 2024</div>
      </div>
      <div t0CardContent>
        <div
          t0ChartContainer
          [config]="config"
          [cursor]="false"
          [chart]="chart"
          label="Desktop visitors per month, January to June, bar chart with values"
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
export class ChartBarLabel {
  protected readonly config = chartConfig;
  protected readonly data = chartData;
  protected readonly chart = chart;
}
