import { Donut } from '@unovis/ts/components/donut';
import { SingleContainer } from '@unovis/ts/containers/single-container';
import { ChartTooltip } from '@/components/ui/chart/chart';
import { cn } from '@/lib/utils';

// Recharts' `<PieChart>` and `<Pie>` on Unovis' Donut. Unovis draws the sectors of the first pie. What Recharts
// draws and Donut does not (a sector drawn larger, a second ring, a label beside or inside a sector, text in the
// middle) is drawn here, in a layer over the sectors, in the same geometry.

/** A second pie, drawn as a ring around the first, as a second `<Pie>` of a `<PieChart>`. */
export interface PieRing<Row> {
  readonly data: readonly Row[];
  readonly value: (row: Row) => number;
  readonly innerRadius: number;
  readonly outerRadius: number;
}

export interface ChartPieOptions<Row> {
  readonly data: readonly Row[];
  /** The `dataKey` of the `<Pie>`. */
  readonly value: (row: Row) => number;
  /** Recharts' `innerRadius`. A pie has none. */
  readonly innerRadius?: number;
  /** Recharts' `outerRadius`. Recharts' own is 80% of the room. */
  readonly outerRadius?: number;
  /** The `margin` of the `<PieChart>`. Recharts' own is 5px on each side. */
  readonly margin?: { top?: number; right?: number; bottom?: number; left?: number };
  readonly rings?: readonly PieRing<Row>[];
  /**
   * A `shape` that draws the sector at `index` as other sectors, each `[inner, outer]` from the radii of the pie.
   * They are drawn over the sector itself.
   */
  readonly active?: {
    readonly index: number;
    readonly sectors: (innerRadius: number, outerRadius: number) => readonly (readonly [number, number])[];
  };
  /**
   * `label` of the `<Pie>`: the text 20px out of the sector, with a line to it when `line` is set. `inside` is a
   * `<LabelList>`: the text in the middle of the sector, in the color of the card.
   */
  readonly label?: {
    readonly text: (row: Row) => string;
    readonly position: 'outside' | 'inside';
    readonly line?: boolean;
  };
  /** A `<Label>` in the middle: a large number and a name under it. */
  readonly center?: { readonly value: string; readonly label: string };
  /** The content of `<ChartTooltip>` for a row of the pie, or of the ring `ring` counts from 1. */
  readonly tooltip?: (row: Row, ring: number) => HTMLElement;
}

interface Sector<Row> {
  readonly data: Row;
  readonly ring: number;
  readonly startAngle: number;
  readonly endAngle: number;
}

const SECTOR = 't0-pie-sector';
const SVG = 'http://www.w3.org/2000/svg';

// Unovis and d3 count an angle clockwise from twelve o'clock. Recharts starts at three o'clock and turns the
// other way, so its first sector runs up from three o'clock.
const START = Math.PI / 2;
const ANGLE_RANGE: [number, number] = [START, START - 2 * Math.PI];

function layout<Row>(data: readonly Row[], value: (row: Row) => number, ring: number): Sector<Row>[] {
  const total = data.reduce((sum, row) => sum + value(row), 0);
  let angle = START;
  return data.map((row) => {
    const startAngle = angle;
    angle -= total ? (value(row) / total) * 2 * Math.PI : 0;
    return { data: row, ring, startAngle, endAngle: angle };
  });
}

const point = (radius: number, angle: number) => [radius * Math.sin(angle), -radius * Math.cos(angle)] as const;

/** The path of a sector around the origin. */
export function sectorPath(innerRadius: number, outerRadius: number, startAngle: number, endAngle: number): string {
  const large = Math.abs(endAngle - startAngle) > Math.PI ? 1 : 0;
  const sweep = endAngle > startAngle ? 1 : 0;
  const [x0, y0] = point(outerRadius, startAngle);
  const [x1, y1] = point(outerRadius, endAngle);
  const outer = `M${x0},${y0}A${outerRadius},${outerRadius},0,${large},${sweep},${x1},${y1}`;
  if (innerRadius <= 0) return `${outer}L0,0Z`;
  const [x2, y2] = point(innerRadius, endAngle);
  const [x3, y3] = point(innerRadius, startAngle);
  return `${outer}L${x2},${y2}A${innerRadius},${innerRadius},0,${large},${1 - sweep},${x3},${y3}Z`;
}

class ChartPie<Row> extends Donut<Row> {
  private readonly layer = this.g.append('g').attr('class', 't0-pie-layer');

