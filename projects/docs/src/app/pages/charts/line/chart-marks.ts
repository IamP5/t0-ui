import { XYComponentCore } from '@unovis/ts/core/xy-component';
import {
  XYComponentDefaultConfig,
  type XYComponentConfigInterface,
} from '@unovis/ts/core/xy-component/config';
import type { NumericAccessor } from '@unovis/ts/types/accessor';

export interface ChartMarksConfig<Datum> extends Partial<XYComponentConfigInterface<Datum>> {
  x: NumericAccessor<Datum>;
  y: NumericAccessor<Datum>;
  /** The SVG of one point, drawn around the origin. */
  mark: (datum: Datum, index: number) => string;
}

/**
 * Recharts' `dot` and `LabelList` of a `<Line>`: any SVG at each point of the data. Unovis' Scatter
 * has only its own symbols, keeps its labels 5px off a point and clips them to the drawing.
 */
export class ChartMarks<Datum> extends XYComponentCore<Datum, ChartMarksConfig<Datum>> {
  constructor(config: ChartMarksConfig<Datum>) {
    super();
    // Recharts draws a dot or a label past the edge of the drawing.
    this.clippable = false;
    this._defaultConfig = XYComponentDefaultConfig as ChartMarksConfig<Datum>;
    this.setConfig(config);
  }

  override _render(): void {
    const { config, datamodel, xScale, yScale } = this;
    const value = (accessor: NumericAccessor<Datum>, datum: Datum, index: number) =>
      typeof accessor === 'function' ? Number(accessor(datum, index)) : Number(accessor);
    this.g
      .selectAll<SVGGElement, Datum>('g')
      .data(datamodel.data)
      .join('g')
      .attr(
        'transform',
        (datum, index) =>
          `translate(${xScale(value(config.x, datum, index))},${yScale(value(config.y, datum, index))})`,
      )
      .html((datum, index) => config.mark(datum, index));
  }
}

/** Recharts' dot: a circle of radius `r`, with the stroke of the line around it unless `strokeWidth` says otherwise. */
export const dot = (r: number, fill: string, strokeWidth = 2, stroke = fill) =>
  `<circle r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}" />`;

/** Recharts' `<LabelList position="top" offset={12} className="fill-foreground" fontSize={12} />`. */
export const label = (text: string | number) =>
  `<text y="-12" text-anchor="middle" font-size="12" class="fill-foreground">${text}</text>`;
