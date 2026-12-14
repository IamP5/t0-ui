import { Component } from '@angular/core';
import { Line } from '@unovis/ts/components/line';
import { XYContainer } from '@unovis/ts/containers/xy-container';
import { CurveType } from '@unovis/ts/types/curve';
import {
  ChartContainer,
  ChartCrosshair,
  chartFrame,
  chartGrid,
  chartPayload,
  chartTicks,
  chartXAxis,
  type ChartConfig,
  type ChartFactory,
} from '@/components/ui/chart/chart';

interface Row {
  month: string;
  visitors: number;
}

const chartData: Row[] = [
  { month: 'January', visitors: 186 },
  { month: 'February', visitors: 305 },
  { month: 'March', visitors: 237 },
  { month: 'April', visitors: 73 },
  { month: 'May', visitors: 209 },
  { month: 'June', visitors: 214 },
];

const chartConfig = { visitors: { label: 'Visitors', color: '#2563eb' } } satisfies ChartConfig;

const ticks = chartTicks(0, Math.max(...chartData.map((row) => row.visitors)));

// Nothing here asks for the animation: the container plays it when the chart comes into view.
const lineChart: ChartFactory = (element, chart) =>
  new XYContainer<Row>(
    element,
    {
      ...chartFrame({ left: 12, right: 12 }),
      yDomain: [0, ticks.at(-1)],
      components: [
        new Line<Row>({
          x: (_, index) => index,
          y: (row) => row.visitors,
          color: 'var(--color-visitors)',
          curveType: CurveType.MonotoneX,
          lineWidth: 2,
        }),
      ],
      xAxis: chartXAxis<Row>({
        numTicks: chartData.length,
        tickFormat: (index) => chartData[Number(index)]?.month.slice(0, 3) ?? '',
      }),
      yAxis: chartGrid<Row>(ticks),
      crosshair: new ChartCrosshair<Row>({
        color: 'var(--color-visitors)',
        template: (row) => chart.tooltipContent({ label: row.month, payload: chartPayload(['visitors'], row) }),
      }),
    },
    chartData,
  );

@Component({
  selector: 'docs-chart-enter-demo',
  imports: [ChartContainer],
  template: `
    <div
      t0ChartContainer
      [config]="config"
      [chart]="chart"
      label="Visitors per month, January to June, line chart"
      class="min-h-[200px] w-full"
    >
      <div class="sr-only">
        <table>
          <caption>Visitors per month, January to June</caption>
          <thead>
            <tr>
              <th scope="col">Month</th>
              <th scope="col">Visitors</th>
            </tr>
          </thead>
          <tbody>
            @for (row of data; track row.month) {
              <tr>
                <th scope="row">{{ row.month }}</th>
                <td>{{ row.visitors }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class ChartEnterDemo {
  protected readonly config = chartConfig;
  protected readonly data = chartData;
  protected readonly chart = lineChart;
}
