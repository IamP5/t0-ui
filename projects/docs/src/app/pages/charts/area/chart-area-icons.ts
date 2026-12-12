import { Component } from '@angular/core';
import { LucideTrendingDown, LucideTrendingUp } from '@lucide/angular';
import { Area } from '@unovis/ts/components/area';
import { XYContainer } from '@unovis/ts/containers/xy-container';
import { CurveType } from '@unovis/ts/types/curve';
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
  ChartLegendContent,
  chartFrame,
  chartGrid,
  chartPayload,
  chartTicks,
  chartXAxis,
  type ChartConfig,
  type ChartFactory,
} from '@/components/ui/chart/chart';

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
    icon: LucideTrendingDown,
  },
  mobile: {
    label: 'Mobile',
    color: 'var(--chart-2)',
    icon: LucideTrendingUp,
  },
} satisfies ChartConfig;

// The areas from the bottom of the stack up, which is the order of upstream's `<Area>` elements.
const series = ['mobile', 'desktop'] as const;
// Recharts lists a legend by name.
const legend = chartPayload<Row>([...series].sort());
const yTicks = chartTicks(0, Math.max(...chartData.map((row) => row.mobile + row.desktop)));

const chart: ChartFactory = (element, context) =>
  new XYContainer<Row>(
    element,
    {
      ...chartFrame({ left: 12, right: 12 }),
      yDomain: [0, yTicks.at(-1)],
      components: [
        new Area<Row>({
          x: (_, index) => index,
          y: series.map((key) => (row: Row) => row[key]),
          color: series.map((key) => `var(--color-${key})`),
          curveType: CurveType.Natural,
          opacity: 0.4,
          line: true,
          lineWidth: 1,
        }),
      ],
      xAxis: chartXAxis<Row>({
        numTicks: chartData.length,
        tickFormat: (index) => chartData[Number(index)]?.month.slice(0, 3) ?? '',
      }),
      yAxis: chartGrid<Row>(yTicks),
      crosshair: new ChartCrosshair<Row>({
        color: series.map((key) => `var(--color-${key})`),
        template: (row) =>
          context.tooltipContent({
            indicator: 'line',
            label: row.month,
            payload: chartPayload(series, row),
          }),
      }),
    },
    chartData,
  );

@Component({
  selector: 'docs-chart-area-icons',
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
      <div t0CardHeader>
        <div t0CardTitle>Area Chart - Icons</div>
        <div t0CardDescription>Showing total visitors for the last 6 months</div>
      </div>
      <div t0CardContent>
        <div
          t0ChartContainer
          [config]="config"
          [cursor]="false"
          [chart]="chart"
          label="Desktop and mobile visitors per month, January to June, stacked area chart"
        >
          <div t0ChartLegendContent [payload]="legend"></div>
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
      <div t0CardFooter>
        <div class="flex w-full items-start gap-2 text-sm">
          <div class="grid gap-2">
            <div class="flex items-center gap-2 leading-none font-medium">
              Trending up by 5.2% this month <svg lucideTrendingUp class="h-4 w-4" />
            </div>
            <div class="flex items-center gap-2 leading-none text-muted-foreground">
              January - June 2024
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class ChartAreaIcons {
  protected readonly config = chartConfig;
  protected readonly data = chartData;
  protected readonly chart = chart;
  protected readonly legend = legend;
}
