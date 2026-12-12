import { Component } from '@angular/core';
import { LucideArrowDownFromLine, LucideArrowUpFromLine, LucideTrendingUp } from '@lucide/angular';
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
  ChartLegendContent,
  chartPayload,
  type ChartConfig,
} from '@/components/ui/chart/chart';
import { chartRadar } from './radar';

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
    icon: LucideArrowDownFromLine,
  },
  mobile: {
    label: 'Mobile',
    color: 'var(--chart-2)',
    icon: LucideArrowUpFromLine,
  },
} satisfies ChartConfig;

const series = ['desktop', 'mobile'] as const;
const legend = chartPayload<Row>(series);

const chart = chartRadar<Row>({
  data: chartData,
  nameKey: 'month',
  // Upstream's margin of -40px over the chart and -10px under it, and the 60px Recharts keeps for the legend.
  margin: { top: -40, bottom: 50 },
  series: [{ key: 'desktop', fillOpacity: 0.6 }, { key: 'mobile' }],
  tooltip: (row) => ({ indicator: 'line', label: row.month, payload: chartPayload(series, row) }),
});

@Component({
  selector: 'docs-chart-radar-icons',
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
      <div t0CardHeader class="items-center pb-4">
        <div t0CardTitle>Radar Chart - Icons</div>
        <div t0CardDescription>Showing total visitors for the last 6 months</div>
      </div>
      <div t0CardContent>
        <div
          t0ChartContainer
          [config]="config"
          [chart]="chart"
          label="Desktop and mobile visitors per month, January to June, radar chart"
          class="relative mx-auto aspect-square max-h-[250px]"
        >
          <div t0ChartLegendContent [payload]="legend" class="absolute inset-x-0 -bottom-2.5 mt-8"></div>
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
      <div t0CardFooter class="flex-col gap-2 pt-4! text-sm">
        <div class="flex items-center gap-2 leading-none font-medium">
          Trending up by 5.2% this month <svg lucideTrendingUp class="h-4 w-4" />
        </div>
        <div class="flex items-center gap-2 leading-none text-muted-foreground">January - June 2024</div>
      </div>
    </div>
  `,
})
export class ChartRadarIcons {
  protected readonly config = chartConfig;
  protected readonly data = chartData;
  protected readonly chart = chart;
  protected readonly legend = legend;
}
