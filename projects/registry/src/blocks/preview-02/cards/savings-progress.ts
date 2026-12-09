import { Component } from '@angular/core';
import { Donut } from '@unovis/ts/components/donut';
import { SingleContainer } from '@unovis/ts/containers/single-container';
import { Card, CardContent, CardFooter } from '@/components/ui/card/card';
import {
  ChartContainer,
  ChartTooltip,
  type ChartConfig,
  type ChartFactory,
} from '@/components/ui/chart/chart';
import { Separator } from '@/components/ui/separator/separator';

type Share = 'saved' | 'remaining';

interface Row {
  name: Share;
  value: number;
  fill: string;
}

const chartData: Row[] = [
  { name: 'saved', value: 24000, fill: 'var(--color-saved)' },
  { name: 'remaining', value: 6000, fill: 'var(--color-remaining)' },
];

const chartConfig = {
  saved: {
    label: 'Saved',
    color: 'var(--chart-2)',
  },
  remaining: {
    label: 'Remaining',
    color: 'var(--chart-1)',
  },
} satisfies ChartConfig;

const INNER_RADIUS = 70;
const OUTER_RADIUS = 95;

const chart: ChartFactory = (element, context) =>
  new SingleContainer<Row[]>(
    element,
    {
      component: new Donut<Row>({
        value: (row) => row.value,
        color: (row) => row.fill,
        radius: OUTER_RADIUS,
        arcWidth: OUTER_RADIUS - INNER_RADIUS,
        centralLabel: '$24,000',
        centralSubLabel: '80% of $30,000',
      }),
      tooltip: new ChartTooltip({
        triggers: {
          [Donut.selectors.segment]: ({ data }: { data: Row }) =>
            context.tooltipContent({
              hideLabel: true,
              payload: [{ name: data.name, value: data.value, payload: data }],
            }),
        },
      }),
    },
    chartData,
  );

@Component({
  selector: 't0-savings-progress',
  imports: [Card, CardContent, CardFooter, ChartContainer, Separator],
  template: `
    <div t0Card>
      <div t0CardContent>
        <div
          t0ChartContainer
          [config]="config"
          [chart]="chart"
          label="Savings goal, $24,000 saved of $30,000, donut chart"
          class="mx-auto aspect-square max-h-[220px] [--vis-donut-central-label-font-size:1.5rem] [--vis-donut-central-label-font-weight:700] [--vis-donut-central-sub-label-font-size:0.75rem]"
        >
          <div class="sr-only">
            <table>
              <caption>
                Savings goal of $30,000
              </caption>
              <thead>
                <tr>
                  <th scope="col">Share</th>
                  <th scope="col">Amount</th>
                </tr>
              </thead>
              <tbody>
                @for (row of data; track row.name) {
                  <tr>
                    <th scope="row">{{ config[row.name].label }}</th>
                    <td>{{ row.value }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <div t0CardFooter class="flex-col gap-0">
        <div class="flex w-full items-center justify-between py-3">
          <span class="text-sm text-muted-foreground">Projected Finish</span>
          <span class="text-sm font-semibold">October 2024</span>
        </div>
        <div t0Separator></div>
        <div class="flex w-full items-center justify-between py-3">
          <span class="text-sm text-muted-foreground">Monthly Average</span>
          <span class="text-sm font-semibold tabular-nums">$1,250</span>
        </div>
        <div t0Separator></div>
        <div class="flex w-full items-center justify-between py-3">
          <span class="text-sm text-muted-foreground">Top Contributor</span>
          <span class="text-sm font-semibold">Auto-Transfer</span>
        </div>
      </div>
    </div>
  `,
})
export class SavingsProgress {
  protected readonly config = chartConfig;
  protected readonly data = chartData;
  protected readonly chart = chart;
}
