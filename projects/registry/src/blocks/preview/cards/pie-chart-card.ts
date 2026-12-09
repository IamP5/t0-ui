import { Component } from '@angular/core';
import { Donut } from '@unovis/ts/components/donut';
import { SingleContainer } from '@unovis/ts/containers/single-container';
import { Badge } from '@/components/ui/badge/badge';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card/card';
import {
  ChartContainer,
  ChartLegendContent,
  ChartTooltip,
  type ChartConfig,
  type ChartFactory,
  type ChartPayloadItem,
} from '@/components/ui/chart/chart';
import { Progress } from '@/components/ui/progress/progress';

type Browser = 'chrome' | 'safari' | 'firefox' | 'edge';

interface Row {
  browser: Browser;
  visitors: number;
  fill: string;
}

const pieChartData: Row[] = [
  { browser: 'chrome', visitors: 275, fill: 'var(--color-chrome)' },
  { browser: 'safari', visitors: 200, fill: 'var(--color-safari)' },
  { browser: 'firefox', visitors: 287, fill: 'var(--color-firefox)' },
  { browser: 'edge', visitors: 173, fill: 'var(--color-edge)' },
];

const pieChartConfig = {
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
} satisfies ChartConfig;

const totalVisitors = pieChartData.reduce((sum, item) => sum + item.visitors, 0);
const topBrowser = pieChartData.reduce((max, item) => (item.visitors > max.visitors ? item : max));
const topBrowserShare = Math.round((topBrowser.visitors / totalVisitors) * 100);
const topBrowserLabel = pieChartConfig[topBrowser.browser].label;

// Recharts lists a legend by label, not in data order.
const legend: ChartPayloadItem[] = pieChartData
  .map((row) => ({ name: row.browser, value: row.visitors, color: row.fill, payload: row }))
  .sort((a, b) => pieChartConfig[a.name].label.localeCompare(pieChartConfig[b.name].label));

// Recharts draws the ring from 50px to 80% of the room the 190px box leaves: 5px on each side and the
// 28px legend come off first.
const INNER_RADIUS = 50;
const OUTER_RADIUS = 60.8;
// Recharts starts a pie at 3 o'clock and goes counterclockwise. Unovis starts at 12 and goes clockwise.
const ANGLE_RANGE: [number, number] = [Math.PI / 2, -1.5 * Math.PI];

const chart: ChartFactory = (element, context) =>
  new SingleContainer<Row[]>(
    element,
    {
      component: new Donut<Row>({
        value: (row) => row.visitors,
        color: (row) => row.fill,
        radius: OUTER_RADIUS,
        arcWidth: OUTER_RADIUS - INNER_RADIUS,
        angleRange: ANGLE_RANGE,
        centralLabel: totalVisitors.toLocaleString(),
        centralSubLabel: 'Visitors',
        // shadcn writes the two lines 16px above and 4px below the middle, which sets them 11px lower.
        centralLabelOffsetY: 11,
      }),
      tooltip: new ChartTooltip({
        triggers: {
          [Donut.selectors.segment]: ({ data }: { data: Row }) =>
            context.tooltipContent({
              hideLabel: true,
              payload: [{ name: data.browser, value: data.visitors, payload: data }],
            }),
        },
      }),
    },
    pieChartData,
  );

@Component({
  selector: 't0-pie-chart-card',
  imports: [
    Badge,
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
    ChartContainer,
    ChartLegendContent,
    Progress,
  ],
  template: `
    <div t0Card>
      <div t0CardHeader class="pb-0">
        <div t0CardTitle>Browser Share</div>
        <div t0CardDescription>January - June 2026</div>
        <div t0CardAction>
          <span t0Badge variant="outline">{{ topBrowserLabel }}</span>
        </div>
      </div>
      <div t0CardContent class="pt-0">
        <div
          t0ChartContainer
          [config]="config"
          [chart]="chart"
          label="Visitors by browser, January to June 2026, donut chart"
          class="mx-auto aspect-square max-h-[190px] [--vis-donut-central-label-font-size:1.5rem] [--vis-donut-central-label-font-weight:700] [--vis-donut-central-sub-label-font-size:0.75rem]"
        >
          <div t0ChartLegendContent [payload]="legend" nameKey="browser" class="translate-y-2"></div>
          <div class="sr-only">
            <table>
              <caption>
                Visitors by browser, January to June 2026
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
      <div t0CardFooter class="flex-col items-stretch gap-2">
        <div class="flex items-center text-xs">
          <span class="font-medium">{{ topBrowserLabel }}</span>
          <span class="ml-auto text-muted-foreground tabular-nums">{{ topBrowserShare }}%</span>
        </div>
        <div
          t0Progress
          [value]="topBrowserShare"
          [attr.aria-label]="topBrowserLabel + ' share of visitors'"
          class="**:data-[slot=progress-indicator]:bg-chart-3"
        ></div>
      </div>
    </div>
  `,
})
export class PieChartCard {
  protected readonly config = pieChartConfig;
  protected readonly data = pieChartData;
  protected readonly chart = chart;
  protected readonly legend = legend;
  protected readonly topBrowserLabel = topBrowserLabel;
  protected readonly topBrowserShare = topBrowserShare;
}
