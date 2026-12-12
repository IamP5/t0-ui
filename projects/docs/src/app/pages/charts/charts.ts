import type { Type } from '@angular/core';
import {
  LucideChartArea,
  LucideChartColumnBig,
  LucideChartLine,
  LucideChartPie,
  LucideHexagon,
  LucideMousePointer2,
  LucideRadar,
  type LucideIconInput,
} from '@lucide/angular';

/** One of upstream's charts, drawn in upstream's ChartDisplay. */
export interface ChartCard {
  /** Upstream's id of the chart, which is the name of its file without `.ts`. The code view shows it. */
  readonly name: string;
  /** Spans the whole row, as upstream's first, interactive chart of a type does. */
  readonly fullWidth?: boolean;
  readonly load: () => Promise<Type<unknown>>;
  /** The chart's source file as text, for the copy button and the code view. */
  readonly source: () => Promise<string>;
}

export interface ChartGroup {
  /** The `:type` segment of the route. */
  readonly type: ChartType;
  /** The link in the nav. */
  readonly label: string;
  /** The name over each chart of the group. */
  readonly title: string;
  /** The icon beside that name. */
  readonly icon: LucideIconInput;
  readonly cards: readonly ChartCard[];
}

/** Upstream's chart types, in the order of its nav. */
export const CHART_TYPES = ['area', 'bar', 'line', 'pie', 'radar', 'radial', 'tooltip'] as const;
export type ChartType = (typeof CHART_TYPES)[number];

// The text loader is the Angular build's import attribute: the file comes in as a string, in a chunk of its own.
const text = (load: Promise<unknown>) =>
  (load as Promise<{ default: string }>).then((m) => m.default);

// To add a chart, write `<type>/<name>.ts` next to this file and append one `card()` to the list of its type,
// at the place the chart has in upstream's `app/(app)/charts/charts.tsx`. Both imports must be literal: the build
// reads them.
const card = (
  name: string,
  load: () => Promise<Type<unknown>>,
  source: () => Promise<unknown>,
  options: { fullWidth?: boolean } = {},
): ChartCard => ({ name, load, source: () => text(source()), ...options });

const area: readonly ChartCard[] = [
  card(
    'chart-area-interactive',
    () => import('./area/chart-area-interactive').then((m) => m.ChartAreaInteractive),
    () => import('./area/chart-area-interactive', { with: { loader: 'text' } }),
    { fullWidth: true },
  ),
  card(
    'chart-area-default',
    () => import('./area/chart-area-default').then((m) => m.ChartAreaDefault),
    () => import('./area/chart-area-default', { with: { loader: 'text' } }),
  ),
  card(
    'chart-area-linear',
    () => import('./area/chart-area-linear').then((m) => m.ChartAreaLinear),
    () => import('./area/chart-area-linear', { with: { loader: 'text' } }),
  ),
  card(
    'chart-area-step',
    () => import('./area/chart-area-step').then((m) => m.ChartAreaStep),
    () => import('./area/chart-area-step', { with: { loader: 'text' } }),
  ),
  card(
    'chart-area-legend',
    () => import('./area/chart-area-legend').then((m) => m.ChartAreaLegend),
    () => import('./area/chart-area-legend', { with: { loader: 'text' } }),
  ),
  card(
    'chart-area-stacked',
    () => import('./area/chart-area-stacked').then((m) => m.ChartAreaStacked),
    () => import('./area/chart-area-stacked', { with: { loader: 'text' } }),
  ),
  card(
    'chart-area-stacked-expand',
    () => import('./area/chart-area-stacked-expand').then((m) => m.ChartAreaStackedExpand),
    () => import('./area/chart-area-stacked-expand', { with: { loader: 'text' } }),
  ),
  card(
    'chart-area-icons',
    () => import('./area/chart-area-icons').then((m) => m.ChartAreaIcons),
    () => import('./area/chart-area-icons', { with: { loader: 'text' } }),
  ),
  card(
    'chart-area-gradient',
    () => import('./area/chart-area-gradient').then((m) => m.ChartAreaGradient),
    () => import('./area/chart-area-gradient', { with: { loader: 'text' } }),
  ),
  card(
    'chart-area-axes',
    () => import('./area/chart-area-axes').then((m) => m.ChartAreaAxes),
    () => import('./area/chart-area-axes', { with: { loader: 'text' } }),
  ),
];

