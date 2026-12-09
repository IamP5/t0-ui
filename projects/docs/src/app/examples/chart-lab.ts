import { Component } from '@angular/core';
import { LucideMonitor, LucideSmartphone } from '@lucide/angular';
import { Area } from '@unovis/ts/components/area';
import { Axis } from '@unovis/ts/components/axis';
import { Donut } from '@unovis/ts/components/donut';
import { GroupedBar } from '@unovis/ts/components/grouped-bar';
import { Line } from '@unovis/ts/components/line';
import { RadialBar } from '@unovis/ts/components/radial-bar';
import { SingleContainer } from '@unovis/ts/containers/single-container';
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
  ChartTooltip,
  ChartTooltipContent,
  chartBands,
  chartTicks,
  type ChartConfig,
  type ChartContext,
  type ChartFactory,
  type ChartIndicator,
  type ChartPayloadItem,
} from '@/components/ui/chart/chart';

interface Month {
  month: string;
  desktop: number;
  mobile: number;
}

interface Browser {
  browser: 'chrome' | 'safari' | 'firefox' | 'edge' | 'other';
  visitors: number;
  fill: string;
}

type Series = 'desktop' | 'mobile';

const months: Month[] = [
  { month: 'January', desktop: 186, mobile: 80 },
  { month: 'February', desktop: 305, mobile: 200 },
  { month: 'March', desktop: 237, mobile: 120 },
  { month: 'April', desktop: 73, mobile: 190 },
  { month: 'May', desktop: 209, mobile: 130 },
  { month: 'June', desktop: 214, mobile: 140 },
];

const browsers: Browser[] = [
  { browser: 'chrome', visitors: 275, fill: 'var(--color-chrome)' },
  { browser: 'safari', visitors: 200, fill: 'var(--color-safari)' },
  { browser: 'firefox', visitors: 187, fill: 'var(--color-firefox)' },
  { browser: 'edge', visitors: 173, fill: 'var(--color-edge)' },
  { browser: 'other', visitors: 90, fill: 'var(--color-other)' },
];

const seriesConfig = {
  desktop: { label: 'Desktop', color: 'var(--chart-1)' },
  mobile: { label: 'Mobile', color: 'var(--chart-2)' },
} satisfies ChartConfig;

const browserConfig = {
  visitors: { label: 'Visitors' },
  chrome: { label: 'Chrome', color: 'var(--chart-1)' },
  safari: { label: 'Safari', color: 'var(--chart-2)' },
  firefox: { label: 'Firefox', color: 'var(--chart-3)' },
  edge: { label: 'Edge', color: 'var(--chart-4)' },
  other: { label: 'Other', color: 'var(--chart-5)' },
} satisfies ChartConfig;

const iconConfig = {
  desktop: { label: 'Desktop', color: 'var(--chart-1)', icon: LucideMonitor },
  mobile: { label: 'Mobile', color: 'var(--chart-2)', icon: LucideSmartphone },
} satisfies ChartConfig;

const themedConfig = {
  desktop: { label: 'Desktop', theme: { light: 'var(--chart-1)', dark: 'var(--chart-4)' } },
  mobile: { label: 'Mobile', theme: { light: 'var(--chart-2)', dark: 'var(--chart-5)' } },
} satisfies ChartConfig;

const keys: readonly Series[] = ['desktop', 'mobile'];
const colors = keys.map((key) => 'var(--color-' + key + ')');
const x = (_: Month, index: number) => index;
const y = keys.map((key) => (row: Month) => row[key]);
const bands = chartBands(months.length);
const yTicks = chartTicks(0, Math.max(...months.flatMap((row) => [row.desktop, row.mobile])));

const seriesPayload = (row?: Month): ChartPayloadItem[] =>
  keys.map((key) => ({
    dataKey: key,
    name: key,
    value: row?.[key],
    color: 'var(--color-' + key + ')',
    payload: row,
  }));

const browserPayload: ChartPayloadItem[] = browsers.map((row) => ({
  name: row.browser,
  value: row.visitors,
  color: row.fill,
  payload: row,
}));

const axes = () => ({
  xAxis: new Axis<Month>({
    type: 'x',
    gridLine: false,
    domainLine: false,
    tickLine: false,
    numTicks: months.length,
    tickFormat: (index) => months[Number(index)]?.month.slice(0, 3) ?? '',
  }),
  yAxis: new Axis<Month>({ type: 'y', domainLine: false, tickLine: false, tickFormat: () => '' }),
});

