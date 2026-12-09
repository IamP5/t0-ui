import { Component } from '@angular/core';
import { Area } from '@unovis/ts/components/area';
import { XYContainer } from '@unovis/ts/containers/xy-container';
import { CurveType } from '@unovis/ts/types/curve';
import { Badge } from '@/components/ui/badge/badge';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card/card';
import {
  ChartContainer,
  ChartCrosshair,
  chartTicks,
  type ChartConfig,
  type ChartFactory,
} from '@/components/ui/chart/chart';

interface Row {
  month: string;
  desktop: number;
}

const areaChartData: Row[] = [
  { month: 'January', desktop: 186 },
  { month: 'February', desktop: 305 },
  { month: 'March', desktop: 237 },
  { month: 'April', desktop: 73 },
  { month: 'May', desktop: 209 },
  { month: 'June', desktop: 214 },
];

const areaChartConfig = {
  desktop: {
    label: 'Desktop',
    color: 'var(--chart-1)',
  },
} satisfies ChartConfig;

const latestVisitors = areaChartData[areaChartData.length - 1]?.desktop ?? 0;
const previousVisitors = areaChartData[areaChartData.length - 2]?.desktop ?? latestVisitors;
const trendPercent =
  previousVisitors === 0
    ? 0
    : Math.round(((latestVisitors - previousVisitors) / previousVisitors) * 100);
const trendPrefix = trendPercent > 0 ? '+' : '';

const color = 'var(--color-desktop)';
const yTicks = chartTicks(0, Math.max(...areaChartData.map((row) => row.desktop)));

const chart: ChartFactory = (element, context) =>
  new XYContainer<Row>(
    element,
    {
      margin: { left: 0, right: 0, top: 6, bottom: 0 },
      yDomain: [0, yTicks.at(-1)],
      components: [
        new Area<Row>({
          x: (_, index) => index,
          y: (row) => row.desktop,
          color,
          curveType: CurveType.Natural,
          opacity: 0.15,
          line: true,
          lineColor: color,
          lineWidth: 2,
        }),
      ],
      crosshair: new ChartCrosshair<Row>({
        color,
        template: (row) =>
          context.tooltipContent({
            indicator: 'line',
            label: row.month,
            payload: [
              { dataKey: 'desktop', name: 'desktop', value: row.desktop, color, payload: row },
            ],
          }),
      }),
    },
    areaChartData,
  );

@Component({
  selector: 't0-visitors',
  imports: [
    Badge,
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
    ChartContainer,
  ],
  template: `
    <div t0Card class="pb-0">
      <div t0CardHeader>
        <div t0CardTitle>Visitors</div>
        <div t0CardDescription>Last 6 months</div>
        <div t0CardAction>
          <span t0Badge [variant]="trendVariant">{{ trend }} vs last month</span>
        </div>
      </div>
      <div t0CardContent class="px-0">
        <div
          t0ChartContainer
          [config]="config"
          [cursor]="false"
          [chart]="chart"
          label="Desktop visitors per month, January to June, area chart"
          class="h-48 w-full"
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
    </div>
  `,
})
export class Visitors {
  protected readonly config = areaChartConfig;
  protected readonly data = areaChartData;
  protected readonly chart = chart;
  protected readonly trend = trendPrefix + trendPercent + '%';
  protected readonly trendVariant = trendPercent >= 0 ? 'secondary' : 'destructive';
}
