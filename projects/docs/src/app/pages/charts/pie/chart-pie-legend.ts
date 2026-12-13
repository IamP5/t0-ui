import { Component } from '@angular/core';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card/card';
import {
  ChartContainer,
  ChartLegendContent,
  type ChartPayloadItem,
  type ChartConfig,
  type ChartFactory,
} from '@/components/ui/chart/chart';
import { chartPie } from './pie';

interface Row {
  browser: 'chrome' | 'safari' | 'firefox' | 'edge' | 'other';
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

// Recharts lists a legend item for each sector, named by the row's browser.
const legend: ChartPayloadItem[] = chartData.map((row) => ({
  value: row.browser,
  dataKey: 'visitors',
  color: row.fill,
  payload: row,
}));

const chart: ChartFactory = (element) =>
  chartPie<Row>(element, {
    data: chartData,
    value: (row) => row.visitors,
    // Recharts' legend sits in the chart's margin, 5px over its bottom edge, and the pie has the room above it.
    margin: { top: 5, right: 5, bottom: 0, left: 5 },
  });

@Component({
  selector: 'docs-chart-pie-legend',
  imports: [
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
    ChartContainer,
    ChartLegendContent,
  ],
  template: `
    <div t0Card class="flex flex-col">
      <div t0CardHeader class="items-center pb-0">
        <div t0CardTitle>Pie Chart - Legend</div>
        <div t0CardDescription>January - June 2024</div>
      </div>
      <div t0CardContent class="flex-1 pb-0">
        <div
          t0ChartContainer
          [config]="config"
          [chart]="chart"
          label="Visitors by browser, January to June, pie chart with a legend"
          class="mx-auto aspect-square max-h-[300px]"
        >
          <div
            t0ChartLegendContent
            nameKey="browser"
            [payload]="legend"
            class="mx-[5px] mb-[5px] -translate-y-2 flex-wrap gap-2 *:basis-1/4 *:justify-center"
          ></div>
          <div class="sr-only">
            <table>
              <caption>
                Visitors by browser, January to June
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
    </div>
  `,
})
export class ChartPieLegend {
  protected readonly config = chartConfig;
  protected readonly data = chartData;
  protected readonly chart = chart;
  protected readonly legend = legend;
}
