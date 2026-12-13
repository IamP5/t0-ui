import { GroupedBar } from '@unovis/ts/components/grouped-bar';
import type { GroupedBarConfigInterface } from '@unovis/ts/components/grouped-bar/config';
import { StackedBar } from '@unovis/ts/components/stacked-bar';
import type { StackedBarConfigInterface } from '@unovis/ts/components/stacked-bar/config';
import type { XYContainer } from '@unovis/ts/containers/xy-container';
import { Direction } from '@unovis/ts/types/direction';

// Recharts' bar geometry for the bar charts, which Unovis' GroupedBar and StackedBar draw otherwise: Unovis
// centers a bar in its band and rounds only its far end, and has no labels on bars. Once more charts draw bars,
// these belong in the registry's chart component.

/** Recharts' `radius` of a bar: one radius, or `[topLeft, topRight, bottomRight, bottomLeft]`. */
export type BarRadius = number | readonly [number, number, number, number];

/** Recharts' `<LabelList>` on a bar. */
export interface BarLabel<Datum> {
  readonly position: 'top' | 'right' | 'insideLeft';
  /** Recharts' `offset`, 5px by default. */
  readonly offset?: number;
  readonly text: (datum: Datum) => string;
  /** The classes of the text, such as `fill-foreground`. */
  readonly class?: string;
  /** The color of the text, which Recharts takes from the bar when the label has no class. */
  readonly fill?: (datum: Datum) => string;
  /** The bar of the group the label belongs to. */
  readonly series?: number;
}

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Recharts' Rectangle: a radius on each corner, none larger than half the shorter side. */
export function barPath({ x, y, width, height }: Rect, radius: BarRadius = 0): string {
  const max = Math.min(Math.abs(width), Math.abs(height)) / 2;
  const [tl, tr, br, bl] = (
    typeof radius === 'number' ? [radius, radius, radius, radius] : radius
  ).map((r) => Math.min(r, max));
  if (!(tl || tr || br || bl)) return `M ${x},${y} h ${width} v ${height} h ${-width} Z`;
  const arc = (r: number, toX: number, toY: number) => (r ? `A ${r},${r},0,0,1,${toX},${toY}` : '');
  return [
    `M ${x},${y + tl}`,
    arc(tl, x + tl, y),
    `L ${x + width - tr},${y}`,
    arc(tr, x + width, y + tr),
    `L ${x + width},${y + height - br}`,
    arc(br, x + width - br, y + height),
    `L ${x + bl},${y + height}`,
    arc(bl, x, y + height - bl),
    'Z',
  ]
    .filter(Boolean)
    .join(' ');
}

// Recharts gives each category a band and leaves 10% of it free on each side. The bars of a group take the
// rest, 4px apart, each a whole number of pixels wide, from the left of the band.
function barSize(group: number, count: number, gap: number): number {
  const size = (group - (count - 1) * gap) / count;
  return size > 1 ? Math.floor(size) : size;
}

const BAR_GAP = 4;

function drawLabels<Datum>(
  layer: SVGGElement,
  labels: readonly BarLabel<Datum>[],
  data: readonly Datum[],
  rect: (datum: Datum, index: number, series: number) => Rect & { negative: boolean },
): void {
  layer.replaceChildren();
  for (const label of labels) {
    data.forEach((datum, index) => {
      const bar = rect(datum, index, label.series ?? 0);
      const offset = label.offset ?? 5;
      const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      let x = bar.x + bar.width / 2;
      let y = bar.y + bar.height / 2;
      let anchor = 'start';
      // Recharts' Text: 0.355em lowers a line to the middle of its y, 0.71em hangs it under its y.
      let dy = '0.355em';
      if (label.position === 'top') {
        anchor = 'middle';
        y = bar.negative ? bar.y + bar.height + offset : bar.y - offset;
        dy = bar.negative ? '0.71em' : '0';
      } else if (label.position === 'right') {
        x = bar.x + bar.width + offset;
      } else {
        x = bar.x + offset;
      }
      text.setAttribute('x', `${x}`);
      text.setAttribute('y', `${y}`);
      text.setAttribute('dy', dy);
      text.setAttribute('text-anchor', anchor);
      if (label.class) text.setAttribute('class', label.class);
      if (label.fill) text.style.fill = label.fill(datum);
      text.textContent = label.text(datum);
      layer.append(text);
    });
  }
}

