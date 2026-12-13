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
  browser: string;
  visitors: number;
  fill: string;
}

const chartData: Row[] = [
  { browser: 'chrome', visitors: 187, fill: 'var(--color-chrome)' },
  { browser: 'safari', visitors: 200, fill: 'var(--color-safari)' },
  { browser: 'firefox', visitors: 275, fill: 'var(--color-firefox)' },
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

const ACTIVE_INDEX = 2;

const yTicks = chartTicks(0, Math.max(...chartData.map((row) => row.visitors)));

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
          y: (row) => row.visitors,
          color: (row) => row.fill,
          radius: 8,
          barStyle: (row) =>
            row === chartData[ACTIVE_INDEX]
              ? {
                  fillOpacity: '0.8',
                  stroke: row.fill,
                  strokeWidth: '2',
                  strokeDasharray: '4',
                  strokeDashoffset: '4',
                }
              : {},
        }),
      ],
      xAxis: chartXAxis<Row>({
        tickValues: chartData.map((_, index) => index),
        tickPadding: 8.5,
        tickFormat: (index) => {
          const browser = chartData[Number(index)]?.browser;
          return browser ? chartConfig[browser as keyof typeof chartConfig].label : '';
        },
      }),
      yAxis: chartGrid<Row>(
        hiddenAxisTicks(yTicks, frame.margin.top, element.clientHeight - frame.margin.bottom),
      ),
      crosshair: new ChartCrosshair<Row>({
        getCircles: () => [],
        template: (row) =>
          context.tooltipContent({ hideLabel: true, payload: chartPayload(['visitors'], row) }),
      }),
    },
    chartData,
  );
};

@Component({
  selector: 'docs-chart-bar-active',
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
        <div t0CardTitle>Bar Chart - Active</div>
        <div t0CardDescription>January - June 2024</div>
      </div>
      <div t0CardContent>
        <div
          t0ChartContainer
          [config]="config"
          [cursor]="false"
          [chart]="chart"
          label="Visitors per browser, bar chart with Firefox highlighted"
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
export class ChartBarActive {
  protected readonly config: Record<string, { label: string }> = chartConfig;
  protected readonly data = chartData;
  protected readonly chart = chart;
}
