import { Component, DestroyRef, ElementRef, NgZone, afterNextRender, computed, effect, inject, input, untracked } from '@angular/core';
import { Area } from '@unovis/ts/components/area';
import { XYContainer } from '@unovis/ts/containers/xy-container';
import { CurveType } from '@unovis/ts/types/curve';
import {
  ChartContainer,
  ChartCrosshair,
  chartPayload,
  chartTicks,
  chartXAxis,
  chartYAxis,
  type ChartConfig,
  type ChartContext,
  type ChartFactory,
} from '@/components/ui/chart/chart';
import { animateSpring, springOf, type SpringAnimation } from '@/lib/spring';
import { longDate, rangeText, shortDate, type Day, type Range } from './days';

/** The room beside the plot: the numbers of the scale at its start, and half a thumb of the brush at its end. */
const START = 40;
const END = 12;
/** A label of the dates and the space after it, in px. */
const LABEL = 64;

const svgDefs = `
  <linearGradient id="chart-brush-fill" x1="0" y1="0" x2="0" y2="1">
    <stop offset="5%" stop-color="var(--color-visitors)" stop-opacity="0.5" />
    <stop offset="95%" stop-color="var(--color-visitors)" stop-opacity="0.05" />
  </linearGradient>
`;

const compact = new Intl.NumberFormat('en-US', { notation: 'compact' });

/** Which days can have a label, from each day to the first of each quarter. */
const LABELED: readonly ((date: Date, index: number) => boolean)[] = [
  () => true,
  (_, index) => index % 2 === 0,
  (date) => date.getUTCDay() === 1,
  (date, index) => date.getUTCDay() === 1 && index % 2 === 0,
  (date) => date.getUTCDate() === 1,
  (date) => date.getUTCDate() === 1 && date.getUTCMonth() % 3 === 0,
];

const labelSets = (days: readonly Day[]): number[][] =>
  LABELED.map((labeled) => days.flatMap((day, index) => (labeled(new Date(day.date), index) ? [index] : [])));

/** The days between `from` and `to` that get a label: those of the first set that has room in `width`. */
function labeledDays(sets: readonly (readonly number[])[], from: number, to: number, width: number): number[] {
  const most = Math.max(2, Math.floor(width / LABEL));
  let shown: number[] = [];
  for (const set of sets) {
    shown = set.filter((index) => index >= from && index <= to);
    if (shown.length <= most) break;
  }
  // The label of a day at the very end would be cut by the edge.
  return shown.filter((index) => ((to - index) / (to - from)) * width > 8);
}

/**
 * The visitors of the days in `range`. The drawing holds all days and shows a part of them, so it is never made again
 * while the range moves. The scale follows the busiest day in the range.
 */
