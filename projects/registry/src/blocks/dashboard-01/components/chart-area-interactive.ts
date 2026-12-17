import { Component, computed, effect, input, linkedSignal } from '@angular/core';
import { Area } from '@unovis/ts/components/area';
import { Axis } from '@unovis/ts/components/axis';
import { XYContainer } from '@unovis/ts/containers/xy-container';
import { CurveType } from '@unovis/ts/types/curve';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card/card';
import {
  ChartContainer,
  ChartCrosshair,
  chartTicks,
  type ChartConfig,
  type ChartFactory,
} from '@/components/ui/chart/chart';
import {
  Select,
  SelectContent,
  SelectHighlight,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select/select';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group/toggle-group';
import { PopupLazy } from '@/lib/popup';
import { injectIsMobile } from '@/lib/use-mobile';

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
  { date: '2024-05-01', desktop: 165, mobile: 220 },
  { date: '2024-05-02', desktop: 293, mobile: 310 },
  { date: '2024-05-03', desktop: 247, mobile: 190 },
  { date: '2024-05-04', desktop: 385, mobile: 420 },
  { date: '2024-05-05', desktop: 481, mobile: 390 },
  { date: '2024-05-06', desktop: 498, mobile: 520 },
  { date: '2024-05-07', desktop: 388, mobile: 300 },
  { date: '2024-05-08', desktop: 149, mobile: 210 },
  { date: '2024-05-09', desktop: 227, mobile: 180 },
  { date: '2024-05-10', desktop: 293, mobile: 330 },
  { date: '2024-05-11', desktop: 335, mobile: 270 },
  { date: '2024-05-12', desktop: 197, mobile: 240 },
  { date: '2024-05-13', desktop: 197, mobile: 160 },
  { date: '2024-05-14', desktop: 448, mobile: 490 },
  { date: '2024-05-15', desktop: 473, mobile: 380 },
  { date: '2024-05-16', desktop: 338, mobile: 400 },
  { date: '2024-05-17', desktop: 499, mobile: 420 },
  { date: '2024-05-18', desktop: 315, mobile: 350 },
  { date: '2024-05-19', desktop: 235, mobile: 180 },
  { date: '2024-05-20', desktop: 177, mobile: 230 },
  { date: '2024-05-21', desktop: 82, mobile: 140 },
  { date: '2024-05-22', desktop: 81, mobile: 120 },
  { date: '2024-05-23', desktop: 252, mobile: 290 },
  { date: '2024-05-24', desktop: 294, mobile: 220 },
  { date: '2024-05-25', desktop: 201, mobile: 250 },
  { date: '2024-05-26', desktop: 213, mobile: 170 },
  { date: '2024-05-27', desktop: 420, mobile: 460 },
  { date: '2024-05-28', desktop: 233, mobile: 190 },
  { date: '2024-05-29', desktop: 78, mobile: 130 },
  { date: '2024-05-30', desktop: 340, mobile: 280 },
  { date: '2024-05-31', desktop: 178, mobile: 230 },
  { date: '2024-06-01', desktop: 178, mobile: 200 },
  { date: '2024-06-02', desktop: 470, mobile: 410 },
  { date: '2024-06-03', desktop: 103, mobile: 160 },
  { date: '2024-06-04', desktop: 439, mobile: 380 },
  { date: '2024-06-05', desktop: 88, mobile: 140 },
  { date: '2024-06-06', desktop: 294, mobile: 250 },
  { date: '2024-06-07', desktop: 323, mobile: 370 },
  { date: '2024-06-08', desktop: 385, mobile: 320 },
  { date: '2024-06-09', desktop: 438, mobile: 480 },
  { date: '2024-06-10', desktop: 155, mobile: 200 },
  { date: '2024-06-11', desktop: 92, mobile: 150 },
  { date: '2024-06-12', desktop: 492, mobile: 420 },
  { date: '2024-06-13', desktop: 81, mobile: 130 },
  { date: '2024-06-14', desktop: 426, mobile: 380 },
  { date: '2024-06-15', desktop: 307, mobile: 350 },
  { date: '2024-06-16', desktop: 371, mobile: 310 },
  { date: '2024-06-17', desktop: 475, mobile: 520 },
  { date: '2024-06-18', desktop: 107, mobile: 170 },
  { date: '2024-06-19', desktop: 341, mobile: 290 },
  { date: '2024-06-20', desktop: 408, mobile: 450 },
  { date: '2024-06-21', desktop: 169, mobile: 210 },
  { date: '2024-06-22', desktop: 317, mobile: 270 },
  { date: '2024-06-23', desktop: 480, mobile: 530 },
  { date: '2024-06-24', desktop: 132, mobile: 180 },
  { date: '2024-06-25', desktop: 141, mobile: 190 },
  { date: '2024-06-26', desktop: 434, mobile: 380 },
  { date: '2024-06-27', desktop: 448, mobile: 490 },
  { date: '2024-06-28', desktop: 149, mobile: 200 },
  { date: '2024-06-29', desktop: 103, mobile: 160 },
  { date: '2024-06-30', desktop: 446, mobile: 400 },
];

