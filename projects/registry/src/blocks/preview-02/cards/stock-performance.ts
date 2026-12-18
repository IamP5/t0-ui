import { Component, computed, signal } from '@angular/core';
import { Area } from '@unovis/ts/components/area';
import { Axis } from '@unovis/ts/components/axis';
import { XYContainer } from '@unovis/ts/containers/xy-container';
import { CurveType } from '@unovis/ts/types/curve';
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
  chartTicks,
  type ChartConfig,
  type ChartFactory,
} from '@/components/ui/chart/chart';
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxHighlight,
  ComboboxInput,
  ComboboxInputGroup,
  ComboboxItem,
  ComboboxList,
} from '@/components/ui/combobox/combobox';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import { Separator } from '@/components/ui/separator/separator';
import { PopupLazy } from '@/lib/popup';

interface Row {
  month: string;
  price: number;
}

const TICKERS = ['VOO', 'VIG', 'AAPL', 'MSFT', 'GOOGL', 'AMZN', 'TSLA'];

const CHART_DATA: Record<string, Row[]> = {
  VOO: [
    { month: 'Jan', price: 412 },
    { month: 'Feb', price: 438 },
    { month: 'Mar', price: 395 },
    { month: 'Apr', price: 450 },
    { month: 'May', price: 420 },
    { month: 'Jun', price: 462 },
  ],
  AAPL: [
    { month: 'Jan', price: 185 },
    { month: 'Feb', price: 210 },
    { month: 'Mar', price: 172 },
    { month: 'Apr', price: 198 },
    { month: 'May', price: 178 },
    { month: 'Jun', price: 215 },
  ],
};

const DEFAULT_DATA: Row[] = [
  { month: 'Jan', price: 100 },
  { month: 'Feb', price: 118 },
  { month: 'Mar', price: 95 },
  { month: 'Apr', price: 125 },
  { month: 'May', price: 108 },
  { month: 'Jun', price: 130 },
];

const chartConfig = {
  price: {
    label: 'Price',
    color: 'var(--chart-1)',
  },
} satisfies ChartConfig;

const color = 'var(--color-price)';

const svgDefs = `
  <linearGradient id="fillPrice" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="${color}" stop-opacity="0.3" />
    <stop offset="100%" stop-color="${color}" stop-opacity="0.05" />
  </linearGradient>
`;

@Component({
  selector: 't0-stock-performance',
  imports: [
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
    ChartContainer,
    Combobox,
    ComboboxContent,
    ComboboxEmpty,
    ComboboxHighlight,
    ComboboxInput,
    ComboboxInputGroup,
    ComboboxItem,
    ComboboxList,
    Field,
    FieldGroup,
    FieldLabel,
    PopupLazy,
    Separator,
  ],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Stock Performance</div>
        <div t0CardDescription>6-month price history.</div>
      </div>
      <div t0CardContent class="flex flex-col gap-4">
        <div t0FieldGroup>
          <div t0Field>
            <label t0FieldLabel>Ticker</label>
            <ng-container t0Combobox [items]="tickers" [value]="ticker()" (valueChange)="choose($event)">
              <div t0ComboboxInputGroup>
                <input t0ComboboxInput placeholder="Search ticker..." />
              </div>
              <div t0ComboboxContent>
                <ng-container *t0PopupLazy>
                  <div t0ComboboxEmpty>No tickers found.</div>
                  <div t0ComboboxList>
                    <span t0ComboboxHighlight></span>
                    @for (item of tickers; track item) {
                      <div t0ComboboxItem [value]="item">{{ item }}</div>
                    }
                  </div>
                </ng-container>
              </div>
            </ng-container>
          </div>
        </div>
        <div t0Separator></div>
        <div
          t0ChartContainer
          [config]="config"
          [cursor]="false"
          [chart]="chart()"
          [label]="ticker() + ' price per month, January to June, area chart'"
          class="h-[200px] w-full [--vis-axis-grid-line-dasharray:3_3]"
        >
          <div class="sr-only">
            <table>
              <caption>
                {{ ticker() }} price per month, January to June
              </caption>
              <thead>
                <tr>
                  <th scope="col">Month</th>
                  <th scope="col">Price</th>
                </tr>
              </thead>
              <tbody>
                @for (row of data(); track row.month) {
                  <tr>
                    <th scope="row">{{ row.month }}</th>
                    <td>{{ row.price }}</td>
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
export class StockPerformance {
  protected readonly config = chartConfig;
  protected readonly tickers = TICKERS;
  protected readonly ticker = signal('VOO');
  protected readonly data = computed(() => CHART_DATA[this.ticker()] ?? DEFAULT_DATA);

  protected readonly chart = computed<ChartFactory>(() => {
    const data = this.data();
    const yTicks = chartTicks(0, Math.max(...data.map((row) => row.price)));
    return (element, chart) =>
      new XYContainer<Row>(
        element,
        {
          margin: { left: 0, right: 0, top: 8, bottom: 0 },
          yDomain: [0, yTicks.at(-1)],
          svgDefs,
          components: [
            new Area<Row>({
              x: (_, index) => index,
              y: (row) => row.price,
              color: 'url(#fillPrice)',
              curveType: CurveType.MonotoneX,
              line: true,
              lineColor: color,
              lineWidth: 2,
            }),
          ],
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
            color,
            template: (row) =>
              chart.tooltipContent({
                hideLabel: true,
                payload: [{ dataKey: 'price', name: 'price', value: row.price, color, payload: row }],
              }),
          }),
        },
        data,
      );
  });

  protected choose(value: unknown): void {
    if (typeof value === 'string') this.ticker.set(value);
  }
}
