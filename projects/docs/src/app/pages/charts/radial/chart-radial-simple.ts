import { Component } from '@angular/core';
import { LucideTrendingUp } from '@lucide/angular';
import { RadialBar } from '@unovis/ts/components/radial-bar';
import { SingleContainer } from '@unovis/ts/containers/single-container';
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
  type ChartConfig,
  type ChartFactory,
} from '@/components/ui/chart/chart';
import { polarAngle, polarRings } from './polar';

interface Row {
  browser: string;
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

// Recharts' `innerRadius={30} outerRadius={110}`, from 3 o'clock all the way round.
const { radius, trackWidth, trackPadding } = polarRings(30, 110, chartData.length);

const chart: ChartFactory = (element, context) =>
  new SingleContainer<Row[]>(
    element,
    {
      component: new RadialBar<Row>({
        value: (row) => row.visitors,
        color: (row) => row.fill,
        angleRange: [polarAngle(0), polarAngle(360)],
        radius,
        trackWidth,
        trackPadding,
        reverseOrder: true,
        barMinAngle: 0,
      }),
      tooltip: new ChartTooltip({
        triggers: {
          [RadialBar.selectors.bar]: ({ data }: { data: Row }) =>
            context.tooltipContent({
              hideLabel: true,
              nameKey: 'browser',
              payload: [{ dataKey: 'visitors', name: 'visitors', value: data.visitors, payload: data }],
            }),
        },
      }),
    },
    chartData,
  );

@Component({
  selector: 'docs-chart-radial-simple',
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
    <div t0Card class="flex flex-col">
      <div t0CardHeader class="items-center pb-0">
        <div t0CardTitle>Radial Chart</div>
        <div t0CardDescription>January - June 2024</div>
      </div>
      <div t0CardContent class="flex-1 pb-0">
        <div
          t0ChartContainer
          [config]="config"
          [chart]="chart"
          label="Visitors per browser, radial bar chart"
          class="mx-auto aspect-square max-h-[250px]"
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
      <div t0CardFooter class="flex-col gap-2 text-sm">
        <div class="flex items-center gap-2 leading-none font-medium">
          Trending up by 5.2% this month <svg lucideTrendingUp class="h-4 w-4" />
        </div>
        <div class="leading-none text-muted-foreground">
          Showing total visitors for the last 6 months
        </div>
      </div>
    </div>
  `,
})
export class ChartRadialSimple {
  protected readonly config: Record<string, { label?: string }> = chartConfig;
  protected readonly data = chartData;
  protected readonly chart = chart;
}