const chartConfig = {
  visitors: {
    label: 'Visitors',
  },
  desktop: {
    label: 'Desktop',
    color: 'var(--primary)',
  },
  mobile: {
    label: 'Mobile',
    color: 'var(--primary)',
  },
} satisfies ChartConfig;

export type TimeRange = '90d' | '30d' | '7d';

const RANGES: { value: TimeRange; label: string; days: number }[] = [
  { value: '90d', label: 'Last 3 months', days: 90 },
  { value: '30d', label: 'Last 30 days', days: 30 },
  { value: '7d', label: 'Last 7 days', days: 7 },
];

const KEYS = ['mobile', 'desktop'] as const;
const FILLS = ['url(#fillMobile)', 'url(#fillDesktop)'];
const STROKES = ['var(--color-mobile)', 'var(--color-desktop)'];

const svgDefs = `
  <linearGradient id="fillDesktop" x1="0" y1="0" x2="0" y2="1">
    <stop offset="5%" stop-color="var(--color-desktop)" stop-opacity="1" />
    <stop offset="95%" stop-color="var(--color-desktop)" stop-opacity="0.1" />
  </linearGradient>
  <linearGradient id="fillMobile" x1="0" y1="0" x2="0" y2="1">
    <stop offset="5%" stop-color="var(--color-mobile)" stop-opacity="0.8" />
    <stop offset="95%" stop-color="var(--color-mobile)" stop-opacity="0.1" />
  </linearGradient>
`;

const shortDate = (value: string) => new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

const MARGIN = 5;
const MIN_TICK_GAP = 32;

/** The width of each label in the font the axis draws it in. Where there is no canvas, an estimate. */
function labelWidths(labels: readonly string[], element: HTMLElement): number[] {
  const context = document.createElement('canvas').getContext('2d');
  if (!context) return labels.map((label) => label.length * 6.5);
  context.font = `12px ${getComputedStyle(element).fontFamily}`;
  return labels.map((label) => context.measureText(label).width);
}

/**
 * The ticks Recharts labels with `minTickGap={32}`: the last one, moved left until its label fits,
 * then each one before it whose label ends 32px before the label after it and starts inside the drawing.
 */
function tickIndexes(labels: readonly string[], element: HTMLElement): number[] {
  const width = element.clientWidth;
  const last = labels.length - 1;
  if (last < 1) return [0];
  const widths = labelWidths(labels, element);
  const at = (index: number) => MARGIN + (index * (width - 2 * MARGIN)) / last;
  const ticks = [last];
  let end = Math.min(at(last), width - widths[last]! / 2) - widths[last]! / 2 - MIN_TICK_GAP;
  for (let index = last - 1; index >= 0; index--) {
    const half = widths[index]! / 2;
    if (at(index) + half > end || at(index) - half < 0) continue;
    ticks.unshift(index);
    end = at(index) - half - MIN_TICK_GAP;
  }
  return ticks;
}

