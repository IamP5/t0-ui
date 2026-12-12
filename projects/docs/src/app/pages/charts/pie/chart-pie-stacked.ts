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
import {
  ChartContainer,
  type ChartConfig,
  type ChartFactory,
  type ChartPayloadItem,
} from '@/components/ui/chart/chart';
import { chartPie } from './pie';

type Month = 'january' | 'february' | 'march' | 'april' | 'may';

interface Row {
  month: Month;
  desktop?: number;
  mobile?: number;
  fill: string;
}

const desktopData: Row[] = [
  { month: 'january', desktop: 186, fill: 'var(--color-january)' },
  { month: 'february', desktop: 305, fill: 'var(--color-february)' },
  { month: 'march', desktop: 237, fill: 'var(--color-march)' },
  { month: 'april', desktop: 173, fill: 'var(--color-april)' },
  { month: 'may', desktop: 209, fill: 'var(--color-may)' },
];

const mobileData: Row[] = [
  { month: 'january', mobile: 80, fill: 'var(--color-january)' },
  { month: 'february', mobile: 200, fill: 'var(--color-february)' },
  { month: 'march', mobile: 120, fill: 'var(--color-march)' },
  { month: 'april', mobile: 190, fill: 'var(--color-april)' },
  { month: 'may', mobile: 130, fill: 'var(--color-may)' },
];

const chartConfig = {
  visitors: {
    label: 'Visitors',
  },
  desktop: {
    label: 'Desktop',
  },
  mobile: {
    label: 'Mobile',
  },
  january: {
    label: 'January',
    color: 'var(--chart-1)',
  },
  february: {
    label: 'February',
    color: 'var(--chart-2)',
  },
  march: {
    label: 'March',
    color: 'var(--chart-3)',
  },
  april: {
    label: 'April',
    color: 'var(--chart-4)',
  },
  may: {
    label: 'May',
    color: 'var(--chart-5)',
  },
} satisfies ChartConfig;

const chart: ChartFactory = (element, context) =>
  chartPie<Row>(element, {
    data: desktopData,
    value: (row) => row.desktop ?? 0,
    outerRadius: 60,
    rings: [{ data: mobileData, value: (row) => row.mobile ?? 0, innerRadius: 70, outerRadius: 90 }],
    tooltip: (row, ring) => {
      const dataKey = ring ? 'mobile' : 'desktop';
      return context.tooltipContent({
        labelKey: 'visitors',
        nameKey: 'month',
        indicator: 'line',
        labelFormatter: (_: unknown, payload: readonly ChartPayloadItem[]) =>
          chartConfig[payload[0].dataKey as keyof typeof chartConfig].label,
        payload: [{ name: row.month, dataKey, value: row[dataKey], payload: row }],
      });
    },
  });

@Component({
  selector: 'docs-chart-pie-stacked',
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
        <div t0CardTitle>Pie Chart - Stacked</div>
        <div t0CardDescription>January - June 2024</div>
      </div>
      <div t0CardContent class="flex-1 pb-0">
        <div
          t0ChartContainer
          [config]="config"
          [chart]="chart"
          label="Desktop visitors per month in the middle, mobile visitors per month in a ring around them, January to May"
          class="mx-auto aspect-square max-h-[250px]"
        >
          <div class="sr-only">
            <table>
              <caption>
                Desktop and mobile visitors per month, January to May
              </caption>
              <thead>
                <tr>
                  <th scope="col">Month</th>
                  <th scope="col">Desktop</th>
                  <th scope="col">Mobile</th>
                </tr>
              </thead>
              <tbody>
                @for (row of desktop; track row.month; let i = $index) {
                  <tr>
                    <th scope="row">{{ config[row.month].label }}</th>
                    <td>{{ row.desktop }}</td>
                    <td>{{ mobile[i].mobile }}</td>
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
        <div class="leading-none text-muted-foreground">Showing total visitors for the last 6 months</div>
      </div>
    </div>
  `,
})
export class ChartPieStacked {
  protected readonly config = chartConfig;
  protected readonly desktop = desktopData;
  protected readonly mobile = mobileData;
  protected readonly chart = chart;
}
