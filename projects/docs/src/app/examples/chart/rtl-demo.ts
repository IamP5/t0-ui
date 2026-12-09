import { Component, computed } from '@angular/core';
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
import { injectTranslation, type Translations } from '../../docs/preview/language';

type Month = 'january' | 'february' | 'march' | 'april' | 'may' | 'june';

const translations: Translations<Record<Month | 'month' | 'desktop' | 'mobile' | 'caption' | 'label', string>> = {
  en: {
    dir: 'ltr',
    values: {
      january: 'January',
      february: 'February',
      march: 'March',
      april: 'April',
      may: 'May',
      june: 'June',
      month: 'Month',
      desktop: 'Desktop',
      mobile: 'Mobile',
      caption: 'Desktop and mobile users per month, January to June',
      label: 'Desktop and mobile users per month, January to June, bar chart',
    },
  },
  ar: {
    dir: 'rtl',
    values: {
      january: 'يناير',
      february: 'فبراير',
      march: 'مارس',
      april: 'أبريل',
      may: 'مايو',
      june: 'يونيو',
      month: 'الشهر',
      desktop: 'سطح المكتب',
      mobile: 'الجوال',
      caption: 'مستخدمو سطح المكتب والجوال شهريًا، من يناير إلى يونيو',
      label: 'مستخدمو سطح المكتب والجوال شهريًا، من يناير إلى يونيو، مخطط شريطي',
    },
  },
  he: {
    dir: 'rtl',
    values: {
      january: 'ינואר',
      february: 'פברואר',
      march: 'מרץ',
      april: 'אפריל',
      may: 'מאי',
      june: 'יוני',
      month: 'חודש',
      desktop: 'מחשב',
      mobile: 'נייד',
      caption: 'משתמשי מחשב ונייד לפי חודש, ינואר עד יוני',
      label: 'משתמשי מחשב ונייד לפי חודש, ינואר עד יוני, תרשים עמודות',
    },
  },
};

interface Row {
  month: Month;
  desktop: number;
  mobile: number;
}

const chartData: Row[] = [
  { month: 'january', desktop: 186, mobile: 80 },
  { month: 'february', desktop: 305, mobile: 200 },
  { month: 'march', desktop: 237, mobile: 120 },
  { month: 'april', desktop: 73, mobile: 190 },
  { month: 'may', desktop: 209, mobile: 130 },
  { month: 'june', desktop: 214, mobile: 140 },
];

const series = ['desktop', 'mobile'] as const;
const bands = chartBands(chartData.length);
const yTicks = chartTicks(0, Math.max(...chartData.flatMap((row) => [row.desktop, row.mobile])));

const payload = (row?: Row): ChartPayloadItem[] =>
  series.map((key) => ({
    dataKey: key,
    name: key,
    value: row?.[key],
    color: 'var(--color-' + key + ')',
    payload: row,
  }));

@Component({
  selector: 'docs-chart-rtl-demo',
  imports: [ChartContainer, ChartLegendContent],
  template: `
    <div
      t0ChartContainer
      [config]="config()"
      [chart]="chart()"
      [label]="t().label"
      [attr.dir]="dir()"
      class="min-h-[200px] w-full"
    >
      <div t0ChartLegendContent [payload]="legend"></div>
      <div class="sr-only">
        <table>
          <caption>{{ t().caption }}</caption>
          <thead>
            <tr>
              <th scope="col">{{ t().month }}</th>
              <th scope="col">{{ t().desktop }}</th>
              <th scope="col">{{ t().mobile }}</th>
            </tr>
          </thead>
          <tbody>
            @for (row of data; track row.month) {
              <tr>
                <th scope="row">{{ t()[row.month] }}</th>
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
export class ChartRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly t = this.#translation.t;
  protected readonly data = chartData;
  protected readonly legend = payload();

  protected readonly config = computed(
    () =>
      ({
        desktop: { label: this.t().desktop, color: 'var(--chart-2)' },
        mobile: { label: this.t().mobile, color: 'var(--chart-1)' },
      }) satisfies ChartConfig,
  );

  // Right to left, January is the bar on the right.
  protected readonly chart = computed<ChartFactory>(() => {
    const t = this.t();
    const rows = this.dir() === 'rtl' ? [...chartData].reverse() : chartData;
    return (element, chart) =>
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
            numTicks: rows.length,
            // Unovis keeps only the two ends of the axis on a chart under 250 px, and upstream labels every month there too.
            minMaxTicksOnlyWhenWidthIsLess: 0,
            tickFormat: (index) => {
              const row = rows[Number(index)];
              return row ? t[row.month].slice(0, 3) : '';
            },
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
            template: (row) =>
              chart.tooltipContent({
                label: row.month,
                labelFormatter: (value) => t[value as Month],
                labelClass: 'w-32',
                payload: payload(row),
              }),
          }),
        },
        rows,
      );
  });
}