const crosshair = (chart: ChartContext, indicator: ChartIndicator, bars = false) =>
  new ChartCrosshair<Month>({
    ...(bars ? { getCircles: () => [] } : { color: colors }),
    template: (row) =>
      chart.tooltipContent({ indicator, label: row.month, payload: seriesPayload(row) }),
  });

const browserTooltip = (chart: ChartContext, selector: string) =>
  new ChartTooltip({
    triggers: {
      [selector]: ({ data }: { data: Browser }) =>
        chart.tooltipContent({
          hideLabel: true,
          nameKey: 'browser',
          payload: [{ name: 'visitors', value: data.visitors, payload: data }],
        }),
    },
  });

const mini: ChartFactory = (element, chart) =>
  new XYContainer<Month>(
    element,
    {
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
      xDomain: bands.xDomain,
      yDomain: [0, yTicks.at(-1)],
      components: [
        new GroupedBar<Month>({
          x,
          y: (row) => row.desktop,
          color: 'var(--color-desktop)',
          roundedCorners: 3,
          groupPadding: bands.groupPadding,
        }),
      ],
      crosshair: new ChartCrosshair<Month>({
        getCircles: () => [],
        template: (row) => chart.tooltipContent({ hideLabel: true, payload: seriesPayload(row).slice(0, 1) }),
      }),
    },
    months,
  );

const wide: ChartFactory = (element, chart) =>
  new XYContainer<Month>(
    element,
    {
      yDomain: [0, yTicks.at(-1)],
      components: [
        new Area<Month>({
          x,
          y: (row) => row.desktop,
          color: 'var(--color-desktop)',
          curveType: CurveType.Linear,
          opacity: 0.4,
          line: true,
          lineColor: 'var(--color-desktop)',
        }),
      ],
      crosshair: new ChartCrosshair<Month>({
        color: 'var(--color-desktop)',
        template: (row) =>
          chart.tooltipContent({ indicator: 'line', hideLabel: true, payload: seriesPayload(row).slice(0, 1) }),
      }),
    },
    months,
  );

const monthColumns = ['Month', 'Desktop', 'Mobile'];
const monthRows = months.map((row) => [row.month, row.desktop, row.mobile]);
const browserColumns = ['Browser', 'Visitors'];
const browserRows = browsers.map((row) => [browserConfig[row.browser].label, row.visitors]);

interface Kind {
  readonly title: string;
  readonly description: string;
  readonly label: string;
  readonly config: ChartConfig;
  readonly chart: ChartFactory;
  readonly legend: readonly ChartPayloadItem[];
  readonly legendAlign: 'top' | 'bottom';
  readonly nameKey?: string;
  readonly square: boolean;
  /** False hides the Crosshair line, as shadcn's bar charts do with `cursor={false}`. */
  readonly cursor?: boolean;
  readonly columns: readonly string[];
  readonly rows: readonly (readonly (string | number)[])[];
}

