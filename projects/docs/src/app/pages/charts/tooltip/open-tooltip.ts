// What upstream's tooltip charts need that the registry chart component has no part for yet: Recharts' stacked bars
// with their own corners, and a tooltip that is open on load as Recharts' `defaultIndex` opens it. Promote these
// to `projects/registry/src/ui/chart` once another chart type needs them.
import { StackedBar } from '@unovis/ts/components/stacked-bar';
import type { StackedBarConfigInterface } from '@unovis/ts/components/stacked-bar/config';
import { Tooltip } from '@unovis/ts/components/tooltip';
import { ChartTooltip } from '@/components/ui/chart/chart';

/** Recharts' `radius={[topLeft, topRight, bottomRight, bottomLeft]}` of a `<Bar>`. */
export type BarRadius = readonly [number, number, number, number];

function rectPath(x: number, y: number, w: number, h: number, radius: BarRadius): string {
  const limit = Math.min(w / 2, h / 2);
  const [tl, tr, br, bl] = radius.map((r) => Math.max(0, Math.min(r, limit)));
  return [
    `M${x},${y + tl}`,
    tl ? `A${tl},${tl},0,0,1,${x + tl},${y}` : '',
    `L${x + w - tr},${y}`,
    tr ? `A${tr},${tr},0,0,1,${x + w},${y + tr}` : '',
    `L${x + w},${y + h - br}`,
    br ? `A${br},${br},0,0,1,${x + w - br},${y + h}` : '',
    `L${x + bl},${y + h}`,
    bl ? `A${bl},${bl},0,0,1,${x},${y + h - bl}` : '',
    'Z',
  ].join('');
}

/**
 * Unovis' StackedBar with the corners Recharts gives each `<Bar>` of a stack, `radius[i]` for the `i`th series.
 * Recharts makes a bar 80% of its band rounded down to a whole pixel, from a tenth of the band in: Unovis
 * centers the bar in its band, so the bar starts where the unrounded one would.
 */
export class RoundedStackedBar<Datum> extends StackedBar<Datum> {
  constructor(
    config: StackedBarConfigInterface<Datum>,
    private readonly radius: readonly BarRadius[],
  ) {
    super(config);
  }

  override _getBarPath(d: Parameters<StackedBar<Datum>['_getBarPath']>[0], isEntering = false, isNewGroup = true): string {
    if (isEntering) return super._getBarPath(d, isEntering, isNewGroup);
    const width = this._getBarWidth();
    const top = this.yScale(Math.max(...d.stacked));
    const bottom = this.yScale(Math.min(...d.stacked));
    return rectPath(-width / 2, top, Math.trunc(width), bottom - top, this.radius[d.stackIndex] ?? [0, 0, 0, 0]);
  }
}

/** The room Recharts leaves around the plot of a `<BarChart>` with an `<XAxis>`: 5px and the 30px of the axis. */
const PLOT = { top: 5, right: 5, bottom: 35, left: 5 };

/**
 * `ChartTooltip` placed by Recharts' rule: 10px right of and below the point, and left of or above it where the
 * tooltip would pass the right or the bottom of the plot, not of the whole drawing. Recharts keeps it inside the
 * plot, which starts 5px in; Unovis keeps it 10px in, so its own clamp is replaced.
 */
export class PlotTooltip extends ChartTooltip {
  constructor() {
    // `ChartTooltip` shifts by 5px after Unovis' 5px margin, which lands 1px past Recharts' 10px here.
    super({ horizontalShift: 4 });
    Object.assign(this, {
      _constraintPosToContainer: (x: number, y: number, width: number, height: number) => {
        const room = this.getContainer();
        const clamp = (value: number, size: number, limit: number) =>
          Math.max(PLOT.top, Math.min(value, limit - size - PLOT.top));
        return [clamp(x, width, room.scrollWidth), clamp(y, height, room.scrollHeight)];
      },
    });
  }

  override place(pos: { x: number; y: number }): void {
    const room = this.getContainer();
    const tooltip = this.element;
    const width = Math.round(room.clientWidth);
    const height = Math.round(room.clientHeight);
    this.config.verticalPlacement = pos.y + 10 + tooltip.offsetHeight > height - PLOT.bottom ? 'top' : 'bottom';
    this.overrideHorizontalPlacement(pos.x + 10 + tooltip.offsetWidth > width - PLOT.right ? 'left' : 'right');
    Tooltip.prototype.place.call(this, pos);
  }
}

/**
 * Recharts' `<ChartTooltip defaultIndex={index} />`: an `onRenderComplete` for the container that opens `tooltip`
 * with `content` over the band of the `index`th of `count` rows, halfway down the drawing, until the pointer first
 * comes onto the chart. From then on the crosshair moves it, as the pointer moves Recharts' tooltip.
 */
export function openAt(
  element: HTMLElement,
  tooltip: Tooltip,
  index: number,
  count: number,
  content: () => string | HTMLElement,
): () => void {
  let touched = false;
  element.addEventListener('pointerenter', () => (touched = true), { once: true });
  return () => {
    if (touched || !tooltip.hasContainer()) return;
    const width = element.clientWidth;
    const height = Math.round(element.clientHeight);
    const band = (width - PLOT.left - PLOT.right) / count;
    tooltip.show(content(), { x: PLOT.left + band * (index + 0.5), y: (PLOT.top + height) / 2 });
  };
}