@Component({
  selector: 't0-chart-area-interactive',
  imports: [
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
    ChartContainer,
    PopupLazy,
    Select,
    SelectContent,
    SelectHighlight,
    SelectItem,
    SelectTrigger,
    SelectValue,
    ToggleGroup,
    ToggleGroupItem,
  ],
  template: `
    <div t0Card class="@container/card">
      <div t0CardHeader>
        <div t0CardTitle>Total Visitors</div>
        <div t0CardDescription>
          <span class="hidden @[540px]/card:block">Total for the last 3 months</span>
          <span class="@[540px]/card:hidden">Last 3 months</span>
        </div>
        <div t0CardAction>
          <div
            t0ToggleGroup
            aria-label="Time range"
            variant="outline"
            [spacing]="0"
            [deselectable]="false"
            [value]="[timeRange()]"
            (valueChange)="choose($event[0])"
            class="hidden @[767px]/card:flex"
          >
            @for (range of ranges; track range.value) {
              <button t0ToggleGroupItem [value]="range.value" class="px-4!">{{ range.label }}</button>
            }
          </div>
          <ng-container t0Select presentation="auto" [items]="ranges" [value]="timeRange()" (valueChange)="choose($event)">
            <button
              t0SelectTrigger
              size="sm"
              aria-label="Select a value"
              class="flex w-40 **:data-[slot=select-value]:block **:data-[slot=select-value]:truncate @[767px]/card:hidden"
            >
              <span t0SelectValue placeholder="Last 3 months"></span>
            </button>
            <div t0SelectContent class="rounded-xl">
              <ng-container *t0PopupLazy>
                <span t0SelectHighlight></span>
                @for (range of ranges; track range.value) {
                  <div t0SelectItem [value]="range.value" class="rounded-lg">{{ range.label }}</div>
                }
              </ng-container>
            </div>
          </ng-container>
        </div>
      </div>
      <div t0CardContent class="px-2 pt-4 sm:px-6 sm:pt-6">
        <div
          t0ChartContainer
          [config]="config"
          [cursor]="false"
          [chart]="chart()"
          [label]="'Mobile and desktop visitors per day, ' + first() + ' to ' + last() + ', stacked area chart'"
          class="aspect-auto h-[250px] w-full"
        >
          <div class="sr-only">
            <table>
              <caption>
                Visitors per day,
                {{
                  first()
                }}
                to
                {{
                  last()
                }}
              </caption>
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">Mobile</th>
                  <th scope="col">Desktop</th>
                </tr>
              </thead>
              <tbody>
                @for (row of data(); track row.date) {
                  <tr>
                    <th scope="row">{{ row.date }}</th>
                    <td>{{ row.mobile }}</td>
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
export class ChartAreaInteractive {
  /** The range the chart opens on. A narrow viewport opens on the last 7 days whatever this says. */
  readonly range = input<TimeRange>('90d');

  protected readonly config = chartConfig;
  protected readonly ranges = RANGES;
  protected readonly timeRange = linkedSignal(() => this.range());

  protected readonly data = computed(() => {
    const days = RANGES.find((range) => range.value === this.timeRange())?.days ?? 90;
    const start = new Date('2024-06-30');
    start.setDate(start.getDate() - days);
    return chartData.filter((row) => new Date(row.date) >= start);
  });
  protected readonly first = computed(() => shortDate(this.data()[0]!.date));
  protected readonly last = computed(() => shortDate(this.data().at(-1)!.date));

  protected readonly chart = computed<ChartFactory>(() => {
    const data = this.data();
    const yTicks = chartTicks(0, Math.max(...data.map((row) => row.desktop + row.mobile)));
    const labels = data.map((row) => shortDate(row.date));
    return (element, chart) =>
      new XYContainer<Row>(
        element,
        {
          // Recharts' margins: 5px on each side, and 30px under the drawing for the axis.
          margin: { top: MARGIN, right: MARGIN, bottom: 30 + MARGIN, left: MARGIN },
          autoMargin: false,
          yDomain: [0, yTicks.at(-1)],
          svgDefs,
          components: [
            new Area<Row>({
              x: (_, index) => index,
              y: KEYS.map((key) => (row: Row) => row[key]),
              color: (_, index) => FILLS[index]!,
              // Recharts fills an area at 60% of what its gradient says.
              opacity: 0.6,
              curveType: CurveType.Natural,
              line: true,
              lineColor: (_, index) => STROKES[index]!,
              lineWidth: 1,
            }),
          ],
          xAxis: new Axis<Row>({
            type: 'x',
            gridLine: false,
            domainLine: false,
            tickLine: false,
            tickPadding: 7,
            tickValues: tickIndexes(labels, element),
            tickTextAlign: (index) => (Number(index) === data.length - 1 ? 'right' : 'center'),
            tickFormat: (index) => labels[Number(index)] ?? '',
          }),
          yAxis: new Axis<Row>({
            type: 'y',
            domainLine: false,
            tickLine: false,
            tickPadding: 0,
            tickSize: 0,
            tickValues: yTicks,
            tickFormat: () => '',
          }),
          crosshair: new ChartCrosshair<Row>({
            color: (_, index) => STROKES[index]!,
            template: (row) =>
              chart.tooltipContent({
                indicator: 'dot',
                label: shortDate(row.date),
                payload: KEYS.map((key, index) => ({ dataKey: key, name: key, value: row[key], color: STROKES[index]!, payload: row })),
              }),
          }),
        },
        data,
      );
  });

  constructor() {
    const isMobile = injectIsMobile();
    effect(() => {
      if (isMobile()) this.timeRange.set('7d');
    });
  }

  protected choose(value: unknown): void {
    const range = RANGES.find((each) => each.value === value);
    if (range) this.timeRange.set(range.value);
  }
}