const kinds: readonly Kind[] = [
  {
    title: 'Area chart',
    description: 'Two stacked series, a natural curve, the legend below',
    label: 'Area chart of desktop and mobile visitors, January to June',
    config: seriesConfig,
    legend: seriesPayload(),
    legendAlign: 'bottom',
    square: false,
    columns: monthColumns,
    rows: monthRows,
    chart: (element, chart) =>
      new XYContainer<Month>(
        element,
        {
          ...axes(),
          components: [
            new Area<Month>({
              x,
              y,
              color: colors,
              curveType: CurveType.Natural,
              opacity: 0.4,
              line: true,
              lineColor: colors,
            }),
          ],
          crosshair: crosshair(chart, 'dot'),
        },
        months,
      ),
  },
  {
    title: 'Bar chart',
    description:
      'Two grouped series laid out by chartBands under the ticks of chartTicks, the legend above, no cursor line and no circle on a hovered bar',
    label: 'Bar chart of desktop and mobile visitors, January to June',
    config: seriesConfig,
    legend: seriesPayload(),
    legendAlign: 'top',
    square: false,
    cursor: false,
    columns: monthColumns,
    rows: monthRows,
    chart: (element, chart) =>
      new XYContainer<Month>(
        element,
        {
          ...axes(),
          xDomain: bands.xDomain,
          yDomain: [0, yTicks.at(-1)],
          yAxis: new Axis<Month>({
            type: 'y',
            domainLine: false,
            tickLine: false,
            tickValues: yTicks,
            tickFormat: () => '',
          }),
          components: [
            new GroupedBar<Month>({ x, y, color: colors, roundedCorners: 4, groupPadding: bands.groupPadding }),
          ],
          crosshair: crosshair(chart, 'dashed', true),
        },
        months,
      ),
  },
  {
    title: 'Line chart',
    description: 'Two series, colors from a light and a dark theme',
    label: 'Line chart of desktop and mobile visitors, January to June',
    config: themedConfig,
    legend: seriesPayload(),
    legendAlign: 'bottom',
    square: false,
    columns: monthColumns,
    rows: monthRows,
    chart: (element, chart) =>
      new XYContainer<Month>(
        element,
        {
          ...axes(),
          components: [
            new Line<Month>({ x, y, color: colors, curveType: CurveType.MonotoneX, lineWidth: 2 }),
          ],
          crosshair: crosshair(chart, 'line'),
        },
        months,
      ),
  },
  {
    title: 'Pie chart',
    description: 'One slice for each browser, named by nameKey',
    label: 'Pie chart of visitors by browser',
    config: browserConfig,
    legend: browserPayload,
    legendAlign: 'bottom',
    nameKey: 'browser',
    square: true,
    columns: browserColumns,
    rows: browserRows,
    chart: (element, chart) =>
      new SingleContainer<Browser[]>(
        element,
        {
          component: new Donut<Browser>({
            value: (row) => row.visitors,
            color: (row) => row.fill,
            arcWidth: 0,
          }),
          tooltip: browserTooltip(chart, Donut.selectors.segment),
        },
        browsers,
      ),
  },
  {
    title: 'Radial chart',
    description: 'One ring for each browser, with a label in the middle',
    label: 'Radial chart of visitors by browser',
    config: browserConfig,
    legend: browserPayload,
    legendAlign: 'bottom',
    nameKey: 'browser',
    square: true,
    columns: browserColumns,
    rows: browserRows,
    chart: (element, chart) =>
      new SingleContainer<Browser[]>(
        element,
        {
          component: new RadialBar<Browser>({
            value: (row) => row.visitors,
            color: (row) => row.fill,
            trackWidth: 12,
            cornerRadius: 6,
            centralLabel: '925',
            centralSubLabel: 'Visitors',
          }),
          tooltip: browserTooltip(chart, RadialBar.selectors.bar),
        },
        browsers,
      ),
  },
];

const indicators: readonly ChartIndicator[] = ['dot', 'line', 'dashed'];
const switches = [
  { hideLabel: false, hideIndicator: false, label: 'label and indicator' },
  { hideLabel: true, hideIndicator: false, label: 'no label' },
  { hideLabel: false, hideIndicator: true, label: 'no indicator' },
  { hideLabel: true, hideIndicator: true, label: 'no label, no indicator' },
];

