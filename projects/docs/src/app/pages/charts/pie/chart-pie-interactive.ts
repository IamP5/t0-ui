import { Component, computed, signal } from '@angular/core';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card/card';
import {
  ChartContainer,
  ChartStyle,
  type ChartConfig,
  type ChartFactory,
} from '@/components/ui/chart/chart';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select/select';
import { PopupLazy } from '@/lib/popup';
import { chartPie } from './pie';

type Month = 'january' | 'february' | 'march' | 'april' | 'may';

interface Row {
  month: Month;
  desktop: number;
  fill: string;
}

const desktopData: Row[] = [
  { month: 'january', desktop: 186, fill: 'var(--color-january)' },
  { month: 'february', desktop: 305, fill: 'var(--color-february)' },
  { month: 'march', desktop: 237, fill: 'var(--color-march)' },
  { month: 'april', desktop: 173, fill: 'var(--color-april)' },
  { month: 'may', desktop: 209, fill: 'var(--color-may)' },
];

const chartConfig = {
  visitors: {
    label: 'Visitors',
  },
  desktop: {
    label: 'Desktop',
  },
  mobile: {
    label: 'Mobile',
  },
  january: {
    label: 'January',
    color: 'var(--chart-1)',
  },
  february: {
    label: 'February',
    color: 'var(--chart-2)',
  },
  march: {
    label: 'March',
    color: 'var(--chart-3)',
  },
  april: {
    label: 'April',
    color: 'var(--chart-4)',
  },
  may: {
    label: 'May',
    color: 'var(--chart-5)',
  },
} satisfies ChartConfig;

const months = desktopData.map((item) => ({ value: item.month, label: chartConfig[item.month].label }));

// The card carries the colors, as upstream's does with `data-chart` and `ChartStyle`, so the swatches of the select
// have them too.
@Component({
  selector: 'docs-chart-pie-interactive',
  imports: [
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
    ChartContainer,
    ChartStyle,
    PopupLazy,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
  ],
  template: `
    <div t0Card [attr.data-chart]="id" class="flex flex-col">
      <span t0ChartStyle [id]="id" [config]="config"></span>
      <div t0CardHeader class="flex-row items-start space-y-0 pb-0">
        <div class="grid gap-1">
          <div t0CardTitle>Pie Chart - Interactive</div>
          <div t0CardDescription>January - June 2024</div>
        </div>
        <ng-container
          t0Select
          [items]="months"
          [value]="activeMonth()"
          (valueChange)="choose($event)"
        >
          <!-- Upstream's h-7 loses to its trigger's own data-[size=default]:h-9, so the trigger keeps its default height. -->
          <button
            t0SelectTrigger
            class="ml-auto w-[130px] rounded-lg pl-2.5"
            aria-label="Select a value"
          >
            <span t0SelectValue #selected="uiSelectValue">
              @if (selected.state().placeholder) {
                Select month
              } @else {
                <div class="flex items-center gap-2 text-xs">
                  <span
                    class="flex h-3 w-3 shrink-0 rounded-xs"
                    [style.background-color]="'var(--color-' + selected.state().value + ')'"
                  ></span>
                  {{ selected.state().label }}
                </div>
              }
            </span>
          </button>
          <div t0SelectContent align="end" class="rounded-xl">
            <ng-container *t0PopupLazy>
              @for (month of months; track month.value) {
                <div t0SelectItem [value]="month.value" class="rounded-lg [&_span]:flex">
                  <div class="flex items-center gap-2 text-xs">
                    <span
                      class="flex h-3 w-3 shrink-0 rounded-xs"
                      [style.background-color]="'var(--color-' + month.value + ')'"
                    ></span>
                    {{ month.label }}
                  </div>
                </div>
              }
            </ng-container>
          </div>
        </ng-container>
      </div>
      <div t0CardContent class="flex flex-1 justify-center pb-0">
        <div
          t0ChartContainer
          [id]="'pie-interactive'"
          [config]="config"
          [chart]="chart()"
          label="Desktop visitors per month, January to May, donut chart with the chosen month drawn larger"
          class="mx-auto aspect-square w-full max-w-[300px]"
        >
          <div class="sr-only">
            <table>
              <caption>
                Desktop visitors per month, January to May
              </caption>
              <thead>
                <tr>
                  <th scope="col">Month</th>
                  <th scope="col">Desktop</th>
                </tr>
              </thead>
              <tbody>
                @for (row of data; track row.month) {
                  <tr>
                    <th scope="row">{{ config[row.month].label }}</th>
                    <td>{{ row.desktop }}</td>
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
export class ChartPieInteractive {
  protected readonly id = 'pie-interactive';
  protected readonly config = chartConfig;
  protected readonly data = desktopData;
  protected readonly months = months;
  protected readonly activeMonth = signal<Month>(desktopData[0].month);

  private readonly activeIndex = computed(() =>
    desktopData.findIndex((item) => item.month === this.activeMonth()),
  );

  protected readonly chart = computed<ChartFactory>(() => {
    const activeIndex = this.activeIndex();
    return (element, context) =>
      chartPie<Row>(element, {
        data: desktopData,
        value: (row) => row.desktop,
        innerRadius: 60,
        active: {
          index: activeIndex,
          sectors: (inner, outer) => [
            [inner, outer + 10],
            [outer + 12, outer + 25],
          ],
        },
        center: { value: desktopData[activeIndex].desktop.toLocaleString(), label: 'Visitors' },
        tooltip: (row) =>
          context.tooltipContent({
            hideLabel: true,
            payload: [{ name: row.month, dataKey: 'desktop', value: row.desktop, payload: row }],
          }),
      });
  });

  protected choose(value: unknown): void {
    const month = desktopData.find((item) => item.month === value)?.month;
    if (month) this.activeMonth.set(month);
  }
}
