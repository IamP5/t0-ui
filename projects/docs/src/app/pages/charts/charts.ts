import type { Type } from '@angular/core';

/** A chart card the base ships, drawn in upstream's ChartDisplay. */
export interface ChartCard {
  /** The name of the file the card lives in, without `.ts`. The code view shows it. */
  readonly name: string;
  /** Spans the whole row, as upstream's first, interactive chart of a type does. */
  readonly fullWidth?: boolean;
  readonly load: () => Promise<Type<unknown>>;
  /** The card's source file as text, for the copy button and the code view. */
  readonly source: () => Promise<string>;
}

export interface ChartGroup {
  /** The `:type` segment of the route. */
  readonly type: 'area' | 'bar' | 'pie';
  /** The link in the nav. */
  readonly label: string;
  /** The name over each card of the group. */
  readonly title: string;
  readonly cards: readonly ChartCard[];
}

// The text loader is the Angular build's import attribute: the file comes in as a string, in a chunk of its own.
const text = (load: Promise<unknown>) => (load as Promise<{ default: string }>).then((m) => m.default);

// Upstream lists seven types. The base ships area, bar and pie cards only, and upstream has no empty state for a
// type with no charts, so line, radar, radial and tooltip are left out of the nav.
export const CHART_GROUPS: readonly ChartGroup[] = [
  {
    type: 'area',
    label: 'Area Charts',
    title: 'Area Chart',
    cards: [
      {
        name: 'visitors',
        load: () => import('@/blocks/preview/cards/visitors').then((m) => m.Visitors),
        source: () => text(import('@/blocks/preview/cards/visitors', { with: { loader: 'text' } })),
      },
      {
        name: 'analytics-card',
        load: () => import('@/blocks/preview/cards/analytics-card').then((m) => m.AnalyticsCard),
        source: () => text(import('@/blocks/preview/cards/analytics-card', { with: { loader: 'text' } })),
      },
      {
        name: 'stock-performance',
        load: () => import('@/blocks/preview-02/cards/stock-performance').then((m) => m.StockPerformance),
        source: () => text(import('@/blocks/preview-02/cards/stock-performance', { with: { loader: 'text' } })),
      },
    ],
  },
  {
    type: 'bar',
    label: 'Bar Charts',
    title: 'Bar Chart',
    cards: [
      {
        name: 'chart-demo',
        fullWidth: true,
        load: () => import('../../examples/chart-demo').then((m) => m.ChartDemo),
        source: () => text(import('../../examples/chart-demo', { with: { loader: 'text' } })),
      },
      {
        name: 'bar-chart-card',
        load: () => import('@/blocks/preview/cards/bar-chart-card').then((m) => m.BarChartCard),
        source: () => text(import('@/blocks/preview/cards/bar-chart-card', { with: { loader: 'text' } })),
      },
      {
        name: 'contribution-history',
        load: () => import('@/blocks/preview-02/cards/contribution-history').then((m) => m.ContributionHistory),
        source: () => text(import('@/blocks/preview-02/cards/contribution-history', { with: { loader: 'text' } })),
      },
      {
        name: 'power-usage',
        load: () => import('@/blocks/preview-02/cards/power-usage').then((m) => m.PowerUsage),
        source: () => text(import('@/blocks/preview-02/cards/power-usage', { with: { loader: 'text' } })),
      },
      {
        name: 'card-overview',
        load: () => import('@/blocks/preview-02/cards/card-overview').then((m) => m.CardOverview),
        source: () => text(import('@/blocks/preview-02/cards/card-overview', { with: { loader: 'text' } })),
      },
      {
        name: 'dividend-income',
        load: () => import('@/blocks/preview-02/cards/dividend-income').then((m) => m.DividendIncome),
        source: () => text(import('@/blocks/preview-02/cards/dividend-income', { with: { loader: 'text' } })),
      },
      {
        name: 'sleep-report',
        load: () => import('@/blocks/preview/cards/sleep-report').then((m) => m.SleepReport),
        source: () => text(import('@/blocks/preview/cards/sleep-report', { with: { loader: 'text' } })),
      },
    ],
  },
  {
    type: 'pie',
    label: 'Pie Charts',
    title: 'Pie Chart',
    cards: [
      {
        name: 'pie-chart-card',
        load: () => import('@/blocks/preview/cards/pie-chart-card').then((m) => m.PieChartCard),
        source: () => text(import('@/blocks/preview/cards/pie-chart-card', { with: { loader: 'text' } })),
      },
      {
        name: 'savings-progress',
        load: () => import('@/blocks/preview-02/cards/savings-progress').then((m) => m.SavingsProgress),
        source: () => text(import('@/blocks/preview-02/cards/savings-progress', { with: { loader: 'text' } })),
      },
    ],
  },
];

export function findChartGroup(type: string): ChartGroup | undefined {
  return CHART_GROUPS.find((group) => group.type === type);
}