@Component({
  selector: 'docs-chart-lab',
  imports: [
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
    ChartContainer,
    ChartLegendContent,
    ChartTooltipContent,
  ],
  template: `
    <div class="grid items-start gap-6 lg:grid-cols-2">
      @for (kind of kinds; track kind.title) {
        <div t0Card>
          <div t0CardHeader>
            <div t0CardTitle>{{ kind.title }}</div>
            <div t0CardDescription>{{ kind.description }}</div>
          </div>
          <div t0CardContent>
            <div
              t0ChartContainer
              [config]="kind.config"
              [chart]="kind.chart"
              [label]="kind.label"
              [cursor]="kind.cursor ?? true"
              [class]="kind.square ? 'mx-auto aspect-square max-h-[300px]' : ''"
            >
              <div
                t0ChartLegendContent
                [payload]="kind.legend"
                [nameKey]="kind.nameKey"
                [verticalAlign]="kind.legendAlign"
                class="flex-wrap gap-x-4 gap-y-1"
              ></div>
              <div class="sr-only">
                <table>
                  <caption>{{ kind.label }}</caption>
                  <thead>
                    <tr>
                      @for (column of kind.columns; track column) {
                        <th scope="col">{{ column }}</th>
                      }
                    </tr>
                  </thead>
                  <tbody>
                    @for (row of kind.rows; track row[0]) {
                      <tr>
                        @for (cell of row; track $index) {
                          @if ($first) {
                            <th scope="row">{{ cell }}</th>
                          } @else {
                            <td>{{ cell }}</td>
                          }
                        }
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      }

      <div t0Card>
        <div t0CardHeader>
          <div t0CardTitle>Small fixed size</div>
          <div t0CardDescription>A 96 by 32 bar chart on a container set to block, as shadcn's md:block does</div>
        </div>
        <div t0CardContent>
          <div
            t0ChartContainer
            [config]="series"
            [chart]="mini"
            [cursor]="false"
            label="Desktop visitors, January to June, small bar chart"
            class="block h-8 w-24"
          >
            <div class="sr-only">
              <table>
                <caption>Desktop visitors, January to June</caption>
                <thead>
                  <tr>
                    <th scope="col">Month</th>
                    <th scope="col">Desktop</th>
                  </tr>
                </thead>
                <tbody>
                  @for (row of months; track row.month) {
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

      <div t0Card>
        <div t0CardHeader>
          <div t0CardTitle>Sized by an aspect ratio</div>
          <div t0CardDescription>
            An area chart whose only size is aspect-[1/0.35]. It runs from edge to edge under the
            headroom of chartTicks, and its tooltip sits below and right of the pointer
          </div>
        </div>
        <div
          t0ChartContainer
          [config]="series"
          [chart]="wide"
          [cursor]="false"
          label="Desktop visitors, January to June, area chart"
          class="aspect-[1/0.35]"
        >
          <div class="sr-only">
            <table>
              <caption>Desktop visitors, January to June, as an area</caption>
              <thead>
                <tr>
                  <th scope="col">Month</th>
                  <th scope="col">Desktop</th>
                </tr>
              </thead>
              <tbody>
                @for (row of months; track row.month) {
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

      <div t0Card>
        <div t0CardHeader>
          <div t0CardTitle>Radar chart</div>
          <div t0CardDescription>Not available</div>
        </div>
        <div t0CardContent>
          Unovis 1.8.1 has no radar component, so t0-ui draws no radar chart.
        </div>
      </div>

      <div t0Card class="lg:col-span-2">
        <div t0CardHeader>
          <div t0CardTitle>Tooltip content</div>
          <div t0CardDescription>
            Every indicator, with and without the label and the indicator, then one series, icons, a
            formatter and a label formatter
          </div>
        </div>
        <div t0CardContent class="grid gap-4">
          <div
            t0ChartContainer
            [config]="series"
            class="aspect-auto flex-row flex-wrap items-start justify-start gap-4"
          >
            @for (indicator of indicators; track indicator) {
              @for (option of switches; track option.label) {
                <div
                  t0ChartTooltipContent
                  [indicator]="indicator"
                  [hideLabel]="option.hideLabel"
                  [hideIndicator]="option.hideIndicator"
                  [label]="indicator + ', ' + option.label"
                  [payload]="tooltipPayload"
                ></div>
              }
              <div
                t0ChartTooltipContent
                [indicator]="indicator"
                label="desktop"
                [payload]="onePayload"
              ></div>
            }
            <div
              t0ChartTooltipContent
              label="A formatter"
              [payload]="tooltipPayload"
              [formatter]="formatter"
            ></div>
            <div
              t0ChartTooltipContent
              label="March"
              [labelFormatter]="labelFormatter"
              [payload]="tooltipPayload"
              color="var(--chart-3)"
            ></div>
          </div>
          <div t0ChartContainer [config]="icons" class="aspect-auto flex-row justify-start">
            <div t0ChartTooltipContent label="Icons from the config" [payload]="tooltipPayload"></div>
          </div>
        </div>
      </div>

      <div t0Card class="lg:col-span-2">
        <div t0CardHeader>
          <div t0CardTitle>Legend content</div>
          <div t0CardDescription>Color squares, icons from the config, and icons hidden</div>
        </div>
        <div t0CardContent class="grid gap-2">
          <div t0ChartContainer [config]="series" class="aspect-auto">
            <div t0ChartLegendContent [payload]="tooltipPayload"></div>
          </div>
          <div t0ChartContainer [config]="icons" class="aspect-auto">
            <div t0ChartLegendContent [payload]="tooltipPayload"></div>
          </div>
          <div t0ChartContainer [config]="icons" class="aspect-auto">
            <div t0ChartLegendContent [payload]="tooltipPayload" hideIcon verticalAlign="top"></div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class ChartLab {
  protected readonly kinds = kinds;
  protected readonly mini = mini;
  protected readonly wide = wide;
  protected readonly months = months;
  protected readonly indicators = indicators;
  protected readonly switches = switches;
  protected readonly series = seriesConfig;
  protected readonly icons = iconConfig;
  protected readonly tooltipPayload = seriesPayload(months[2]);
  protected readonly onePayload = seriesPayload(months[2]).slice(0, 1);
  protected readonly formatter = (value: string | number, name: string | number) =>
    name + ': ' + value + ' visitors';
  protected readonly labelFormatter = (value: string | number | undefined) => value + ' 2024';
}
