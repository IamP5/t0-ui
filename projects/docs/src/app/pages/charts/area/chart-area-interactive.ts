import { Component, computed, signal } from '@angular/core';
import { Area } from '@unovis/ts/components/area';
import { XYContainer } from '@unovis/ts/containers/xy-container';
import { CurveType } from '@unovis/ts/types/curve';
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
  ChartLegendContent,
  chartFrame,
  chartGrid,
  chartPayload,
  chartTicks,
  chartXAxis,
  type ChartConfig,
  type ChartFactory,
} from '@/components/ui/chart/chart';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select/select';
import { PopupLazy } from '@/lib/popup';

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
    color: 'var(--chart-1)',
  },
  mobile: {
    label: 'Mobile',
    color: 'var(--chart-2)',
  },
} satisfies ChartConfig;

const timeRanges = [
  { label: 'Last 3 months', value: '90d' },
  { label: 'Last 30 days', value: '30d' },
  { label: 'Last 7 days', value: '7d' },
];

// The areas from the bottom of the stack up, which is the order of upstream's `<Area>` elements.
const series = ['mobile', 'desktop'] as const;
// Recharts lists a legend by name.
const legend = chartPayload<Row>([...series].sort());

const svgDefs = `
  <linearGradient id="fillDesktop" x1="0" y1="0" x2="0" y2="1">
    <stop offset="5%" stop-color="var(--color-desktop)" stop-opacity="0.8" />
    <stop offset="95%" stop-color="var(--color-desktop)" stop-opacity="0.1" />
  </linearGradient>
  <linearGradient id="fillMobile" x1="0" y1="0" x2="0" y2="1">
    <stop offset="5%" stop-color="var(--color-mobile)" stop-opacity="0.8" />
    <stop offset="95%" stop-color="var(--color-mobile)" stop-opacity="0.1" />
  </linearGradient>
`;

// A date with no time is midnight UTC. Upstream formats it in the visitor's time zone, which names the day
// before it west of Greenwich.
const formatDate = (value: string | undefined) =>
  value
    ? new Date(value).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC',
      })
    : '';

// Upstream gives the header `py-5`, and the rule of its CardHeader for a header with a border, the card's
// spacing under it, still wins there. Here a class given to a part replaces the part's own, so the header
// names that padding itself.
@Component({
  selector: 'docs-chart-area-interactive',
  imports: [
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
    ChartContainer,
    ChartLegendContent,
    PopupLazy,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
  ],
  template: `
    <div t0Card class="pt-0">
      <div
        t0CardHeader
        class="flex items-center gap-2 space-y-0 border-b pt-5 pb-(--card-spacing) sm:flex-row"
      >
        <div class="grid flex-1 gap-1">
          <div t0CardTitle>Area Chart - Interactive</div>
          <div t0CardDescription>Showing total visitors for the last 3 months</div>
        </div>
        <ng-container
          t0Select
          [items]="timeRanges"
          [value]="timeRange()"
          (valueChange)="choose($event)"
        >
          <button
            t0SelectTrigger
            class="hidden w-[160px] rounded-lg sm:ml-auto sm:flex"
            aria-label="Select a value"
          >
            <span t0SelectValue placeholder="Last 3 months"></span>
          </button>
          <div t0SelectContent class="rounded-xl">
            <ng-container *t0PopupLazy>
              @for (range of timeRanges; track range.value) {
                <div t0SelectItem [value]="range.value" class="rounded-lg">{{ range.label }}</div>
              }
            </ng-container>
          </div>
        </ng-container>
      </div>
      <div t0CardContent class="px-2 pt-4 sm:px-6 sm:pt-6">
        <div
          t0ChartContainer
          [config]="config"
          [cursor]="false"
          [chart]="chart()"
          label="Desktop and mobile visitors per day, stacked area chart"
          class="aspect-auto h-[250px] w-full"
        >
          <div t0ChartLegendContent [payload]="legend"></div>
          <div class="sr-only">
            <table>
              <caption>
                Desktop and mobile visitors per day
              </caption>
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">Desktop</th>
                  <th scope="col">Mobile</th>
                </tr>
              </thead>
              <tbody>
                @for (row of data(); track row.date) {
                  <tr>
                    <th scope="row">{{ row.date }}</th>
                    <td>{{ row.desktop }}</td>
                    <td>{{ row.mobile }}</td>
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
  protected readonly config = chartConfig;
  protected readonly timeRanges = timeRanges;
  protected readonly legend = legend;
  protected readonly timeRange = signal('90d');

  protected readonly data = computed(() => {
    const referenceDate = new Date('2024-06-30');
    let daysToSubtract = 90;
    if (this.timeRange() === '30d') {
      daysToSubtract = 30;
    } else if (this.timeRange() === '7d') {
      daysToSubtract = 7;
    }
    const startDate = new Date(referenceDate);
    startDate.setDate(startDate.getDate() - daysToSubtract);
    return chartData.filter((item) => new Date(item.date) >= startDate);
  });

  protected readonly chart = computed<ChartFactory>(() => {
    const data = this.data();
    const yTicks = chartTicks(0, Math.max(...data.map((row) => row.mobile + row.desktop)));
    // Recharts keeps the label of the last day and drops others to make room. The days count up to zero here, so
    // the round numbers Unovis labels always have the last day among them.
    const last = data.length - 1;
    return (element, context) =>
      new XYContainer<Row>(
        element,
        {
          ...chartFrame(),
          yDomain: [0, yTicks.at(-1)],
          svgDefs,
          components: [
            new Area<Row>({
              x: (_, index) => index - last,
              y: series.map((key) => (row: Row) => row[key]),
              color: series.map((key) => `url(#fill${key === 'desktop' ? 'Desktop' : 'Mobile'})`),
              curveType: CurveType.Natural,
              opacity: 0.6,
              line: true,
              lineColor: series.map((key) => `var(--color-${key})`),
              lineWidth: 1,
            }),
          ],
          xAxis: chartXAxis<Row>({
            // Recharts keeps the labels 32px apart at least. Unovis takes the distance from one tick to the next.
            tickSpacing: 70,
            // Recharts drops a label that would hang over the edge of the drawing. Unovis draws every label, so the
            // first and the last day turn inwards.
            tickTextAlign: (day) =>
              Number(day) === -last ? 'left' : Number(day) === 0 ? 'right' : 'center',
            tickFormat: (day) => formatDate(data[last + Number(day)]?.date),
          }),
          yAxis: chartGrid<Row>(yTicks),
          crosshair: new ChartCrosshair<Row>({
            color: series.map((key) => `var(--color-${key})`),
            template: (row) =>
              context.tooltipContent({
                indicator: 'dot',
                label: row.date,
                labelFormatter: (value) => formatDate(String(value)),
                payload: chartPayload(series, row),
              }),
          }),
        },
        data,
      );
  });

  protected choose(value: unknown): void {
    if (typeof value === 'string') this.timeRange.set(value);
  }
}
