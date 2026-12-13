import {
  ChartTooltip,
  chartTicks,
  type ChartFactory,
  type ChartTooltipContentInputs,
} from '@/components/ui/chart/chart';

// Unovis has no radar chart. This draws Recharts' `<RadarChart>` as shadcn styles it, in an SVG the size of the
// element, and shows the tooltip of the other charts.

type Attributes = Record<string, string | number | undefined>;

/** An SVG element with these attributes and children. A string child is text. */
export function svg<Name extends keyof SVGElementTagNameMap>(
  name: Name,
  attributes: Attributes = {},
  children: readonly (SVGElement | string)[] = [],
): SVGElementTagNameMap[Name] {
  const element = document.createElementNS('http://www.w3.org/2000/svg', name);
  for (const [key, value] of Object.entries(attributes)) {
    if (value !== undefined) element.setAttribute(key, `${value}`);
  }
  element.append(...children);
  return element;
}

/** Recharts' `<Radar>`: one polygon, colored `var(--color-<key>)`. */
export interface RadarSeries<Row> {
  readonly key: keyof Row & string;
  /** 1 when left out, as in Recharts. */
  readonly fillOpacity?: number;
  /** The width of an outline in the color of the series. Left out, there is no outline. */
  readonly strokeWidth?: number;
  /** The radius of a dot on each point. */
  readonly dot?: number;
}

/** Recharts' `<PolarGrid>`. */
export interface RadarGrid {
  readonly type?: 'polygon' | 'circle';
  /** The lines from the center to each name. */
  readonly radialLines?: boolean;
  /** The radius of each ring in px. Left out, there is a ring at each tick of the radius scale. */
  readonly radii?: readonly number[];
  /** Classes for each ring and line, such as a fill. */
  readonly class?: string;
}

/** What a label renderer gets: where Recharts puts the label of one row. */
export interface RadarTick<Row> {
  readonly x: number;
  readonly y: number;
  readonly textAnchor: 'start' | 'middle' | 'end';
  readonly index: number;
  readonly row: Row;
}

export interface RadarOptions<Row> {
  readonly data: readonly Row[];
  /** The key of the name of a row, which labels its corner: the `dataKey` of `<PolarAngleAxis>`. Left out, no row has a label. */
  readonly nameKey?: keyof Row & string;
  /** From back to front. */
  readonly series: readonly RadarSeries<Row>[];
  /** Recharts' `margin`, plus the height of a legend at the bottom. Left out, it is 5px on each side. */
  readonly margin?: { top?: number; right?: number; bottom?: number; left?: number };
  /** `false` draws no grid. */
  readonly grid?: RadarGrid | false;
  /** Draws the label of a row in place of its name: the `tick` of `<PolarAngleAxis>`. */
  readonly tick?: (tick: RadarTick<Row>) => SVGElement;
  /** Recharts' `<PolarRadiusAxis orientation="middle" axisLine={false}>`: the ticks of the scale along `angle` degrees. */
  readonly radiusAxis?: { angle: number; color: string };
  /** The inputs of the tooltip for the row under the pointer. */
  readonly tooltip: (row: Row) => ChartTooltipContentInputs;
}

// Recharts' tick line, which shadcn does not draw, still sets the label 8px off the grid.
const LABEL_OFFSET = 8;
// Recharts' fill of a tick label. shadcn recolors the labels of cartesian axes only.
const LABEL_COLOR = '#808080';
const ACTIVE_DOT = 4;
const EPSILON = 1e-5;