const bar: readonly ChartCard[] = [
  card(
    'chart-bar-interactive',
    () => import('./bar/chart-bar-interactive').then((m) => m.ChartBarInteractive),
    () => import('./bar/chart-bar-interactive', { with: { loader: 'text' } }),
    { fullWidth: true },
  ),
  card(
    'chart-bar-default',
    () => import('./bar/chart-bar-default').then((m) => m.ChartBarDefault),
    () => import('./bar/chart-bar-default', { with: { loader: 'text' } }),
  ),
  card(
    'chart-bar-horizontal',
    () => import('./bar/chart-bar-horizontal').then((m) => m.ChartBarHorizontal),
    () => import('./bar/chart-bar-horizontal', { with: { loader: 'text' } }),
  ),
  card(
    'chart-bar-multiple',
    () => import('./bar/chart-bar-multiple').then((m) => m.ChartBarMultiple),
    () => import('./bar/chart-bar-multiple', { with: { loader: 'text' } }),
  ),
  card(
    'chart-bar-stacked',
    () => import('./bar/chart-bar-stacked').then((m) => m.ChartBarStacked),
    () => import('./bar/chart-bar-stacked', { with: { loader: 'text' } }),
  ),
  card(
    'chart-bar-label',
    () => import('./bar/chart-bar-label').then((m) => m.ChartBarLabel),
    () => import('./bar/chart-bar-label', { with: { loader: 'text' } }),
  ),
  card(
    'chart-bar-label-custom',
    () => import('./bar/chart-bar-label-custom').then((m) => m.ChartBarLabelCustom),
    () => import('./bar/chart-bar-label-custom', { with: { loader: 'text' } }),
  ),
  card(
    'chart-bar-mixed',
    () => import('./bar/chart-bar-mixed').then((m) => m.ChartBarMixed),
    () => import('./bar/chart-bar-mixed', { with: { loader: 'text' } }),
  ),
  card(
    'chart-bar-active',
    () => import('./bar/chart-bar-active').then((m) => m.ChartBarActive),
    () => import('./bar/chart-bar-active', { with: { loader: 'text' } }),
  ),
  card(
    'chart-bar-negative',
    () => import('./bar/chart-bar-negative').then((m) => m.ChartBarNegative),
    () => import('./bar/chart-bar-negative', { with: { loader: 'text' } }),
  ),
];

const line: readonly ChartCard[] = [];

// Upstream draws its interactive pie chart last, in a box as wide as the others.
const pie: readonly ChartCard[] = [
  card(
    'chart-pie-simple',
    () => import('./pie/chart-pie-simple').then((m) => m.ChartPieSimple),
    () => import('./pie/chart-pie-simple', { with: { loader: 'text' } }),
  ),
  card(
    'chart-pie-separator-none',
    () => import('./pie/chart-pie-separator-none').then((m) => m.ChartPieSeparatorNone),
    () => import('./pie/chart-pie-separator-none', { with: { loader: 'text' } }),
  ),
  card(
    'chart-pie-label',
    () => import('./pie/chart-pie-label').then((m) => m.ChartPieLabel),
    () => import('./pie/chart-pie-label', { with: { loader: 'text' } }),
  ),
  card(
    'chart-pie-label-custom',
    () => import('./pie/chart-pie-label-custom').then((m) => m.ChartPieLabelCustom),
    () => import('./pie/chart-pie-label-custom', { with: { loader: 'text' } }),
  ),
  card(
    'chart-pie-label-list',
    () => import('./pie/chart-pie-label-list').then((m) => m.ChartPieLabelList),
    () => import('./pie/chart-pie-label-list', { with: { loader: 'text' } }),
  ),
  card(
    'chart-pie-legend',
    () => import('./pie/chart-pie-legend').then((m) => m.ChartPieLegend),
    () => import('./pie/chart-pie-legend', { with: { loader: 'text' } }),
  ),
  card(
    'chart-pie-donut',
    () => import('./pie/chart-pie-donut').then((m) => m.ChartPieDonut),
    () => import('./pie/chart-pie-donut', { with: { loader: 'text' } }),
  ),
  card(
    'chart-pie-donut-active',
    () => import('./pie/chart-pie-donut-active').then((m) => m.ChartPieDonutActive),
    () => import('./pie/chart-pie-donut-active', { with: { loader: 'text' } }),
  ),
  card(
    'chart-pie-donut-text',
    () => import('./pie/chart-pie-donut-text').then((m) => m.ChartPieDonutText),
    () => import('./pie/chart-pie-donut-text', { with: { loader: 'text' } }),
  ),
  card(
    'chart-pie-stacked',
    () => import('./pie/chart-pie-stacked').then((m) => m.ChartPieStacked),
    () => import('./pie/chart-pie-stacked', { with: { loader: 'text' } }),
  ),
  card(
    'chart-pie-interactive',
    () => import('./pie/chart-pie-interactive').then((m) => m.ChartPieInteractive),
    () => import('./pie/chart-pie-interactive', { with: { loader: 'text' } }),
  ),
];

const radar: readonly ChartCard[] = [];

const radial: readonly ChartCard[] = [];

const tooltip: readonly ChartCard[] = [];

// Upstream's ChartsNav and the ChartTitle of its ChartToolbar.
export const CHART_GROUPS: readonly ChartGroup[] = [
  { type: 'area', label: 'Area Charts', title: 'Area Chart', icon: LucideChartArea, cards: area },
  { type: 'bar', label: 'Bar Charts', title: 'Bar Chart', icon: LucideChartColumnBig, cards: bar },
  { type: 'line', label: 'Line Charts', title: 'Line Chart', icon: LucideChartLine, cards: line },
  { type: 'pie', label: 'Pie Charts', title: 'Pie Chart', icon: LucideChartPie, cards: pie },
  { type: 'radar', label: 'Radar Charts', title: 'Radar Chart', icon: LucideHexagon, cards: radar },
  {
    type: 'radial',
    label: 'Radial Charts',
    title: 'Radial Chart',
    icon: LucideRadar,
    cards: radial,
  },
  {
    type: 'tooltip',
    label: 'Tooltips',
    title: 'Tooltip',
    icon: LucideMousePointer2,
    cards: tooltip,
  },
];

export function findChartGroup(type: string): ChartGroup | undefined {
  return CHART_GROUPS.find((group) => group.type === type);
}
