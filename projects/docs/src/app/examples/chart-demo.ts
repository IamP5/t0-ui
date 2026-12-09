import { Component, computed, signal } from '@angular/core';
import { Button } from '@ui-sdk/angular/button';
import { Axis } from '@unovis/ts/components/axis';
import { GroupedBar } from '@unovis/ts/components/grouped-bar';
import { XYContainer } from '@unovis/ts/containers/xy-container';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card/card';
import {
  ChartContainer,
  ChartCrosshair,
  chartBands,
  chartTicks,
  type ChartConfig,
  type ChartFactory,
} from '@/components/ui/chart/chart';

interface Row {
  date: string;
  desktop: number;
  mobile: number;
}

const chartData: Row[] = [
  { date: '2024-04-01', desktop: 222, mobile: 150 },
  { date: '2024-04-02', desktop: 97, mobile: 180 },
  { date: '2024-04-03', desktop: 167, mobile: 120 },
  { date: '2024-04-04', desktop: 242, mobile: 260 },
  { date: '2024-04-05', desktop: 373, mobile: 290 },
  { date: '2024-04-06', desktop: 301, mobile: 340 },
  { date: '2024-04-07', desktop: 245, mobile: 180 },
  { date: '2024-04-08', desktop: 409, mobile: 320 },
  { date: '2024-04-09', desktop: 59, mobile: 110 },
  { date: '2024-04-10', desktop: 261, mobile: 190 },
  { date: '2024-04-11', desktop: 327, mobile: 350 },
  { date: '2024-04-12', desktop: 292, mobile: 210 },
  { date: '2024-04-13', desktop: 342, mobile: 380 },
  { date: '2024-04-14', desktop: 137, mobile: 220 },
  { date: '2024-04-15', desktop: 120, mobile: 170 },
  { date: '2024-04-16', desktop: 138, mobile: 190 },
  { date: '2024-04-17', desktop: 446, mobile: 360 },
  { date: '2024-04-18', desktop: 364, mobile: 410 },
  { date: '2024-04-19', desktop: 243, mobile: 180 },
  { date: '2024-04-20', desktop: 89, mobile: 150 },
  { date: '2024-04-21', desktop: 137, mobile: 200 },
  { date: '2024-04-22', desktop: 224, mobile: 170 },
  { date: '2024-04-23', desktop: 138, mobile: 230 },
  { date: '2024-04-24', desktop: 387, mobile: 290 },
  { date: '2024-04-25', desktop: 215, mobile: 250 },
  { date: '2024-04-26', desktop: 75, mobile: 130 },
  { date: '2024-04-27', desktop: 383, mobile: 420 },
  { date: '2024-04-28', desktop: 122, mobile: 180 },
  { date: '2024-04-29', desktop: 315, mobile: 240 },
  { date: '2024-04-30', desktop: 454, mobile: 380 },
];

const chartConfig = {
  views: { label: 'Page Views' },
  desktop: { label: 'Desktop', color: 'var(--chart-2)' },
  mobile: { label: 'Mobile', color: 'var(--chart-1)' },
} satisfies ChartConfig;

type Series = 'desktop' | 'mobile';

const day = (value: string | number | undefined, options: Intl.DateTimeFormatOptions) =>
  new Date(String(value)).toLocaleDateString('en-US', { ...options, timeZone: 'UTC' });

const tickLabels = chartData.map((row) => day(row.date, { month: 'short', day: 'numeric' }));

// Recharts' `preserveEnd`, the interval of upstream's XAxis: from the last label back, a label shows when it fits
// between the start of the chart and the label after it less `minTickGap`, and the last one moves in to fit the chart.
// Each label stands at the middle of its band, inside the 12 px margins.
export function preserveEnd(width: number, sizes: readonly number[], minTickGap: number, margin = 12): Set<number> {
  const band = (width - 2 * margin) / sizes.length;
  const shown = new Set<number>();
  let end = width;
  for (let index = sizes.length - 1; index >= 0; index--) {
    const half = sizes[index]! / 2;
    let at = margin + (index + 0.5) * band;
    if (index === sizes.length - 1) at -= Math.max(0, at + half - end);
    if (at - half >= 0 && at + half <= end) {
      shown.add(index);
      end = at - half - minTickGap;
    }
  }
  return shown;
}

// The labels that show in a chart `element` wide, each label measured in the 12 px of the chart's font.
let shown = { width: -1, ticks: new Set<number>() };
const shownTicks = (element: HTMLElement) => {
  if (shown.width !== element.clientWidth) {
    const context = document.createElement('canvas').getContext('2d');
    if (context) context.font = '12px ' + getComputedStyle(element).fontFamily;
    const sizes = tickLabels.map((label) => context?.measureText(label).width ?? 0);
    shown = { width: element.clientWidth, ticks: preserveEnd(element.clientWidth, sizes, 32) };
  }
  return shown.ticks;
};

