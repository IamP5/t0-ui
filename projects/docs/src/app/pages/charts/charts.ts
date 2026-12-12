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

const line: readonly ChartCard[] = [];

const pie: readonly ChartCard[] = [];

const radar: readonly ChartCard[] = [];

const radial: readonly ChartCard[] = [
  card(
    'chart-radial-simple',
    () => import('./radial/chart-radial-simple').then((m) => m.ChartRadialSimple),
    () => import('./radial/chart-radial-simple', { with: { loader: 'text' } }),
  ),
  card(
    'chart-radial-label',
    () => import('./radial/chart-radial-label').then((m) => m.ChartRadialLabel),
    () => import('./radial/chart-radial-label', { with: { loader: 'text' } }),
  ),
  card(
    'chart-radial-grid',
    () => import('./radial/chart-radial-grid').then((m) => m.ChartRadialGrid),
    () => import('./radial/chart-radial-grid', { with: { loader: 'text' } }),
  ),
  card(
    'chart-radial-text',
    () => import('./radial/chart-radial-text').then((m) => m.ChartRadialText),
    () => import('./radial/chart-radial-text', { with: { loader: 'text' } }),
  ),
  card(
    'chart-radial-shape',
    () => import('./radial/chart-radial-shape').then((m) => m.ChartRadialShape),
    () => import('./radial/chart-radial-shape', { with: { loader: 'text' } }),
  ),
  card(
    'chart-radial-stacked',
    () => import('./radial/chart-radial-stacked').then((m) => m.ChartRadialStacked),
    () => import('./radial/chart-radial-stacked', { with: { loader: 'text' } }),
  ),
];

const tooltip: readonly ChartCard[] = [
  card(
    'chart-tooltip-default',
    () => import('./tooltip/chart-tooltip-default').then((m) => m.ChartTooltipDefault),
    () => import('./tooltip/chart-tooltip-default', { with: { loader: 'text' } }),
  ),
  card(
    'chart-tooltip-indicator-line',
    () => import('./tooltip/chart-tooltip-indicator-line').then((m) => m.ChartTooltipIndicatorLine),
    () => import('./tooltip/chart-tooltip-indicator-line', { with: { loader: 'text' } }),
  ),
  card(
    'chart-tooltip-indicator-none',
    () => import('./tooltip/chart-tooltip-indicator-none').then((m) => m.ChartTooltipIndicatorNone),
    () => import('./tooltip/chart-tooltip-indicator-none', { with: { loader: 'text' } }),
  ),
  card(
    'chart-tooltip-label-custom',
    () => import('./tooltip/chart-tooltip-label-custom').then((m) => m.ChartTooltipLabelCustom),
    () => import('./tooltip/chart-tooltip-label-custom', { with: { loader: 'text' } }),
  ),
  card(
    'chart-tooltip-label-formatter',
    () => import('./tooltip/chart-tooltip-label-formatter').then((m) => m.ChartTooltipLabelFormatter),
    () => import('./tooltip/chart-tooltip-label-formatter', { with: { loader: 'text' } }),
  ),
  card(
    'chart-tooltip-label-none',
    () => import('./tooltip/chart-tooltip-label-none').then((m) => m.ChartTooltipLabelNone),
    () => import('./tooltip/chart-tooltip-label-none', { with: { loader: 'text' } }),
  ),
  card(
    'chart-tooltip-formatter',
    () => import('./tooltip/chart-tooltip-formatter').then((m) => m.ChartTooltipFormatter),
    () => import('./tooltip/chart-tooltip-formatter', { with: { loader: 'text' } }),
  ),
  card(
    'chart-tooltip-icons',
    () => import('./tooltip/chart-tooltip-icons').then((m) => m.ChartTooltipIcons),
    () => import('./tooltip/chart-tooltip-icons', { with: { loader: 'text' } }),
  ),
  card(
    'chart-tooltip-advanced',
    () => import('./tooltip/chart-tooltip-advanced').then((m) => m.ChartTooltipAdvanced),
    () => import('./tooltip/chart-tooltip-advanced', { with: { loader: 'text' } }),
  ),
];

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