export interface ChartBarConfig<Datum> extends GroupedBarConfigInterface<Datum> {
  radius?: BarRadius;
  labels?: readonly BarLabel<Datum>[];
}

/**
 * Unovis' GroupedBar with Recharts' geometry: each bar rounded on every corner by `radius`, and `labels` on the
 * bars. Give the container `xDomain` (or `yDomain` for horizontal bars) `[-0.5, count - 0.5]` and `x` the index.
 */
export class ChartBar<Datum> extends GroupedBar<Datum> {
  private readonly radius: BarRadius;
  private readonly labels: readonly BarLabel<Datum>[];
  private labelLayer: SVGGElement | undefined;

  constructor({ radius = 0, labels = [], ...config }: ChartBarConfig<Datum>) {
    super({ barPadding: 0, groupPadding: 0, roundedCorners: false, ...config });
    this.radius = radius;
    this.labels = labels;
    // A label over a bar draws in the margin above the plot.
    this.clippable = false;
  }

  private get vertical(): boolean {
    return this.config.orientation !== 'horizontal';
  }

  private get band(): number {
    const length = this.vertical ? this._width : this._height;
    return length / Math.max(1, this.datamodel.data?.length ?? 1);
  }

  override _getGroupWidth(): number {
    return this.band * 0.8;
  }

  override _getBarPath(
    x: number,
    y: number,
    width: number,
    height: number,
    _isNegative: boolean,
    direction: Direction.North | Direction.South,
  ): string {
    const group = this._getGroupWidth();
    const count = this.getAccessors().length;
    const series = width > 0 ? Math.round((x + group / 2) / width) : 0;
    const size = barSize(group, count, BAR_GAP);
    const start = -group / 2 + series * (size + BAR_GAP);
    const value = y + (direction === Direction.North ? 0 : -height);
    return barPath(
      this.vertical
        ? { x: start, y: value, width: size, height }
        : { x: value, y: start, width: height, height: size },
      this.radius,
    );
  }

  override _render(customDuration?: number): void {
    super._render(customDuration);
    if (!this.labels.length) return;
    this.labelLayer ??= this.g.append('g').node() ?? undefined;
    if (!this.labelLayer) return;
    const group = this._getGroupWidth();
    const count = this.getAccessors().length;
    const size = barSize(group, count, BAR_GAP);
    const dataScale = this.vertical ? this.xScale : this.yScale;
    const valueScale = this.vertical ? this.yScale : this.xScale;
    const x = this.config.x as (datum: Datum, index: number) => number;
    drawLabels(this.labelLayer, this.labels, this.datamodel.data ?? [], (datum, index, series) => {
      const value = Number((this.getAccessors()[series] as (datum: Datum) => number)(datum));
      const start = dataScale(x(datum, index)) - group / 2 + series * (size + BAR_GAP);
      const zero = valueScale(0);
      const end = valueScale(value);
      const along = { start: Math.min(zero, end), length: Math.abs(end - zero) };
      return this.vertical
        ? { x: start, y: along.start, width: size, height: along.length, negative: value < 0 }
        : { x: along.start, y: start, width: along.length, height: size, negative: value < 0 };
    });
  }
}

export interface ChartStackedBarConfig<Datum> extends StackedBarConfigInterface<Datum> {
  /** The radius of each series' bars, in the order of `y`. */
  radius?: readonly BarRadius[];
}

/** Unovis' StackedBar with Recharts' geometry and a radius for the bars of each series. Vertical bars only. */
export class ChartStackedBar<Datum> extends StackedBar<Datum> {
  private readonly radius: readonly BarRadius[];