@Component({
  selector: 'docs-chart-demo',
  imports: [Button, Card, CardContent, CardDescription, CardHeader, CardTitle, ChartContainer],
  template: `
    <!-- Upstream draws this card in its new-york-v4 style, whose gap is 24 px. -->
    <div t0Card class="w-full gap-6 py-0 pb-4">
      <div t0CardHeader class="flex flex-col items-stretch border-b p-0! sm:flex-row">
        <div class="flex flex-1 flex-col justify-center gap-1 px-6 pt-4 pb-3 sm:py-0!">
          <div t0CardTitle>Bar Chart - Interactive</div>
          <div t0CardDescription>Showing total visitors for the last 3 months</div>
        </div>
        <div class="flex">
          @for (key of series; track key) {
            <button
              uiButton
              [attr.data-active]="active() === key"
              class="relative z-30 flex flex-1 flex-col justify-center gap-1 border-t px-6 py-4 text-left even:border-l data-[active=true]:bg-muted/50 sm:border-t-0 sm:border-l sm:px-8 sm:py-6"
              (action)="active.set(key)"
            >
              <span class="text-xs text-muted-foreground">{{ config[key].label }}</span>
              <span class="text-lg leading-none font-bold sm:text-3xl">{{ total[key].toLocaleString() }}</span>
            </button>
          }
        </div>
      </div>
      <div t0CardContent class="px-2 sm:p-6">
        <div
          t0ChartContainer
          [config]="config"
          [chart]="chart()"
          [label]="config[active()].label + ' visitors per day in April 2024, bar chart'"
          class="aspect-auto h-[250px] w-full"
        >
          <div class="sr-only">
            <table>
              <caption>{{ config[active()].label }} visitors per day in April 2024</caption>
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">{{ config[active()].label }}</th>
                </tr>
              </thead>
              <tbody>
                @for (row of data; track row.date) {
                  <tr>
                    <th scope="row">{{ long(row.date) }}</th>
                    <td>{{ row[active()] }}</td>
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
export class ChartDemo {
  protected readonly config = chartConfig;
  protected readonly data = chartData;
  protected readonly series: readonly Series[] = ['desktop', 'mobile'];
  protected readonly active = signal<Series>('desktop');
  protected readonly total = {
    desktop: chartData.reduce((sum, row) => sum + row.desktop, 0),
    mobile: chartData.reduce((sum, row) => sum + row.mobile, 0),
  };

  protected readonly long = (value: string | number | undefined) =>
    day(value, { month: 'short', day: 'numeric', year: 'numeric' });

  protected readonly chart = computed<ChartFactory>(() => {
    const key = this.active();
    const color = 'var(--color-' + key + ')';
    const long = this.long;
    const bands = chartBands(chartData.length);
    const yTicks = chartTicks(0, Math.max(...chartData.map((row) => row[key])));
    return (element, chart) =>
      new XYContainer<Row>(
        element,
        {
          // Recharts' box: the 12 px margins upstream gives, the bars to the top, and its 30 px x axis under them.
          // Unovis would widen the margins to fit the axes, and upstream moves the last label in instead.
          autoMargin: false,
          margin: { top: 0, right: 12, bottom: 30, left: 12 },
          xDomain: bands.xDomain,
          yDomain: [0, yTicks.at(-1)],
          components: [
            new GroupedBar<Row>({
              x: (_, index) => index,
              y: [(row) => row[key]],
              color,
              groupPadding: bands.groupPadding,
            }),
          ],
          xAxis: new Axis<Row>({
            type: 'x',
            gridLine: false,
            domainLine: false,
            tickLine: false,
            tickValues: chartData.map((_, index) => index),
            // Unovis draws every tick and asks for its label on each render, so the labels follow the width of the chart.
            // It would wrap a label to the width of one band, so a label may be as wide as the gap it keeps.
            tickTextWidth: 80,
            tickFormat: (index) => (shownTicks(element).has(Number(index)) ? tickLabels[Number(index)]! : ''),
          }),
          yAxis: new Axis<Row>({
            type: 'y',
            domainLine: false,
            tickLine: false,
            tickValues: yTicks,
            tickFormat: () => '',
          }),
          crosshair: new ChartCrosshair<Row>({
            color,
            template(row) {
              return chart.tooltipContent({
                class: 'w-[150px]',
                nameKey: 'views',
                label: row.date,
                labelFormatter: long,
                payload: [{ dataKey: key, name: key, value: row[key], color, payload: row }],
              });
            },
          }),
        },
        chartData,
      );
  });
}
