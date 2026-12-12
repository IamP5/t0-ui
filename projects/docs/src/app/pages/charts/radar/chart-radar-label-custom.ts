import { Component } from '@angular/core';
import { LucideTrendingUp } from '@lucide/angular';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card/card';
import { ChartContainer, chartPayload, type ChartConfig } from '@/components/ui/chart/chart';
import { chartRadar, svg } from './radar';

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

const chart = chartRadar<Row>({
  data: chartData,
  nameKey: 'month',
  margin: { top: 10, right: 10, bottom: 10, left: 10 },
  series: [{ key: 'desktop', fillOpacity: 0.6 }, { key: 'mobile' }],
  tick: ({ x, y, textAnchor, index, row }) =>
    svg(
      'text',
      { x, y: y + (index === 0 ? -10 : 0), 'text-anchor': textAnchor, 'font-size': 13, 'font-weight': 500 },
      [
        svg('tspan', {}, [`${row.desktop}`]),
        svg('tspan', { class: 'fill-muted-foreground' }, ['/']),
        svg('tspan', {}, [`${row.mobile}`]),
        svg('tspan', { x, dy: '1rem', 'font-size': 12, class: 'fill-muted-foreground' }, [row.month]),
      ],
    ),
  tooltip: (row) => ({ indicator: 'line', label: row.month, payload: chartPayload(series, row) }),
});

@Component({
  selector: 'docs-chart-radar-label-custom',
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
      <div t0CardHeader class="items-center pb-4">
        <div t0CardTitle>Radar Chart - Custom Label</div>
        <div t0CardDescription>Showing total visitors for the last 6 months</div>
      </div>
      <div t0CardContent class="pb-0">
        <div
          t0ChartContainer
          [config]="config"
          [chart]="chart"
          label="Desktop and mobile visitors per month, January to June, radar chart"
          class="mx-auto aspect-square max-h-[250px]"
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
      <div t0CardFooter class="flex-col gap-2 text-sm">
        <div class="flex items-center gap-2 leading-none font-medium">
          Trending up by 5.2% this month <svg lucideTrendingUp class="h-4 w-4" />
        </div>
        <div class="flex items-center gap-2 leading-none text-muted-foreground">January - June 2024</div>
      </div>
    </div>
  `,
})
export class ChartRadarLabelCustom {
  protected readonly config = chartConfig;
  protected readonly data = chartData;
  protected readonly chart = chart;
}
