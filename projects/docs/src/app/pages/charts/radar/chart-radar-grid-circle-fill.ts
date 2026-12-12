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
import { cn } from '@/lib/utils';
import { chartRadar } from './radar';

interface Row {
  month: string;
  desktop: number;
}

const chartData: Row[] = [
  { month: 'January', desktop: 186 },
  { month: 'February', desktop: 285 },
  { month: 'March', desktop: 237 },
  { month: 'April', desktop: 203 },
  { month: 'May', desktop: 209 },
  { month: 'June', desktop: 264 },
];

const chartConfig = {
  desktop: {
    label: 'Desktop',
    color: 'var(--chart-1)',
  },
} satisfies ChartConfig;

const series = ['desktop'] as const;

const chart = chartRadar<Row>({
  data: chartData,
  nameKey: 'month',
  series: [{ key: 'desktop', fillOpacity: 0.5 }],
  grid: { type: 'circle', class: cn('fill-(--color-desktop) opacity-20') },
  tooltip: (row) => ({ label: row.month, payload: chartPayload(series, row) }),
});

@Component({
  selector: 'docs-chart-radar-grid-circle-fill',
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
        <div t0CardTitle>Radar Chart - Grid Circle Filled</div>
        <div t0CardDescription>Showing total visitors for the last 6 months</div>
      </div>
      <div t0CardContent class="pb-0">
        <div
          t0ChartContainer
          [config]="config"
          [chart]="chart"
          label="Desktop visitors per month, January to June, radar chart"
          class="mx-auto aspect-square max-h-[250px]"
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
      <div t0CardFooter class="flex-col gap-2 text-sm">
        <div class="flex items-center gap-2 leading-none font-medium">
          Trending up by 5.2% this month <svg lucideTrendingUp class="h-4 w-4" />
        </div>
        <div class="flex items-center gap-2 leading-none text-muted-foreground">January - June 2024</div>
      </div>
    </div>
  `,
})
export class ChartRadarGridCircleFill {
  protected readonly config = chartConfig;
  protected readonly data = chartData;
  protected readonly chart = chart;
}