  constructor(private readonly options: ChartPieOptions<Row>) {
    super({
      value: options.value,
      color: (row) => (row as { fill?: string }).fill,
      angleRange: ANGLE_RANGE,
      arcWidth: 0,
      showBackground: false,
      // Recharts grows the sectors from nothing. The layer over them has no such step, so neither do they.
      duration: 0,
    });
  }

  override _render(): void {
    const { options } = this;
    const outerRadius = options.outerRadius ?? (Math.min(this._width, this._height) / 2) * 0.8;
    const innerRadius = options.innerRadius ?? 0;
    this.config.radius = outerRadius;
    this.config.arcWidth = innerRadius ? outerRadius - innerRadius : 0;
    super._render(0);
    this.drawLayer(innerRadius, outerRadius);
  }

  private drawLayer(innerRadius: number, outerRadius: number): void {
    const { options } = this;
    const layer = this.layer.node()!;
    layer.replaceChildren();
    layer.setAttribute('transform', `translate(${this._width / 2},${this._height / 2})`);
    const add = <K extends keyof SVGElementTagNameMap>(
      parent: Element,
      name: K,
      attributes: Record<string, string | number>,
    ): SVGElementTagNameMap[K] => {
      const element = document.createElementNS(SVG, name);
      for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, String(value));
      parent.appendChild(element);
      return element;
    };
    const fill = (row: Row) => (row as { fill?: string }).fill ?? 'currentColor';
    const sector = (item: Sector<Row>, inner: number, outer: number) => {
      const path = add(layer, 'path', {
        class: SECTOR,
        d: sectorPath(inner, outer, item.startAngle, item.endAngle),
      });
      path.style.fill = fill(item.data);
      // Unovis' tooltip reads the row the d3 way.
      (path as unknown as { __data__: Sector<Row> }).__data__ = item;
    };

    const sectors = layout(options.data, options.value, 0);
    options.rings?.forEach((ring, index) => {
      for (const item of layout(ring.data, ring.value, index + 1)) sector(item, ring.innerRadius, ring.outerRadius);
    });
    const active = options.active && sectors[options.active.index];
    if (active) {
      for (const [inner, outer] of options.active!.sectors(innerRadius, outerRadius)) sector(active, inner, outer);
    }

    const { label, center } = options;
    if (label) {
      const group = add(layer, 'g', { 'pointer-events': 'none' });
      for (const item of sectors) {
        const middle = (item.startAngle + item.endAngle) / 2;
        if (label.position === 'inside') {
          const [x, y] = point((innerRadius + outerRadius) / 2, middle);
          const text = add(group, 'text', { x, y, dy: '0.355em', 'text-anchor': 'middle', class: 'fill-background' });
          text.textContent = label.text(item.data);
          continue;
        }
        const [x, y] = point(outerRadius + 20, middle);
        if (label.line) {
          const [x0, y0] = point(outerRadius, middle);
          add(group, 'path', { d: `M${x0},${y0}L${x},${y}`, fill: 'none', stroke: fill(item.data) });
        }
        // Recharts turns the text away from the middle by where its point is.
        const anchor = Math.abs(x) < 1e-9 ? 'middle' : x > 0 ? 'start' : 'end';
        const text = add(group, 'text', { x, y, 'text-anchor': anchor, class: 'fill-foreground' });
        text.textContent = label.text(item.data);
      }
    }
    if (center) {
      const text = add(layer, 'text', {
        x: 0,
        y: 0,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'pointer-events': 'none',
      });
      const value = add(text, 'tspan', { x: 0, y: 0, class: cn('fill-foreground text-3xl font-bold') });
      value.textContent = center.value;
      const name = add(text, 'tspan', { x: 0, y: 24, class: 'fill-muted-foreground' });
      name.textContent = center.label;
    }
  }
}

/** Draws a `<PieChart>` in `element`. */
export function chartPie<Row>(element: HTMLElement, options: ChartPieOptions<Row>): SingleContainer<Row[]> {
  const { top = 5, right = 5, bottom = 5, left = 5 } = options.margin ?? {};
  const tooltip = options.tooltip;
  return new SingleContainer<Row[]>(
    element,
    {
      margin: { top, right, bottom, left },
      component: new ChartPie<Row>(options),
      tooltip: tooltip
        ? new ChartTooltip({
            triggers: {
              [Donut.selectors.segment]: ({ data }: { data: Row }) => tooltip(data, 0),
              [SECTOR]: ({ data, ring }: Sector<Row>) => tooltip(data, ring),
            },
          })
        : undefined,
    },
    [...options.data],
  );
}