@Component({
  selector: 't0-range-chart',
  imports: [ChartContainer],
  host: { class: 'block' },
  template: `
    <div t0ChartContainer [config]="config()" [chart]="chart()" [label]="label()" class="aspect-auto size-full">
      <div class="sr-only">
        <table>
          <caption>{{ caption() }}</caption>
          <thead>
            <tr>
              <th scope="col">Day</th>
              <th scope="col">Visitors</th>
            </tr>
          </thead>
          <tbody>
            @for (day of rows(); track day.date) {
              <tr>
                <th scope="row">{{ day.date }}</th>
                <td>{{ day.visitors }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class RangeChart {
  readonly config = input.required<ChartConfig>();
  readonly days = input.required<readonly Day[]>();
  readonly range = input.required<Range>();
  /** Whether the chart glides to the next range. Without it a new range is there at once, as a drag needs. */
  readonly glide = input(false);

  protected readonly caption = computed(() => `Visitors per day, ${rangeText(this.days(), this.range())}`);
  protected readonly label = computed(() => `${this.caption()}, area chart`);
  protected readonly rows = computed(() => this.days().slice(this.range()[0], this.range()[1] + 1));
  /** The numbers of the scale. The last one is its top. */
  readonly #scale = computed(() => chartTicks(0, Math.max(1, ...this.rows().map((day) => day.visitors))));

  readonly #host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #zone = inject(NgZone);
  /**
   * Unovis draws in the next frame, and a second call before that puts the drawing off by another one. So a glide that
   * called it on each frame would draw nothing until its end. `waiting` is true until the call is drawn.
   */
  #drawn: { readonly chart: XYContainer<Day>; readonly place: () => void; waiting: boolean } | undefined;
  /** What the drawing shows now. On the way to another range, `from` and `to` are between two days. */
  #view: { from: number; to: number; top: number } | undefined;
  #ticks: readonly number[] = [];
  #gliding: SpringAnimation | undefined;
  #scaling: SpringAnimation | undefined;

  constructor() {
    effect(() => {
      const range = this.range();
      const scale = this.#scale();
      const glide = this.glide();
      untracked(() => this.#zone.runOutsideAngular(() => this.#go(range, scale, glide)));
    });
    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(() => {
      this.#gliding?.stop();
      this.#scaling?.stop();
    });
    // Unovis draws again for another width, with the labels it has. A narrower chart has room for fewer.
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') return;
      const resize = new ResizeObserver(() => this.#drawn?.place());
      resize.observe(this.#host);
      destroyRef.onDestroy(() => resize.disconnect());
    });
  }

  #go([from, to]: Range, scale: readonly number[], glide: boolean): void {
    const top = scale.at(-1)!;
    const before = this.#ticks.at(-1);
    this.#ticks = scale;
    const last = this.#view;
    this.#gliding?.stop();
    if (!last) {
      this.#view = { from, to, top };
      return;
    }
    const spring = springOf(this.#host, 'morph');
    if (glide) {
      const { from: start, to: end } = last;
      const onUpdate = (part: number) => this.#show({ from: start + (from - start) * part, to: end + (to - end) * part });
      this.#gliding = animateSpring({ from: 0, to: 1, spring, onUpdate });
    } else {
      this.#show({ from, to });
    }
    if (top === before) return;
    const velocity = this.#scaling?.velocity();
    this.#scaling?.stop();
    this.#scaling = animateSpring({ from: last.top, to: top, velocity, spring, onUpdate: (top) => this.#show({ top }) });
  }

  #show(change: Partial<{ from: number; to: number; top: number }>): void {
    Object.assign(this.#view!, change);
    const drawn = this.#drawn;
    if (!drawn) return;
    drawn.place();
    if (drawn.waiting) return;
    drawn.waiting = true;
    void drawn.chart.render(0).then(() => (drawn.waiting = false));
  }

  protected readonly chart = computed<ChartFactory>(() => {
    const days = this.days();
    const sets = labelSets(days);
    return (element, context) => this.#draw(element, context, days, sets);
  });

  #draw(element: HTMLElement, context: ChartContext, days: readonly Day[], sets: readonly (readonly number[])[]) {
    // Right to left, the first day is on the right, where the brush under the chart has it.
    const rtl = getComputedStyle(element).direction === 'rtl';
    const at = (index: number) => (rtl ? -index : index);
    const xAxis = chartXAxis<Day>({ tickFormat: (x) => shortDate(days[Math.abs(Number(x))]) });
    const yAxis = chartYAxis<Day>([], { position: rtl ? 'right' : 'left', tickFormat: (value) => compact.format(Number(value)) });

    const chart = new XYContainer<Day>(
      element,
      {
        autoMargin: false,
        margin: { top: 8, right: rtl ? START : END, bottom: 30, left: rtl ? END : START },
        bleed: { top: 0, right: 0, bottom: 0, left: 0 },
        // Unovis draws 2px past the plot, and the first day would start left of the strip under it.
        clipPathExtend: 0,
        svgDefs,
        components: [
          new Area<Day>({
            x: (_, index) => at(index),
            y: (day) => day.visitors,
            color: 'url(#chart-brush-fill)',
            opacity: 1,
            curveType: CurveType.MonotoneX,
            line: true,
            lineColor: 'var(--color-visitors)',
            lineWidth: 1.5,
          }),
        ],
        xAxis,
        yAxis,
        crosshair: new ChartCrosshair<Day>({
          color: 'var(--color-visitors)',
          template: (day) => context.tooltipContent({ label: longDate(day), payload: chartPayload(['visitors'], day) }),
        }),
      },
      [...days],
    );

    // Unovis places the numbers of the scale by their left and right end, which a page from right to left swaps.
    chart.element.style.direction = 'ltr';

    const place = () => {
      const { from, to, top } = this.#view!;
      const ends = [at(from), at(to)];
      chart.config.xDomain = rtl ? [ends[1], ends[0]] : [ends[0], ends[1]];
      chart.config.yDomain = [0, top];
      xAxis.config.tickValues = labeledDays(sets, from, to, element.clientWidth - START - END).map(at);
      yAxis.config.tickValues = [...this.#ticks];
    };
    place();
    this.#drawn = { chart, place, waiting: false };
    return chart;
  }
}
