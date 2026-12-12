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

const radar: readonly ChartCard[] = [
  card(
    'chart-radar-default',
    () => import('./radar/chart-radar-default').then((m) => m.ChartRadarDefault),
    () => import('./radar/chart-radar-default', { with: { loader: 'text' } }),
  ),
  card(
    'chart-radar-dots',
    () => import('./radar/chart-radar-dots').then((m) => m.ChartRadarDots),
    () => import('./radar/chart-radar-dots', { with: { loader: 'text' } }),
  ),
  card(
    'chart-radar-lines-only',
    () => import('./radar/chart-radar-lines-only').then((m) => m.ChartRadarLinesOnly),
    () => import('./radar/chart-radar-lines-only', { with: { loader: 'text' } }),
  ),
  card(
    'chart-radar-label-custom',
    () => import('./radar/chart-radar-label-custom').then((m) => m.ChartRadarLabelCustom),
    () => import('./radar/chart-radar-label-custom', { with: { loader: 'text' } }),
  ),
  card(
    'chart-radar-grid-custom',
    () => import('./radar/chart-radar-grid-custom').then((m) => m.ChartRadarGridCustom),
    () => import('./radar/chart-radar-grid-custom', { with: { loader: 'text' } }),
  ),
  card(
    'chart-radar-grid-none',
    () => import('./radar/chart-radar-grid-none').then((m) => m.ChartRadarGridNone),
    () => import('./radar/chart-radar-grid-none', { with: { loader: 'text' } }),
  ),
  card(
    'chart-radar-grid-circle',
    () => import('./radar/chart-radar-grid-circle').then((m) => m.ChartRadarGridCircle),
    () => import('./radar/chart-radar-grid-circle', { with: { loader: 'text' } }),
  ),
  card(
    'chart-radar-grid-circle-no-lines',
    () => import('./radar/chart-radar-grid-circle-no-lines').then((m) => m.ChartRadarGridCircleNoLines),
    () => import('./radar/chart-radar-grid-circle-no-lines', { with: { loader: 'text' } }),
  ),
  card(
    'chart-radar-grid-circle-fill',
    () => import('./radar/chart-radar-grid-circle-fill').then((m) => m.ChartRadarGridCircleFill),
    () => import('./radar/chart-radar-grid-circle-fill', { with: { loader: 'text' } }),
  ),
  card(
    'chart-radar-grid-fill',
    () => import('./radar/chart-radar-grid-fill').then((m) => m.ChartRadarGridFill),
    () => import('./radar/chart-radar-grid-fill', { with: { loader: 'text' } }),
  ),
  card(
    'chart-radar-multiple',
    () => import('./radar/chart-radar-multiple').then((m) => m.ChartRadarMultiple),
    () => import('./radar/chart-radar-multiple', { with: { loader: 'text' } }),
  ),
  card(
    'chart-radar-legend',
    () => import('./radar/chart-radar-legend').then((m) => m.ChartRadarLegend),
    () => import('./radar/chart-radar-legend', { with: { loader: 'text' } }),
  ),
  card(
    'chart-radar-icons',
    () => import('./radar/chart-radar-icons').then((m) => m.ChartRadarIcons),
    () => import('./radar/chart-radar-icons', { with: { loader: 'text' } }),
  ),
  card(
    'chart-radar-radius',
    () => import('./radar/chart-radar-radius').then((m) => m.ChartRadarRadius),
    () => import('./radar/chart-radar-radius', { with: { loader: 'text' } }),
  ),
];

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
