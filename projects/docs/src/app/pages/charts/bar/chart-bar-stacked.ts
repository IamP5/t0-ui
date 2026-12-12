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
  ChartLegendContent,
  chartFrame,
  chartGrid,
  chartPayload,
  chartTicks,
  chartXAxis,
  type ChartConfig,
  type ChartFactory,
} from '@/components/ui/chart/chart';
import { ChartStackedBar, bandCursor, hiddenAxisTicks } from './bars';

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

// The bars from the bottom of the stack up, which is the order of upstream's `<Bar>` elements.
const series = ['desktop', 'mobile'] as const;
const legend = chartPayload<Row>(series);
const yTicks = chartTicks(0, Math.max(...chartData.map((row) => row.desktop + row.mobile)));

// Recharts keeps its 5px margin under the legend. The legend here takes that margin as padding, so the
// plot keeps only the room of the x axis under it.
const chart: ChartFactory = (element, context) => {
  const frame = chartFrame({ top: 5, right: 5, bottom: 0, left: 5 });
  return bandCursor(
    new XYContainer<Row>(
      element,
      {
        ...frame,
        xDomain: [-0.5, chartData.length - 0.5],
        yDomain: [0, yTicks.at(-1)],
        components: [
          new ChartStackedBar<Row>({
            x: (_, index) => index,
            y: series.map((key) => (row: Row) => row[key]),
            color: series.map((key) => `var(--color-${key})`),
            radius: [
              [0, 0, 4, 4],
              [4, 4, 0, 0],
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
    ),
    (element.clientWidth - 10) / chartData.length,
  );
};

@Component({
  selector: 'docs-chart-bar-stacked',
  imports: [
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
    ChartContainer,
    ChartLegendContent,
    LucideTrendingUp,
  ],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Bar Chart - Stacked + Legend</div>
        <div t0CardDescription>January - June 2024</div>
      </div>
      <div t0CardContent>
        <div
          t0ChartContainer
          [config]="config"
          [chart]="chart"
          label="Desktop and mobile visitors per month, January to June, stacked bar chart"
        >
          <div t0ChartLegendContent [payload]="legend" class="pb-[5px]"></div>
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
export class ChartBarStacked {
  protected readonly config = chartConfig;
  protected readonly data = chartData;
  protected readonly chart = chart;
  protected readonly legend = legend;
}