export function chartRadar<Row extends object>(options: RadarOptions<Row>): ChartFactory {
  const { data, series } = options;
  const value = (row: Row, key: keyof Row) => Number(row[key]);
  const ticks = chartTicks(0, Math.max(...data.flatMap((row) => series.map((item) => value(row, item.key)))));
  const top = ticks.at(-1) ?? 1;
  // The first row points up and the rest follow clockwise.
  const turn = (index: number) => (index * 2 * Math.PI) / data.length;

  return (element, context) => {
    const root = svg('svg', { width: '100%', height: '100%', style: 'display:block' });
    const active = svg('g');
    element.append(root);
    const tooltip = new ChartTooltip({ container: element });

    let cx = 0;
    let cy = 0;
    let outer = 0;
    let shown = -1;
    const at = (radius: number, index: number): [number, number] => [
      cx + radius * Math.sin(turn(index)),
      cy - radius * Math.cos(turn(index)),
    ];
    const ring = (radius: number) => data.map((_, index) => at(radius, index).join(',')).join(' ');
    const point = (row: Row, index: number, key: keyof Row) => at((value(row, key) / top) * outer, index);

    const draw = () => {
      const { clientWidth: width, clientHeight: height } = element;
      const margin = options.margin ?? { top: 5, right: 5, bottom: 5, left: 5 };
      // Recharts centers the chart in the whole box and fits it to what the margin leaves.
      cx = width / 2;
      cy = height / 2;
      outer =
        (Math.max(
          0,
          Math.min(
            width - (margin.left ?? 0) - (margin.right ?? 0),
            height - (margin.top ?? 0) - (margin.bottom ?? 0),
          ),
        ) /
          2) *
        0.8;
      root.setAttribute('viewBox', `0 0 ${width} ${height}`);

      const parts: SVGElement[] = [];
      const { grid = {} } = options;
      if (grid) {
        const line = { stroke: 'var(--border)', fill: 'none', class: grid.class };
        const radii = grid.radii ?? ticks.filter((tick) => tick > 0).map((tick) => (tick / top) * outer);
        for (const radius of radii) {
          parts.push(
            grid.type === 'circle'
              ? svg('circle', { ...line, cx, cy, r: radius })
              : svg('polygon', { ...line, points: ring(radius) }),
          );
        }
        if (grid.radialLines ?? true) {
          data.forEach((_, index) => {
            const [x2, y2] = at(outer, index);
            parts.push(svg('line', { ...line, x1: cx, y1: cy, x2, y2 }));
          });
        }
      }

      for (const item of series) {
        const color = `var(--color-${item.key})`;
        parts.push(
          svg('polygon', {
            points: data.map((row, index) => point(row, index, item.key).join(',')).join(' '),
            fill: color,
            'fill-opacity': item.fillOpacity,
            stroke: item.strokeWidth ? color : undefined,
            'stroke-width': item.strokeWidth,
          }),
        );
        if (item.dot) {
          data.forEach((row, index) => {
            const [x, y] = point(row, index, item.key);
            parts.push(svg('circle', { cx: x, cy: y, r: item.dot, fill: color }));
          });
        }
      }

      data.forEach((row, index) => {
        const [x, y] = at(outer + LABEL_OFFSET, index);
        const side = Math.sin(turn(index));
        const textAnchor = side > EPSILON ? 'start' : side < -EPSILON ? 'end' : 'middle';
        if (options.tick) return parts.push(options.tick({ x, y, textAnchor, index, row }));
        if (!options.nameKey) return 0;
        // Recharts sets the label on the corner above it, hangs it from the corner under it, and centers the others.
        const dy = Math.abs(side) > EPSILON ? '0.355em' : Math.cos(turn(index)) > 0 ? '0em' : '0.71em';
        return parts.push(
          svg('text', { x, y, dy, 'text-anchor': textAnchor, fill: LABEL_COLOR }, [`${row[options.nameKey]}`]),
        );
      });

      if (options.radiusAxis) {
        const { angle, color } = options.radiusAxis;
        const radians = (angle * Math.PI) / 180;
        for (const tick of ticks) {
          const radius = (tick / top) * outer;
          const x = cx + radius * Math.cos(radians);
          const y = cy - radius * Math.sin(radians);
          parts.push(
            svg(
              'text',
              { x, y, 'text-anchor': 'middle', fill: color, transform: `rotate(${90 - angle}, ${x}, ${y})` },
              [`${tick}`],
            ),
          );
        }
      }

      root.replaceChildren(...parts, active);
    };

    const leave = () => {
      shown = -1;
      active.replaceChildren();
      tooltip.hide();
    };

    // Recharts shows the tooltip while the pointer is inside the outer ring, for the row whose corner is nearest
    // in angle, and puts it on the line to that corner, as far from the center as the pointer.
    const move = (event: PointerEvent) => {
      const box = element.getBoundingClientRect();
      const dx = event.clientX - box.left - cx;
      const dy = event.clientY - box.top - cy;
      const radius = Math.hypot(dx, dy);
      if (radius > outer || !data.length) return leave();
      const angle = (Math.atan2(dx, -dy) + 2 * Math.PI) % (2 * Math.PI);
      const index = Math.round(angle / turn(1)) % data.length;
      const [x, y] = at(radius, index);
      if (index === shown) return tooltip.place({ x, y });
      shown = index;
      const row = data[index];
      active.replaceChildren(
        ...series.map((item) => {
          const [dotX, dotY] = point(row, index, item.key);
          return svg('circle', { cx: dotX, cy: dotY, r: ACTIVE_DOT, fill: `var(--color-${item.key})` });
        }),
      );
      tooltip.show(context.tooltipContent(options.tooltip(row)), { x, y });
    };

    draw();
    const resized = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(draw);
    resized?.observe(element);
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerleave', leave);

    return {
      destroy() {
        resized?.disconnect();
        element.removeEventListener('pointermove', move);
        element.removeEventListener('pointerleave', leave);
        tooltip.destroy();
        root.remove();
      },
    };
  };
}
