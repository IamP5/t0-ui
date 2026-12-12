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
  type ChartConfig,
  type ChartFactory,
} from '@/components/ui/chart/chart';
import { ChartBar, hiddenAxisTicks } from './bars';

interface Row {
  month: string;
  visitors: number;
}

const chartData: Row[] = [
  { month: 'January', visitors: 186 },
  { month: 'February', visitors: 205 },
  { month: 'March', visitors: -207 },
  { month: 'April', visitors: 173 },
  { month: 'May', visitors: -209 },
  { month: 'June', visitors: 214 },
];

const chartConfig = {
  visitors: {
    label: 'Visitors',
  },
} satisfies ChartConfig;

// Upstream gives each bar a Cell of its own color.
const fill = (row: Row) => (row.visitors > 0 ? 'var(--chart-1)' : 'var(--chart-2)');
const yTicks = chartTicks(
  Math.min(...chartData.map((row) => row.visitors)),
  Math.max(...chartData.map((row) => row.visitors)),
);

const chart: ChartFactory = (element, context) => {
  // The chart has no axes, only the grid.
  const frame = chartFrame(undefined, {});
  return new XYContainer<Row>(
    element,
    {
      ...frame,
      xDomain: [-0.5, chartData.length - 0.5],
      yDomain: [yTicks[0], yTicks.at(-1)],
      components: [
        new ChartBar<Row>({
          x: (_, index) => index,
          y: (row) => row.visitors,
          color: fill,
          labels: [{ position: 'top', fill, text: (row) => row.month }],
        }),
      ],
      yAxis: chartGrid<Row>(
        hiddenAxisTicks(yTicks, frame.margin.top, element.clientHeight - frame.margin.bottom),
      ),
      crosshair: new ChartCrosshair<Row>({
        getCircles: () => [],
        template: (row) =>
          context.tooltipContent({
            hideLabel: true,
            hideIndicator: true,
            payload: chartPayload(['visitors'], row),
          }),
      }),
    },
    chartData,
  );
};

@Component({
  selector: 'docs-chart-bar-negative',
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
        <div t0CardTitle>Bar Chart - Negative</div>
        <div t0CardDescription>January - June 2024</div>
      </div>
      <div t0CardContent>
        <div
          t0ChartContainer
          [config]="config"
          [cursor]="false"
          [chart]="chart"
          label="Change in visitors per month, January to June, bar chart with negative values"
        >
          <div class="sr-only">
            <table>
              <caption>
                Change in visitors per month, January to June
              </caption>
              <thead>
                <tr>
                  <th scope="col">Month</th>
                  <th scope="col">Visitors</th>
                </tr>
              </thead>
              <tbody>
                @for (row of data; track row.month) {
                  <tr>
                    <th scope="row">{{ row.month }}</th>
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
export class ChartBarNegative {
  protected readonly config = chartConfig;
  protected readonly data = chartData;
  protected readonly chart = chart;
}
