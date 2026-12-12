import { Component } from '@angular/core';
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
  chartFrame,
  chartTicks,
  chartXAxis,
  type ChartConfig,
  type ChartFactory,
} from '@/components/ui/chart/chart';
import { PlotTooltip, RoundedStackedBar, openAt } from './open-tooltip';

interface Row {
  date: string;
  running: number;
  swimming: number;
}

const chartData: Row[] = [
  { date: '2024-07-15', running: 450, swimming: 300 },
  { date: '2024-07-16', running: 380, swimming: 420 },
  { date: '2024-07-17', running: 520, swimming: 120 },
  { date: '2024-07-18', running: 140, swimming: 550 },
  { date: '2024-07-19', running: 600, swimming: 350 },
  { date: '2024-07-20', running: 480, swimming: 400 },
];

const chartConfig = {
  running: {
    label: 'Running',
    color: 'var(--chart-1)',
  },
  swimming: {
    label: 'Swimming',
    color: 'var(--chart-2)',
  },
} satisfies ChartConfig;

// The stack from the bottom up, which is the order of upstream's `<Bar>` elements.
const series = ['running', 'swimming'] as const;
const bands = chartBands(chartData.length);
const yTicks = chartTicks(0, Math.max(...chartData.map((row) => row.running + row.swimming)));
const weekday = (row: Row | undefined) =>
  row ? new Date(row.date).toLocaleDateString('en-US', { weekday: 'short' }) : '';

// shadcn's `formatter` returns markup, which `ChartTooltipContent` writes as text: the tooltip is that markup.
const tooltipContent = (row: Row): string =>
  `<div class="grid min-w-32 items-start gap-1.5 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs shadow-xl w-[180px]"><div class="grid gap-1.5">${series
    .map(
      (key, index) =>
        `<div class="flex w-full flex-wrap items-stretch gap-2 [&>svg]:h-2.5 [&>svg]:w-2.5 [&>svg]:text-muted-foreground items-center"><div class="h-2.5 w-2.5 shrink-0 rounded-[2px] bg-(--color-bg)" style="--color-bg: var(--color-${key})"></div>${chartConfig[key].label}<div class="ml-auto flex items-baseline gap-0.5 font-mono font-medium text-foreground tabular-nums">${row[key]}<span class="font-normal text-muted-foreground">kcal</span></div>${
          // Add this after the last item
          index === 1
            ? `<div class="mt-1.5 flex basis-full items-center border-t pt-1.5 text-xs font-medium text-foreground">Total<div class="ml-auto flex items-baseline gap-0.5 font-mono font-medium text-foreground tabular-nums">${row.running + row.swimming}<span class="font-normal text-muted-foreground">kcal</span></div></div>`
            : ''
        }</div>`,
    )
    .join('')}</div></div>`;

// Upstream opens the tooltip of the second day on load, with `defaultIndex={1}`.
const chart: ChartFactory = (element, _context) => {
  const tooltip = new PlotTooltip();
  return new XYContainer<Row>(
    element,
    {
      ...chartFrame(),
      xDomain: bands.xDomain,
      yDomain: [0, yTicks.at(-1)],
      components: [
        new RoundedStackedBar<Row>(
          {
            x: (_, index) => index,
            y: series.map((key) => (row: Row) => row[key]),
            color: series.map((key) => `var(--color-${key})`),
            barPadding: bands.groupPadding,
          },
          [
            [0, 0, 4, 4],
            [4, 4, 0, 0],
          ],
        ),
      ],
      xAxis: chartXAxis<Row>({
        numTicks: chartData.length,
        // Recharts' `tickMargin={10}`, 2px more than the 8px `chartXAxis` is set for.
        tickPadding: 8.5,
        tickFormat: (index) => weekday(chartData[Number(index)]),
      }),
      tooltip,
      crosshair: new ChartCrosshair<Row>({
        tooltip,
        getCircles: () => [],
        template: (row) => tooltipContent(row),
      }),
      onRenderComplete: openAt(element, tooltip, 1, chartData.length, () => tooltipContent(chartData[1])),
    },
    chartData,
  );
};

@Component({
  selector: 'docs-chart-tooltip-advanced',
  imports: [Card, CardContent, CardDescription, CardHeader, CardTitle, ChartContainer],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Tooltip - Advanced</div>
        <div t0CardDescription>Tooltip with custom formatter and total.</div>
      </div>
      <div t0CardContent>
        <div
          t0ChartContainer
          [config]="config"
          [cursor]="false"
          [chart]="chart"
          label="Running and swimming per day, July 15 to 20, 2024, stacked bar chart"
        >
          <div class="sr-only">
            <table>
              <caption>
                Running and swimming per day, July 15 to 20, 2024
              </caption>
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">Running</th>
                  <th scope="col">Swimming</th>
                </tr>
              </thead>
              <tbody>
                @for (row of data; track row.date) {
                  <tr>
                    <th scope="row">{{ row.date }}</th>
                    <td>{{ row.running }}</td>
                    <td>{{ row.swimming }}</td>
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
export class ChartTooltipAdvanced {
  protected readonly config = chartConfig;
  protected readonly data = chartData;
  protected readonly chart = chart;
}
