import { Component, computed, inject } from '@angular/core';
import { Axis } from '@unovis/ts/components/axis';
import { GroupedBar } from '@unovis/ts/components/grouped-bar';
import { XYContainer } from '@unovis/ts/containers/xy-container';
import { PREVIEW_CONTEXT } from '@/blocks/preview-context';
import { Button } from '@/components/ui/button/button';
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
  chartBands,
  chartTicks,
  type ChartConfig,
  type ChartFactory,
  type ChartPayloadItem,
} from '@/components/ui/chart/chart';

interface Row {
  month: string;
  desktop: number;
  mobile: number;
}

type Series = 'desktop' | 'mobile';

const barChartData: Row[] = [
  { month: 'January', desktop: 186, mobile: 80 },
  { month: 'February', desktop: 305, mobile: 200 },
  { month: 'March', desktop: 237, mobile: 120 },
  { month: 'April', desktop: 73, mobile: 190 },
  { month: 'May', desktop: 209, mobile: 130 },
  { month: 'June', desktop: 214, mobile: 140 },
];

const barChartConfig = {
  desktop: {
    label: 'Desktop',
    color: 'var(--chart-1)',
  },
  mobile: {
    label: 'Mobile',
    color: 'var(--chart-2)',
  },
} satisfies ChartConfig;

const desktopTotal = barChartData.reduce((sum, item) => sum + item.desktop, 0);
const mobileTotal = barChartData.reduce((sum, item) => sum + item.mobile, 0);
const desktopDelta = Math.round(((desktopTotal - mobileTotal) / mobileTotal) * 100);
const desktopDeltaPrefix = desktopDelta > 0 ? '+' : '';

const series: readonly Series[] = ['desktop', 'mobile'];
const colors = series.map((key) => 'var(--color-' + key + ')');
const bands = chartBands(barChartData.length);
const yTicks = chartTicks(0, Math.max(...barChartData.flatMap((row) => [row.desktop, row.mobile])));

const payload = (row?: Row): ChartPayloadItem[] =>
  series.map((key) => ({
    dataKey: key,
    name: key,
    value: row?.[key],
    color: 'var(--color-' + key + ')',
    payload: row,
  }));

@Component({
  selector: 't0-bar-chart-card',
  imports: [
    Button,
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
    ChartContainer,
    ChartLegendContent,
  ],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle class="text-lg">Traffic channels</div>
        <div t0CardDescription class="line-clamp-2 text-sm leading-snug">
          Monthly desktop and mobile traffic for the last six months—compare volume and mix across
          platforms and devices at a glance.
        </div>
      </div>
      <div t0CardContent class="flex flex-col gap-4 pt-0">
        <div
          t0ChartContainer
          [config]="config"
          [cursor]="false"
          [chart]="chart()"
          label="Desktop and mobile traffic per month, January to June, bar chart"
          class="max-h-[180px] w-full [--vis-axis-grid-line-dasharray:3_3]"
        >
          <div t0ChartLegendContent [payload]="legend"></div>
          <div class="sr-only">
            <table>
              <caption>
                Desktop and mobile traffic per month, January to June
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
        <div class="grid w-full grid-cols-3 divide-x divide-border/60">
          <div class="px-2 text-center">
            <div class="text-[0.65rem] text-muted-foreground uppercase">Desktop</div>
            <div class="text-sm font-medium tabular-nums">{{ desktopTotal }}</div>
          </div>
          <div class="px-2 text-center">
            <div class="text-[0.65rem] text-muted-foreground uppercase">Mobile</div>
            <div class="text-sm font-medium tabular-nums">{{ mobileTotal }}</div>
          </div>
          <div class="px-2 text-center">
            <div class="text-[0.65rem] text-muted-foreground uppercase">Mix Delta</div>
            <div class="text-sm font-medium tabular-nums">{{ desktopDelta }}</div>
          </div>
        </div>
      </div>
      <div t0CardFooter>
        <button t0Button class="w-full">View report</button>
      </div>
    </div>
  `,
})
export class BarChartCard {
  private readonly context = inject(PREVIEW_CONTEXT);

  protected readonly config = barChartConfig;
  protected readonly data = barChartData;
  protected readonly legend = payload();
  protected readonly desktopTotal = desktopTotal.toLocaleString();
  protected readonly mobileTotal = mobileTotal.toLocaleString();
  protected readonly desktopDelta = desktopDeltaPrefix + desktopDelta + '%';

  protected readonly chart = computed<ChartFactory>(() => {
    const roundedCorners = this.context().rounded ? 6 : 0;
    return (element, chart) =>
      new XYContainer<Row>(
        element,
        {
          // Recharts gives the x axis 30px. Unovis gives it the tick padding and 20px.
          margin: { left: 0, right: 0, top: 8, bottom: 3.5 },
          xDomain: bands.xDomain,
          yDomain: [0, yTicks.at(-1)],
          components: [
            new GroupedBar<Row>({
              x: (_, index) => index,
              y: series.map((key) => (row: Row) => row[key]),
              color: colors,
              roundedCorners,
              groupPadding: 0,
              barPadding: 0.1,
            }),
          ],
          xAxis: new Axis<Row>({
            type: 'x',
            gridLine: false,
            domainLine: false,
            tickLine: false,
            tickPadding: 6.5,
            numTicks: barChartData.length,
            tickFormat: (index) => barChartData[Number(index)]?.month.slice(0, 3) ?? '',
          }),
          yAxis: new Axis<Row>({
            type: 'y',
            domainLine: false,
            tickLine: false,
            tickPadding: 0,
            tickSize: 0,
            // At this height Recharts draws a grid line at every second tick.
            tickValues: yTicks.filter((_, index) => index % 2 === 0),
            tickFormat: () => '',
          }),
          crosshair: new ChartCrosshair<Row>({
            getCircles: () => [],
            template: (row) =>
              chart.tooltipContent({
                indicator: 'dashed',
                label: row.month,
                payload: payload(row),
              }),
          }),
        },
        barChartData,
      );
  });
}
