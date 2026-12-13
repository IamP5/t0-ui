import { Axis } from '@unovis/ts/components/axis';
import type { AxisConfigInterface } from '@unovis/ts/components/axis/config';

let canvas: HTMLCanvasElement | undefined;

/**
 * The x axis of shadcn's `<XAxis minTickGap={32} />` over one label for each whole number of its domain: Recharts'
 * default `interval="preserveEnd"`. From the last label back, it keeps each label that fits before the one it kept
 * last, `minTickGap` pixels apart, and moves the last label inwards when it hangs over the edge of the chart. It
 * counts each label as wide as Recharts measures it, in 12px of the chart's font. Unovis alone puts labels at round
 * numbers, and its own `tickValues` stay fixed while the width of the chart changes.
 */
export class ChartPreserveEndAxis<Datum> extends Axis<Datum> {
  private moved: { value: number; shift: number } | undefined;

  constructor(
    config: AxisConfigInterface<Datum>,
    /** The chart's `margin`: Recharts lets a label reach the edge of the chart, past the drawing. */
    private readonly margin: { left?: number; right?: number } = {},
    private readonly minTickGap = 32,
  ) {
    super(config);
  }

  override preRender(): void {
    this.pickTicks();
    super.preRender();
  }

  override _render(...args: Parameters<Axis<Datum>['_render']>): void {
    this.pickTicks();
    super._render(...args);
    const moved = this.moved;
    this.g
      .selectAll<SVGGElement, number>('g.tick')
      .select('text')
      .attr('transform', (value) =>
        moved && Number(value) === moved.value ? `translate(${moved.shift},0)` : null,
      );
  }

  private pickTicks(): void {
    const { config, xScale } = this;
    const format = config.tickFormat;
    canvas ??= document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context || !format) return;
    context.font = `12px ${getComputedStyle(this.element).fontFamily}`;
    const [first, last] = xScale.domain().map(Number);
    const start = xScale.range()[0] - (this.margin.left ?? 0);
    let end = xScale.range()[1] + (this.margin.right ?? 0);
    const values = Array.from(
      { length: Math.floor(last) - Math.ceil(first) + 1 },
      (_, index) => Math.ceil(first) + index,
    );
    const kept: number[] = [];
    this.moved = undefined;
    for (let index = values.length - 1; index >= 0; index--) {
      const value = values[index];
      const size = context.measureText(`${format(value, index, values)}`).width;
      let coordinate = xScale(value);
      if (index === values.length - 1 && coordinate + size / 2 > end) {
        this.moved = { value, shift: end - size / 2 - coordinate };
        coordinate = end - size / 2;
      }
      if (coordinate - size / 2 >= start && coordinate + size / 2 <= end) {
        end = coordinate - (size / 2 + this.minTickGap);
        kept.unshift(value);
      }
    }
    config.tickValues = kept;
  }
}
