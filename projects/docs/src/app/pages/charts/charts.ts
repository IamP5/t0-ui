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

const bar: readonly ChartCard[] = [];

const line: readonly ChartCard[] = [
  card(
    'chart-line-interactive',
    () => import('./line/chart-line-interactive').then((m) => m.ChartLineInteractive),
    () => import('./line/chart-line-interactive', { with: { loader: 'text' } }),
    { fullWidth: true },
  ),
  card(
    'chart-line-default',
    () => import('./line/chart-line-default').then((m) => m.ChartLineDefault),
    () => import('./line/chart-line-default', { with: { loader: 'text' } }),
  ),
  card(
    'chart-line-linear',
    () => import('./line/chart-line-linear').then((m) => m.ChartLineLinear),
    () => import('./line/chart-line-linear', { with: { loader: 'text' } }),
  ),
  card(
    'chart-line-step',
    () => import('./line/chart-line-step').then((m) => m.ChartLineStep),
    () => import('./line/chart-line-step', { with: { loader: 'text' } }),
  ),
  card(
    'chart-line-multiple',
    () => import('./line/chart-line-multiple').then((m) => m.ChartLineMultiple),
    () => import('./line/chart-line-multiple', { with: { loader: 'text' } }),
  ),
  card(
    'chart-line-dots',
    () => import('./line/chart-line-dots').then((m) => m.ChartLineDots),
    () => import('./line/chart-line-dots', { with: { loader: 'text' } }),
  ),
  card(
    'chart-line-dots-custom',
    () => import('./line/chart-line-dots-custom').then((m) => m.ChartLineDotsCustom),
    () => import('./line/chart-line-dots-custom', { with: { loader: 'text' } }),
  ),
  card(
    'chart-line-dots-colors',
    () => import('./line/chart-line-dots-colors').then((m) => m.ChartLineDotsColors),
    () => import('./line/chart-line-dots-colors', { with: { loader: 'text' } }),
  ),
  card(
    'chart-line-label',
    () => import('./line/chart-line-label').then((m) => m.ChartLineLabel),
    () => import('./line/chart-line-label', { with: { loader: 'text' } }),
  ),
  card(
    'chart-line-label-custom',
    () => import('./line/chart-line-label-custom').then((m) => m.ChartLineLabelCustom),
    () => import('./line/chart-line-label-custom', { with: { loader: 'text' } }),
  ),
];

const pie: readonly ChartCard[] = [];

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