  constructor({ radius = [], ...config }: ChartStackedBarConfig<Datum>) {
    super({ barPadding: 0, roundedCorners: false, ...config });
    this.radius = radius;
  }

  private get band(): number {
    return this._width / Math.max(1, this.datamodel.data?.length ?? 1);
  }

  override _getBarWidth(): number {
    return barSize(this.band * 0.8, 1, BAR_GAP);
  }

  override _getBarPath(
    d: Parameters<StackedBar<Datum>['_getBarPath']>[0],
    isEntering = false,
    isNewGroup = true,
  ): string {
    const [from, to] = isEntering
      ? [isNewGroup ? 0 : d.stacked[0], isNewGroup ? 0 : d.stacked[0]]
      : d.stacked;
    const a = this.yScale(from);
    const b = this.yScale(to);
    return barPath(
      {
        x: -this.band * 0.4,
        y: Math.min(a, b),
        width: this._getBarWidth(),
        height: Math.abs(b - a),
      },
      this.radius[d.stackIndex] ?? 0,
    );
  }
}

/**
 * The grid lines Recharts keeps from `ticks` when the chart has no y axis: its hidden axis drops a line whose
 * 24px label would come within 5px of the label above it. `top` and `bottom` are the edges of the plot in pixels.
 */
export function hiddenAxisTicks(ticks: readonly number[], top: number, bottom: number): number[] {
  const min = ticks[0];
  const max = ticks.at(-1)!;
  const size = 24;
  const at = (tick: number) => bottom - ((tick - min) / (max - min || 1)) * (bottom - top);
  const kept: number[] = [];
  let limit = top;
  for (const tick of [...ticks].reverse()) {
    const coordinate = kept.length ? at(tick) : Math.max(at(tick), top + size / 2);
    if (coordinate - size / 2 < limit) continue;
    kept.push(tick);
    limit = coordinate + size / 2 + 5;
  }
  return kept.reverse();
}

/**
 * The labels Recharts' x axis keeps by default (`interval="preserveEnd"`): from the last one back, each label
 * at least `minTickGap` px clear of the next, and the last moved in to end at the edge of the drawing.
 * `centers` are the positions of the labels, `widths` their widths, `end` the width of the drawing. Returns the
 * index of each label kept with the position it draws at.
 */
export function preserveEndTicks(
  centers: readonly number[],
  widths: readonly number[],
  end: number,
  minTickGap: number,
): { index: number; at: number }[] {
  const kept: { index: number; at: number }[] = [];
  let limit = end;
  for (let index = centers.length - 1; index >= 0; index--) {
    const half = widths[index] / 2;
    let at = centers[index];
    if (index === centers.length - 1 && at + half > limit) at = limit - half;
    if (at - half < 0 || at + half > limit) continue;
    kept.push({ index, at });
    limit = at - half - minTickGap;
  }
  return kept.reverse();
}

/** The width of `text` in the font of `element` at 12px, as Recharts measures a tick label. */
export function textWidth(element: HTMLElement, text: string): number {
  const context = document.createElement('canvas').getContext('2d');
  if (!context) return text.length * 7;
  context.font = `12px ${getComputedStyle(element).fontFamily}`;
  return context.measureText(text).width;
}

/**
 * Recharts' tooltip cursor on a bar chart: a band of `--muted` behind the bars of the category under the pointer.
 * Unovis' Crosshair draws a line there over the bars, so the line takes the width of a band and moves behind
 * them. Returns the container.
 */
export function bandCursor<Datum>(container: XYContainer<Datum>, band: number): XYContainer<Datum> {
  const element = container.element.parentElement;
  element?.style.setProperty('--vis-crosshair-line-stroke-color', 'var(--muted)');
  element?.style.setProperty('--vis-crosshair-line-stroke-width', `${band}px`);
  const line = container.config.crosshair?.element;
  const bars = container.components[0]?.element;
  if (line && bars?.parentNode === line.parentNode) bars.before(line);
  return container;
}
