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
  chartPayload,
  chartTicks,
  chartXAxis,
  type ChartContext,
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

const tooltipContent = (context: ChartContext, row: Row) =>
  context.tooltipContent({
    label: row.date,
    labelFormatter: (value) =>
      new Date(value ?? '').toLocaleDateString('en-US', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
    payload: chartPayload(series, row),
  });

// Upstream opens the tooltip of the second day on load, with `defaultIndex={1}`.
const chart: ChartFactory = (element, context) => {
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
        template: (row) => tooltipContent(context, row),
      }),
      onRenderComplete: openAt(element, tooltip, 1, chartData.length, () => tooltipContent(context, chartData[1])),
    },
    chartData,
  );
};

@Component({
  selector: 'docs-chart-tooltip-label-formatter',
  imports: [Card, CardContent, CardDescription, CardHeader, CardTitle, ChartContainer],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Tooltip - Label Formatter</div>
        <div t0CardDescription>Tooltip with label formatter.</div>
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
export class ChartTooltipLabelFormatter {
  protected readonly config = chartConfig;
  protected readonly data = chartData;
  protected readonly chart = chart;
}
