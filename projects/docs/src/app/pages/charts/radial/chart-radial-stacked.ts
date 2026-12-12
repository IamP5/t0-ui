import { Component } from '@angular/core';
import { LucideTrendingUp } from '@lucide/angular';
import { Donut } from '@unovis/ts/components/donut';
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
  chartPayload,
  type ChartConfig,
  type ChartFactory,
} from '@/components/ui/chart/chart';
import { polarAngle, polarLayer, polarRings } from './polar';

interface Row {
  month: string;
  mobile: number;
  desktop: number;
}

const chartData: Row[] = [{ month: 'january', mobile: 570, desktop: 1260 }];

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

const [row] = chartData;
const totalVisitors = row.desktop + row.mobile;

// The stack from 3 o'clock on, which is the order of upstream's `<RadialBar>` elements.
const series = ['mobile', 'desktop'] as const;
// Recharts' `endAngle={180} innerRadius={80} outerRadius={110}`: the top half of a ring from 83 to 107.
const { radius, trackWidth } = polarRings(80, 110, 1);
const center = `<text text-anchor="middle"><tspan x="0" y="-16" class="fill-foreground text-2xl font-bold">${totalVisitors.toLocaleString()}</tspan><tspan x="0" y="4" class="fill-muted-foreground">Visitors</tspan></text>`;

// Recharts scales the stack by its largest value, 1,260, and not by the total: mobile takes 570 / 1,260 of the half
// ring and desktop, clipped at its end, the rest.
const scale = Math.max(row.mobile, row.desktop);
const shown = { mobile: row.mobile, desktop: scale - row.mobile };

const chart: ChartFactory = (element, context) => {
  const ring = new Donut<(typeof series)[number]>({
    value: (key) => shown[key],
    color: (key) => `var(--color-${key})`,
    angleRange: [polarAngle(0), polarAngle(180)],
    radius,
    arcWidth: trackWidth,
    cornerRadius: 5,
    showBackground: false,
  });
  polarLayer(ring, center, 'over');
  return new SingleContainer<(typeof series)[number][]>(
    element,
    {
      component: ring,
      tooltip: new ChartTooltip({
        triggers: {
          [Donut.selectors.segment]: () =>
            context.tooltipContent({ hideLabel: true, payload: chartPayload(series, row) }),
        },
      }),
    },
    [...series],
  );
};

@Component({
  selector: 'docs-chart-radial-stacked',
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
        <div t0CardTitle>Radial Chart - Stacked</div>
        <div t0CardDescription>January - June 2024</div>
      </div>
      <div t0CardContent class="flex flex-1 items-center pb-0">
        <div
          t0ChartContainer
          [config]="config"
          [chart]="chart"
          label="Desktop and mobile visitors in January, stacked radial bar chart"
          class="mx-auto aspect-square w-full max-w-[250px]"
        >
          <div class="sr-only">
            <table>
              <caption>
                Desktop and mobile visitors in January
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
                    <th scope="row">January</th>
                    <td>{{ row.desktop }}</td>
                    <td>{{ row.mobile }}</td>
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
export class ChartRadialStacked {
  protected readonly config = chartConfig;
  protected readonly data = chartData;
  protected readonly chart = chart;
}
