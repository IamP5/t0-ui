import { Component, computed, inject } from '@angular/core';
import { Axis } from '@unovis/ts/components/axis';
import { GroupedBar } from '@unovis/ts/components/grouped-bar';
import { XYContainer } from '@unovis/ts/containers/xy-container';
import { PREVIEW_CONTEXT } from '@/blocks/preview-context';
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
  chartBands,
  chartTicks,
  type ChartConfig,
  type ChartFactory,
} from '@/components/ui/chart/chart';
import { Progress } from '@/components/ui/progress/progress';
import { Separator } from '@/components/ui/separator/separator';

interface Row {
  hour: string;
  usage: number;
}

const chartData: Row[] = [
  { hour: '6a', usage: 1.2 },
  { hour: '8a', usage: 2.8 },
  { hour: '10a', usage: 3.1 },
  { hour: '12p', usage: 2.4 },
  { hour: '2p', usage: 3.4 },
  { hour: '4p', usage: 2.9 },
  { hour: '6p', usage: 3.8 },
  { hour: '8p', usage: 3.2 },
];

const chartConfig = {
  usage: {
    label: 'Usage (kW)',
    color: 'var(--chart-2)',
  },
} satisfies ChartConfig;

const color = 'var(--color-usage)';
const bands = chartBands(chartData.length);
const yTicks = chartTicks(0, Math.max(...chartData.map((row) => row.usage)));

@Component({
  selector: 't0-power-usage',
  imports: [
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
    ChartContainer,
    Progress,
    Separator,
  ],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Power Usage</div>
        <div t0CardDescription>Whole Home</div>
      </div>
      <div t0CardContent class="flex flex-col gap-4">
        <div
          t0ChartContainer
          [config]="config"
          [cursor]="false"
          [chart]="chart()"
          label="Whole home power usage in kilowatts by hour, 6 a.m. to 8 p.m., bar chart"
          class="h-[140px] w-full"
        >
          <div class="sr-only">
            <table>
              <caption>
                Whole home power usage by hour, 6 a.m. to 8 p.m.
              </caption>
              <thead>
                <tr>
                  <th scope="col">Hour</th>
                  <th scope="col">Usage (kW)</th>
                </tr>
              </thead>
              <tbody>
                @for (row of data; track row.hour) {
                  <tr>
                    <th scope="row">{{ row.hour }}</th>
                    <td>{{ row.usage }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
        <div t0Separator></div>
        <div class="grid grid-cols-2 gap-4">
          <div class="flex flex-col gap-0.5">
            <span class="text-sm text-muted-foreground">Currently Using</span>
            <span class="text-lg font-semibold tabular-nums">3.4 kW</span>
          </div>
          <div class="flex flex-col gap-0.5">
            <span class="text-sm text-muted-foreground">Solar Gen</span>
            <span class="text-lg font-semibold text-chart-1 tabular-nums">+1.2 kW</span>
          </div>
        </div>
      </div>
      <div t0CardFooter class="flex-col items-start gap-1">
        <span class="text-sm text-muted-foreground">Battery Level</span>
        <div class="flex w-full items-center gap-2">
          <div t0Progress [value]="85" aria-label="Battery Level" class="flex-1"></div>
          <span class="text-sm font-medium tabular-nums">85%</span>
        </div>
      </div>
    </div>
  `,
})
export class PowerUsage {
  private readonly context = inject(PREVIEW_CONTEXT);

  protected readonly config = chartConfig;
  protected readonly data = chartData;

  protected readonly chart = computed<ChartFactory>(() => {
    const roundedCorners = this.context().rounded ? 4 : 0;
    return (element, chart) =>
      new XYContainer<Row>(
        element,
        {
          // Recharts gives the x axis 30px. Unovis gives it the tick padding and 20px.
          margin: { left: 0, right: 0, top: 4, bottom: 5.5 },
          xDomain: bands.xDomain,
          yDomain: [0, yTicks.at(-1)],
          components: [
            new GroupedBar<Row>({
              x: (_, index) => index,
              y: (row) => row.usage,
              color,
              roundedCorners,
              groupPadding: bands.groupPadding,
            }),
          ],
          xAxis: new Axis<Row>({
            type: 'x',
            gridLine: false,
            domainLine: false,
            tickLine: false,
            tickPadding: 4.5,
            numTicks: chartData.length,
            tickFormat: (index) => chartData[Number(index)]?.hour ?? '',
          }),
          crosshair: new ChartCrosshair<Row>({
            getCircles: () => [],
            template: (row) =>
              chart.tooltipContent({
                hideLabel: true,
                payload: [{ dataKey: 'usage', name: 'usage', value: row.usage, color, payload: row }],
              }),
          }),
        },
        chartData,
      );
  });
}
