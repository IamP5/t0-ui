import { Component } from '@angular/core';
import { StackedBar } from '@unovis/ts/components/stacked-bar';
import { XYContainer } from '@unovis/ts/containers/xy-container';
import { Badge } from '@/components/ui/badge/badge';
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
  chartBands,
  chartTicks,
  type ChartConfig,
  type ChartFactory,
} from '@/components/ui/chart/chart';

interface Row {
  hour: string;
  deep: number;
  light: number;
  rem: number;
}

type Stage = 'deep' | 'light' | 'rem';

const sleepChartData: Row[] = [
  { hour: '10pm', deep: 0, light: 30, rem: 0 },
  { hour: '11pm', deep: 20, light: 10, rem: 0 },
  { hour: '12am', deep: 40, light: 0, rem: 10 },
  { hour: '1am', deep: 30, light: 5, rem: 15 },
  { hour: '2am', deep: 10, light: 20, rem: 30 },
  { hour: '3am', deep: 25, light: 10, rem: 20 },
  { hour: '4am', deep: 15, light: 25, rem: 10 },
  { hour: '5am', deep: 5, light: 35, rem: 15 },
  { hour: '6am', deep: 0, light: 20, rem: 25 },
];

const sleepChartConfig = {
  deep: {
    label: 'Deep',
    color: 'var(--chart-1)',
  },
  light: {
    label: 'Light',
    color: 'var(--chart-2)',
  },
  rem: {
    label: 'REM',
    color: 'var(--chart-3)',
  },
} satisfies ChartConfig;

const stages: readonly Stage[] = ['deep', 'light', 'rem'];
const yTicks = chartTicks(
  0,
  Math.max(...sleepChartData.map((row) => stages.reduce((sum, stage) => sum + row[stage], 0))),
);

const chart: ChartFactory = (element) =>
  new XYContainer<Row>(
    element,
    {
      margin: { left: 0, right: 0, top: 0, bottom: 0 },
      xDomain: chartBands(sleepChartData.length).xDomain,
      yDomain: [0, yTicks.at(-1)],
      components: [
        new StackedBar<Row>({
          x: (_, index) => index,
          y: stages.map((stage) => (row: Row) => row[stage]),
          color: stages.map((stage) => 'var(--color-' + stage + ')'),
          barWidth: 16,
          roundedCorners: 2,
        }),
      ],
    },
    sleepChartData,
  );

@Component({
  selector: 't0-sleep-report',
  imports: [
    Badge,
    Button,
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
    ChartContainer,
  ],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Sleep Report</div>
        <div t0CardDescription>Last night · 7h 24m</div>
      </div>
      <div t0CardContent class="flex flex-col gap-3">
        <div
          t0ChartContainer
          [config]="config"
          [chart]="chart"
          label="Minutes of deep, light and REM sleep per hour, 10pm to 6am, stacked bar chart"
          class="h-32 w-full"
        >
          <div class="sr-only">
            <table>
              <caption>
                Minutes of deep, light and REM sleep per hour, 10pm to 6am
              </caption>
              <thead>
                <tr>
                  <th scope="col">Hour</th>
                  <th scope="col">Deep</th>
                  <th scope="col">Light</th>
                  <th scope="col">REM</th>
                </tr>
              </thead>
              <tbody>
                @for (row of data; track row.hour) {
                  <tr>
                    <th scope="row">{{ row.hour }}</th>
                    <td>{{ row.deep }}</td>
                    <td>{{ row.light }}</td>
                    <td>{{ row.rem }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
        <div class="grid grid-cols-4 gap-2">
          @for (s of stats; track s.label) {
            <div class="text-center">
              <div class="text-sm font-medium tabular-nums">{{ s.value }}</div>
              <div class="text-xs text-muted-foreground">{{ s.label }}</div>
            </div>
          }
        </div>
      </div>
      <div t0CardFooter>
        <span t0Badge variant="outline">Good</span>
        <button t0Button variant="outline" size="sm" class="ml-auto" aria-label="Sleep details">Details</button>
      </div>
    </div>
  `,
})
export class SleepReport {
  protected readonly config = sleepChartConfig;
  protected readonly data = sleepChartData;
  protected readonly chart = chart;
  protected readonly stats = [
    { label: 'Deep', value: '2h 10m' },
    { label: 'Light', value: '3h 48m' },
    { label: 'REM', value: '1h 26m' },
    { label: 'Score', value: '84' },
  ];
}
