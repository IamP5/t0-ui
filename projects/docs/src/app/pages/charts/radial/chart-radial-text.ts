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
  type ChartConfig,
  type ChartFactory,
} from '@/components/ui/chart/chart';
import { polarAngle, polarLayer, polarRings } from './polar';

interface Row {
  browser: string;
  visitors: number;
  fill: string;
}

const chartData: Row[] = [{ browser: 'safari', visitors: 200, fill: 'var(--color-safari)' }];

const chartConfig = {
  visitors: {
    label: 'Visitors',
  },
  safari: {
    label: 'Safari',
    color: 'var(--chart-2)',
  },
} satisfies ChartConfig;

// Recharts' `startAngle={0} endAngle={250} outerRadius={90} innerRadius={80}`, over a muted ring from 80 to 90.
const { radius, trackWidth } = polarRings(80, 90, chartData.length);
const [row] = chartData;
const grid = '<circle r="90" class="fill-muted" /><circle r="80" class="fill-background" />';
const center = `<text text-anchor="middle" dominant-baseline="middle"><tspan x="0" y="0" class="fill-foreground text-4xl font-bold">${row.visitors.toLocaleString()}</tspan><tspan x="0" y="24" class="fill-muted-foreground">Visitors</tspan></text>`;

// Unovis centers a partial ring on its own bounds and Recharts on the middle of the box, so the range of the
// bars here is a whole turn, with a maximum that makes the bar as long as 250 degrees of it.
const chart: ChartFactory = (element) => {
  const bars = new RadialBar<Row>({
    value: (item) => item.visitors,
    maxValue: (row.visitors * 360) / 250,
    color: (item) => item.fill,
    angleRange: [polarAngle(0), polarAngle(360)],
    backgroundAngleRange: [polarAngle(0), polarAngle(250)],
    radius,
    trackWidth,
    reverseOrder: true,
    barMinAngle: 0,
    cornerRadius: 10,
  });
  polarLayer(bars, grid, 'under');
  polarLayer(bars, center, 'over');
  return new SingleContainer<Row[]>(element, { component: bars }, chartData);
};

@Component({
  selector: 'docs-chart-radial-text',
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
        <div t0CardTitle>Radial Chart - Text</div>
        <div t0CardDescription>January - June 2024</div>
      </div>
      <div t0CardContent class="flex-1 pb-0">
        <div
          t0ChartContainer
          [config]="config"
          [chart]="chart"
          label="Safari visitors, radial bar chart"
          class="mx-auto aspect-square max-h-[250px]"
        >
          <div class="sr-only">
            <table>
              <caption>
                Safari visitors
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
export class ChartRadialText {
  protected readonly config: Record<string, { label?: string }> = chartConfig;
  protected readonly data = chartData;
  protected readonly chart = chart;
}
