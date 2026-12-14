import { Component, computed, input, numberAttribute } from '@angular/core';
import type { ClassValue } from 'clsx';
import { InView } from '@/lib/in-view';
import { override } from '@/lib/utils';

export type SparklineVariant = 'line' | 'area' | 'bars';

const optionalNumber = (value: unknown) => (value == null ? undefined : numberAttribute(value));
const round = (value: number) => Number(value.toFixed(2));
/** The fewest bars the box has room for, so a bar for one or two values is not a slab. */
const BAR_SLOTS = 5;

interface Point {
  readonly x: number;
  readonly y: number;
}

/** A smooth line through every point. Its tangents are the monotone ones of Steffen, so it never passes a high or a low of the data. */
function curve(points: readonly Point[]): string {
  const last = points.length - 1;
  const slopes = points.slice(1).map((point, at) => (point.y - points[at]!.y) / (point.x - points[at]!.x));
  const tangents = points.map((_, at) => {
    if (at === 0 || at === last) return slopes[at === 0 ? 0 : last - 1]!;
    const [before, after] = [slopes[at - 1]!, slopes[at]!];
    if (before * after <= 0) return 0;
    const [left, right] = [points[at]!.x - points[at - 1]!.x, points[at + 1]!.x - points[at]!.x];
    const through = (before * right + after * left) / (left + right);
    return Math.sign(before) * Math.min(2 * Math.abs(before), 2 * Math.abs(after), Math.abs(through));
  });
  return points
    .map(({ x, y }, at) => {
      if (at === 0) return `M${round(x)},${round(y)}`;
      const from = points[at - 1]!;
      const third = (x - from.x) / 3;
      return `C${round(from.x + third)},${round(from.y + tangents[at - 1]! * third)} ${round(x - third)},${round(y - tangents[at]! * third)} ${round(x)},${round(y)}`;
    })
    .join('');
}

// The drawing is a square of 100 that stretches to the box, and a stroke keeps its width in pixels.
// The padding leaves room for the half of the stroke that is outside the first, the last, the
// highest and the lowest point.
//
// The line always runs from left to right, as the axis of Chart does. `dir` makes the wipe follow
// it in a page that reads from right to left.
@Component({
  selector: '[t0Sparkline]',
  imports: [InView],
  host: {
    'data-slot': 'sparkline',
    role: 'img',
    '[attr.aria-label]': 'label() || null',
    '[attr.aria-hidden]': "label() ? null : 'true'",
    '[attr.data-variant]': 'variant()',
    '[class]': 'classes()',
  },
  template: `
    <span
      t0InView
      dir="ltr"
      class="motion-wipe block size-full [--motion-duration:var(--motion-duration-slower)] [--motion-ease:var(--motion-ease-in-out)]"
    >
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" [class]="plotClasses()">
        @if (variant() === 'bars') {
          <path [attr.d]="bars()" class="fill-current" />
        } @else {
          @if (variant() === 'area') {
            <path [attr.d]="area()" class="fill-current opacity-15" />
          }
          <path
            [attr.d]="line()"
            vector-effect="non-scaling-stroke"
            class="fill-none stroke-current stroke-2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        }
      </svg>
    </span>
  `,
})
export class Sparkline {
  /** The values from the oldest to the newest, at even steps. A value that is not a finite number is left out and keeps its place. */
  readonly data = input.required<readonly number[]>();
  readonly variant = input<SparklineVariant>('line');
  /** The value at the bottom. Set it with `max` to compare several sparklines. The lowest value otherwise, and at most 0 for bars. */
  readonly min = input(undefined, { transform: optionalNumber });
  /** The value at the top. The highest value otherwise, and at least 0 for bars. */
  readonly max = input(undefined, { transform: optionalNumber });
  /** What a screen reader reads, such as "Revenue, up 12% in 30 days". Without it the sparkline is hidden from one. */
  readonly label = input<string>();
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('inline-block h-8 w-24 shrink-0 align-middle', this.userClass()));
  protected readonly plotClasses = computed(() => `block size-full overflow-visible ${this.variant() === 'bars' ? '' : 'p-px'}`);

  /**
   * Where a value is between the top, 0, and the bottom, 100. A flat series is in the middle, unless it
   * is at or past the one bound that is set: then it is at the edge of that bound.
   */
  private readonly scale = computed(() => {
    const values = this.data().filter(Number.isFinite);
    const zero = this.variant() === 'bars' ? [0] : [];
    const [min, max] = [this.min(), this.max()];
    const low = min ?? Math.min(...values, ...zero);
    const high = max ?? Math.max(...values, ...zero);
    if (high > low) return (value: number) => Math.min(100, Math.max(0, (100 * (high - value)) / (high - low)));
    const flat = (min === undefined) === (max === undefined) ? 50 : min === undefined ? 0 : 100;
    return () => flat;
  });

  private readonly points = computed((): readonly Point[] => {
    const data = this.data();
    const y = this.scale();
    const points = data.map((value, at) => ({ value, x: data.length > 1 ? (100 * at) / (data.length - 1) : 0 })).filter(({ value }) => Number.isFinite(value));
    const drawn = points.map(({ value, x }) => ({ x, y: y(value) }));
    // One value is a level and not a point, so it is drawn across the box.
    return drawn.length === 1 ? [{ ...drawn[0]!, x: 0 }, { ...drawn[0]!, x: 100 }] : drawn;
  });

  protected readonly line = computed(() => curve(this.points()));

  protected readonly area = computed(() => {
    const points = this.points();
    return points.length ? `${this.line()}L${round(points.at(-1)!.x)},100L${round(points[0]!.x)},100Z` : '';
  });

  protected readonly bars = computed(() => {
    const data = this.data();
    const y = this.scale();
    const step = 100 / (Math.max(data.length, BAR_SLOTS) - 0.25);
    const zero = y(0);
    return data
      .map((value, at) => {
        if (!Number.isFinite(value)) return '';
        const [top, bottom] = [Math.min(y(value), zero), Math.max(y(value), zero)];
        return `M${round(at * step)},${round(top)}h${round(step * 0.75)}V${round(bottom)}h${round(-step * 0.75)}Z`;
      })
      .join('');
  });
}
