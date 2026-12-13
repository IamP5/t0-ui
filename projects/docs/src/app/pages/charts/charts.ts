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
