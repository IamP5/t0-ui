import { Component } from '@angular/core';
import { Axis } from '@unovis/ts/components/axis';
import { GroupedBar } from '@unovis/ts/components/grouped-bar';
import { XYContainer } from '@unovis/ts/containers/xy-container';
import {
  ChartContainer,
  ChartCrosshair,
  ChartLegendContent,
  chartBands,
  chartTicks,
  type ChartConfig,
  type ChartFactory,
  type ChartPayloadItem,
} from '@/components/ui/chart/chart';

interface Row {
  month: string;
  desktop: number;
  mobile: number;
}

const chartData: Row[] = [
  { month: 'January', desktop: 186, mobile: 80 },
  { month: 'February', desktop: 305, mobile: 200 },
  { month: 'March', desktop: 237, mobile: 120 },
  { month: 'April', desktop: 73, mobile: 190 },
  { month: 'May', desktop: 209, mobile: 130 },
  { month: 'June', desktop: 214, mobile: 140 },
];

const chartConfig = {
  desktop: {
    label: 'Desktop',
    color: '#2563eb',
  },
  mobile: {
    label: 'Mobile',
    color: '#60a5fa',
  },
} satisfies ChartConfig;

const bands = chartBands(chartData.length);
const yTicks = chartTicks(0, Math.max(...chartData.flatMap((row) => [row.desktop, row.mobile])));

const series = ['desktop', 'mobile'] as const;

const payload = (row?: Row): ChartPayloadItem[] =>
  series.map((key) => ({
    dataKey: key,
    name: key,
    value: row?.[key],
    color: 'var(--color-' + key + ')',
    payload: row,
  }));

const barChart: ChartFactory = (element, chart) =>
  new XYContainer<Row>(
    element,
    {
      margin: { top: 5, right: 5, bottom: 5, left: 5 },
      xDomain: bands.xDomain,
      yDomain: [0, yTicks.at(-1)],
      components: [
        new GroupedBar<Row>({
          x: (_, index) => index,
          y: [(row) => row.desktop, (row) => row.mobile],
          color: ['var(--color-desktop)', 'var(--color-mobile)'],
          roundedCorners: 4,
          groupPadding: bands.groupPadding,
          barPadding: 0.1,
        }),
      ],
      xAxis: new Axis<Row>({
        type: 'x',
        gridLine: false,
        domainLine: false,
        tickLine: false,
        tickPadding: 10,
        numTicks: chartData.length,
        // Unovis keeps only the two ends of the axis on a chart under 250 px, and upstream labels every month there too.
        minMaxTicksOnlyWhenWidthIsLess: 0,
        tickFormat: (index) => chartData[Number(index)]?.month.slice(0, 3) ?? '',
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
        getCircles: () => [],
        template: (row) => chart.tooltipContent({ label: row.month, payload: payload(row) }),
      }),
    },
    chartData,
  );

@Component({
  selector: 'docs-chart-example-legend-demo',
  imports: [ChartContainer, ChartLegendContent],
  template: `
    <div
      t0ChartContainer
      [config]="config"
      [chart]="chart"
      label="Desktop and mobile users per month, January to June, bar chart"
      class="min-h-[200px] w-full"
    >
      <div t0ChartLegendContent [payload]="legend"></div>
      <div class="sr-only">
        <table>
          <caption>Desktop and mobile users per month, January to June</caption>
          <thead>
            <tr>
              <th scope="col">Month</th>
              <th scope="col">Desktop</th>
              <th scope="col">Mobile</th>
            </tr>
          </thead>
          <tbody>
            @for (row of data; track row.month) {
              <tr>
                <th scope="row">{{ row.month }}</th>
                <td>{{ row.desktop }}</td>
                <td>{{ row.mobile }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class ChartExampleLegendDemo {
  protected readonly config = chartConfig;
  protected readonly data = chartData;
  protected readonly chart = barChart;
  protected readonly legend = payload();
}
