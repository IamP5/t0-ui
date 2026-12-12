// Recharts' polar layout for the radial charts, on Unovis' RadialBar and Donut. The registry chart component has no
// polar frame yet; promote this file there once a second chart type needs it.

/** Recharts measures an angle in degrees, counterclockwise from 3 o'clock. Unovis takes radians, clockwise from 12. */
export function polarAngle(degrees: number): number {
  return ((90 - degrees) * Math.PI) / 180;
}

/** One ring of a radial bar chart, in pixels from the center. */
export interface PolarRing {
  readonly inner: number;
  readonly outer: number;
}

/**
 * Recharts' rings for `count` bars between `innerRadius` and `outerRadius`: each bar has a `count`th of the room,
 * starts a tenth of it out, and is 80% of it wide, rounded down to a whole pixel. The first bar is the innermost.
 * `radius`, `trackWidth` and `trackPadding` are the same rings for a Unovis RadialBar with `reverseOrder`.
 */
export function polarRings(
  innerRadius: number,
  outerRadius: number,
  count: number,
): { rings: PolarRing[]; radius: number; trackWidth: number; trackPadding: number } {
  const band = (outerRadius - innerRadius) / count;
  const size = Math.trunc(band * 0.8);
  const rings = Array.from({ length: count }, (_, index) => {
    const inner = innerRadius + band * 0.1 + band * index;
    return { inner, outer: inner + size };
  });
  return { rings, radius: rings.at(-1)!.outer, trackWidth: size, trackPadding: band - size };
}

/** The point at `degrees` on a circle of `radius` around the center, in Recharts' angles. */
function point(radius: number, degrees: number): [number, number] {
  const radians = (degrees * Math.PI) / 180;
  return [radius * Math.cos(radians), -radius * Math.sin(radians)];
}

/** Recharts' `<PolarGrid gridType="circle" />`: a circle at each of `radii`, and a line at each of `angles`. */
export function polarGrid(radii: readonly number[], angles: readonly number[], inner: number, outer: number): string {
  const circles = radii.map((r) => `<circle r="${r}" fill="none" class="stroke-border" />`);
  const lines = angles.map((angle) => {
    const [x1, y1] = point(inner, angle);
    const [x2, y2] = point(outer, angle);
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="stroke-border" />`;
  });
  return [...circles, ...lines].join('');
}

let nextLabelPath = 0;

/**
 * Recharts' `<LabelList position="insideStart" />` on radial bars: each text follows the middle of its ring,
 * from 5 degrees past `startAngle`, counterclockwise.
 */
export function polarLabels(rings: readonly PolarRing[], texts: readonly string[], startAngle: number, textClass: string): string {
  return rings
    .map((ring, index) => {
      const id = `t0-radial-label-${++nextLabelPath}`;
      const radius = (ring.inner + ring.outer) / 2;
      const path = `M${point(radius, startAngle + 5).join(',')} A${radius},${radius},0,1,0,${point(radius, startAngle + 4).join(',')}`;
      return `<text class="${textClass}" font-size="11" dominant-baseline="central"><defs><path id="${id}" d="${path}" /></defs><textPath href="#${id}">${texts[index]}</textPath></text>`;
    })
    .join('');
}

/**
 * Draws SVG `markup` around the center of the drawing of a Unovis component, under what the component draws
 * or over it. Coordinates in `markup` are from the center.
 */
export function polarLayer(component: { g: { node(): Element | null } }, markup: string, where: 'under' | 'over'): void {
  const group = component.g.node();
  if (!group) return;
  const layer = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  layer.setAttribute('x', '50%');
  layer.setAttribute('y', '50%');
  layer.setAttribute('overflow', 'visible');
  layer.setAttribute('pointer-events', 'none');
  layer.innerHTML = markup;
  group.insertBefore(layer, where === 'under' ? group.firstChild : null);
}
