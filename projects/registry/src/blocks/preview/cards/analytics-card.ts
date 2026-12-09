import { Component } from '@angular/core';
import { Area } from '@unovis/ts/components/area';
import { XYContainer } from '@unovis/ts/containers/xy-container';
import { CurveType } from '@unovis/ts/types/curve';
import { Badge } from '@/components/ui/badge/badge';
import { Button } from '@/components/ui/button/button';
import {
  Card,
  CardAction,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card/card';
import {
  ChartContainer,
  ChartCrosshair,
  chartTicks,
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

const chartConfig = {
  visitors: {
    label: 'Visitors',
    color: 'var(--chart-1)',
  },
} satisfies ChartConfig;

const color = 'var(--color-visitors)';
const yTicks = chartTicks(0, Math.max(...chartData.map((row) => row.visitors)));

const chart: ChartFactory = (element, context) =>
  new XYContainer<Row>(
    element,
    {
      margin: { left: 0, right: 0 },
      yDomain: [0, yTicks.at(-1)],
      components: [
        new Area<Row>({
          x: (_, index) => index,
          y: (row) => row.visitors,
          color,
          curveType: CurveType.Linear,
          opacity: 0.4,
          line: true,
          lineColor: color,
          lineWidth: 1,
        }),
      ],
      crosshair: new ChartCrosshair<Row>({
        color,
        template: (row) =>
          context.tooltipContent({
            indicator: 'line',
            hideLabel: true,
            payload: [
              { dataKey: 'visitors', name: 'visitors', value: row.visitors, color, payload: row },
            ],
          }),
      }),
    },
    chartData,
  );

@Component({
  selector: 't0-analytics-card',
  imports: [Badge, Button, Card, CardAction, CardDescription, CardHeader, CardTitle, ChartContainer],
  template: `
    <div t0Card class="mx-auto w-full max-w-sm data-[size=sm]:pb-0" size="sm">
      <div t0CardHeader>
        <div t0CardTitle>Analytics</div>
        <div t0CardDescription>418.2K Visitors <span t0Badge>+10%</span></div>
        <div t0CardAction>
          <button t0Button variant="outline" size="sm">View Analytics</button>
        </div>
      </div>
      <div
        t0ChartContainer
        [config]="config"
        [cursor]="false"
        [chart]="chart"
        label="Visitors per month, January to June, area chart"
        class="aspect-[1/0.35]"
      >
        <div class="sr-only">
          <table>
            <caption>
              Visitors per month, January to June
            </caption>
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
    </div>
  `,
})
export class AnalyticsCard {
  protected readonly config = chartConfig;
  protected readonly data = chartData;
  protected readonly chart = chart;
}
