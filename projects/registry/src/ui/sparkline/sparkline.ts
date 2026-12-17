import { NgTemplateOutlet } from '@angular/common';
import { Component, ElementRef, LOCALE_ID, booleanAttribute, computed, inject, input, numberAttribute, output, signal, type OnInit } from '@angular/core';
import { clamp, stepFromKey } from '@ui-sdk/angular/number';
import { usePart, usePrimitive } from '@ui-sdk/angular/primitive';
import { createChange, css, definePrimitive, type ChangeDetails } from '@ui-sdk/core';
import type { ClassValue } from 'clsx';
import { InView } from '@/lib/in-view';
import { cn, override } from '@/lib/utils';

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

// Scrub ---------------------------------------------------------------------------------------------

export type SparklineScrubReason = 'scrub' | 'step-key' | 'escape-key' | 'focus-out' | 'imperative';

interface ScrubOptions {
  /** Whether the sparkline is a slider. Else it is a picture, and this does nothing. */
  interactive?: boolean;
  /** The point under the cursor, or null while nothing scrubs. */
  value?: number | null;
  defaultValue?: number | null;
  /** The points that have a value, from the first. A cursor rests on one of them. */
  stops?: readonly number[];
  /** The point nearest to a place of the pointer across the page. */
  pick?: (clientX: number) => number;
  /** What a screen reader says for a point. */
  describe?: (index: number) => string;
  disabled?: boolean;
  onValueChange?: (value: number | null, details: ChangeDetails<SparklineScrubReason>) => void;
}

/** The stop nearest to a point. */
const nearestStop = (stops: readonly number[], index: number) =>
  stops.reduce((best, stop) => (Math.abs(stop - index) < Math.abs(best - index) ? stop : best), stops[0] ?? 0);

const scrubOf = definePrimitive({
  name: 'sparkline',
  options: {
    interactive: 'boolean',
    value: 'value',
    defaultValue: 'value',
    stops: 'value',
    pick: 'value',
    describe: 'value',
    disabled: 'boolean',
    onValueChange: 'callback',
  },
  state: (options: ScrubOptions) => ({
    value: options.value ?? options.defaultValue ?? null,
    interactive: options.interactive ?? false,
    stops: options.stops ?? [],
    describe: options.describe,
    disabled: options.disabled ?? false,
  }),
  sync: (options) => ({
    ...(options.value === undefined ? {} : { value: options.value }),
    interactive: options.interactive ?? false,
    stops: options.stops ?? [],
    describe: options.describe,
    disabled: options.disabled ?? false,
  }),
  api: (context) => {
    const { store } = context;
    const change = createChange(context);
    /** The finger or pen that scrubs. A mouse scrubs on hover and holds nothing. */
    let held: number | null = null;
    /** A value a parent controls comes back with its next render, so the last one asked for is kept here. */
    let last: number | null = store.get().value;
    const stops = () => store.get().stops;
    const set = (value: number | null, reason: SparklineScrubReason, event?: Event) => {
      if (value === last) return;
      if (change('value', value, { reason, event })) last = value;
    };
    const at = (event: PointerEvent) => nearestStop(stops(), context.options().pick?.(event.clientX) ?? stops().at(-1) ?? 0);
    const off = () => !store.get().interactive || store.get().disabled || !stops().length;
    // A parent that sets the point, or does not take the one asked for, has the last word.
    context.onOptions((options) => {
      if (options.value !== undefined) last = options.value;
    });

    return {
      /** Puts the cursor on a point, or takes it away with null. */
      setValue(value: number | null) {
        if (value !== null && !Number.isFinite(value)) throw new Error(`setValue takes a point or null, not ${JSON.stringify(value)}.`);
        set(value === null || !stops().length ? null : nearestStop(stops(), value), 'imperative');
      },

      pointerdown(event: PointerEvent, el: HTMLElement) {
        if (off() || event.button !== 0) return;
        // A finger is held until it lifts, also when it leaves the line. A page that scrolls takes it with `pointercancel`.
        if (event.pointerType !== 'mouse') {
          held = event.pointerId;
          try {
            el.setPointerCapture(event.pointerId);
          } catch {
            // The pointer is gone already.
          }
        }
        set(at(event), 'scrub', event);
      },

      pointermove(event: PointerEvent) {
        if (off()) return;
        if (event.pointerType === 'mouse' ? held === null : held === event.pointerId) set(at(event), 'scrub', event);
      },

      pointerend(event: PointerEvent) {
        if (held !== event.pointerId) return;
        held = null;
        set(null, 'scrub', event);
      },

      pointerleave(event: PointerEvent) {
        if (held === null && event.pointerType === 'mouse') set(null, 'scrub', event);
      },

      keydown(event: KeyboardEvent) {
        if (off() || event.ctrlKey || event.metaKey || event.altKey) return;
        const all = stops();
        const now = last ?? store.get().value;
        if (event.key === 'Escape') {
          if (now === null) return;
          event.preventDefault();
          return set(null, 'escape-key', event);
        }
        // The line runs from left to right in every direction of the page.
        const move = stepFromKey(event, { dir: 'ltr' });
        if (!move) return;
        event.preventDefault();
        const from = now === null ? all.length - 1 : all.indexOf(now);
        const to =
          'bound' in move
            ? move.bound === 'min'
              ? 0
              : all.length - 1
            : clamp(from + move.direction * (move.size === 'large' ? Math.max(1, Math.round(all.length / 6)) : 1), 0, all.length - 1);
        set(all[to] ?? null, 'step-key', event);
      },

      blur(event: FocusEvent) {
        if (held === null && !off()) set(null, 'focus-out', event);
      },
    };
  },
  slots: (slot) => ({
    // A picture until it is interactive. Then it is a slider, which the arrow keys and a pointer move.
    root: slot<object, { value: number | null; scrubbing: boolean }>({
      keys: ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', 'Escape'],
      state: ({ value, interactive }) => ({ value: interactive ? value : null, scrubbing: interactive && value !== null }),
      attrs: (state) => {
        if (!state.interactive) return { role: 'img' };
        const latest = state.stops.at(-1) ?? 0;
        return {
          role: 'slider',
          tabindex: state.disabled || !state.stops.length ? undefined : '0',
          'aria-valuemin': '1',
          'aria-valuemax': String(latest + 1),
          'aria-valuenow': String((state.value ?? latest) + 1),
          'aria-valuetext': state.stops.length ? state.describe?.(state.value ?? latest) : undefined,
          'aria-disabled': state.disabled ? 'true' : undefined,
          'data-scrubbing': state.value === null ? undefined : '',
          // A swipe up or down still scrolls the page.
          style: css({ 'touch-action': 'pan-y pinch-zoom', 'user-select': 'none', '-webkit-user-select': 'none' }),
        };
      },
      on: {
        pointerdown: (event, { el, api }) => api.pointerdown(event, el!),
        pointermove: (event, { api }) => api.pointermove(event),
        pointerup: (event, { api }) => api.pointerend(event),
        pointercancel: (event, { api }) => api.pointerend(event),
        pointerleave: (event, { api }) => api.pointerleave(event),
        keydown: (event, { api }) => api.keydown(event),
        focusout: (event, { api }) => api.blur(event),
      },
    }),
  }),
  agent: { actions: ['setValue'], shown: (state) => state.interactive && !state.disabled },
});

// The drawing is a square of 100 that stretches to the box, and a stroke keeps its width in pixels.
// The padding leaves room for the half of the stroke that is outside the first, the last, the
// highest and the lowest point.
//
// The line always runs from left to right, as the axis of Chart does. `dir` makes the wipe follow
// it in a page that reads from right to left.
@Component({
  selector: '[t0Sparkline]',
  exportAs: 't0Sparkline',
  imports: [InView, NgTemplateOutlet],
  host: {
    'data-slot': 'sparkline',
    '[attr.aria-label]': 'label() || null',
    '[attr.aria-hidden]': "interactive() || label() ? null : 'true'",
    '[attr.data-variant]': 'variant()',
    '[class]': 'classes()',
  },
  template: `
    <ng-template #shapes>
      @if (variant() === 'bars') {
        <svg:path [attr.d]="bars()" class="fill-current" />
      } @else {
        @if (variant() === 'area') {
          <svg:path [attr.d]="area()" class="fill-current opacity-15" />
        }
        <svg:path
          [attr.d]="line()"
          vector-effect="non-scaling-stroke"
          class="fill-none stroke-current stroke-2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      }
    </ng-template>
    <span
      t0InView
      dir="ltr"
      class="motion-wipe block size-full [--motion-duration:var(--motion-duration-slower)] [--motion-ease:var(--motion-ease-in-out)]"
    >
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" [class]="plotClasses()" [style.clip-path]="cursor()?.drawn ?? null">
        <ng-container *ngTemplateOutlet="shapes" />
      </svg>
    </span>
    @if (cursor(); as cursor) {
      <span dir="ltr" aria-hidden="true" class="pointer-events-none absolute inset-0">
        <svg data-slot="sparkline-trail" viewBox="0 0 100 100" preserveAspectRatio="none" [class]="trailClasses()" [style.clip-path]="cursor.trail">
          <ng-container *ngTemplateOutlet="shapes" />
        </svg>
        <!-- The cursor is as wide as the box and moves past its end, where it must not make the page scroll. The 8px leave room for the dot. -->
        <span class="absolute -inset-2 overflow-clip">
          <span class="absolute inset-2">
            <span data-slot="sparkline-cursor" [class]="cursorClasses" [style.translate]="cursor.x">
              <span class="absolute inset-y-0 start-0 w-px bg-muted-foreground/50"></span>
            </span>
            @if (variant() !== 'bars') {
              <span [class]="dotPlaceClasses" [style.translate]="cursor.x + ' ' + cursor.y">
                <span data-slot="sparkline-dot" [class]="dotClasses"></span>
              </span>
            }
          </span>
        </span>
      </span>
    }
  `,
})
export class Sparkline implements OnInit {
  /** The values from the oldest to the newest, at even steps. A value that is not a finite number is left out and keeps its place. */
  readonly data = input.required<readonly number[]>();
  readonly variant = input<SparklineVariant>('line');
  /** The value at the bottom. Set it with `max` to compare several sparklines. The lowest value otherwise, and at most 0 for bars. */
  readonly min = input(undefined, { transform: optionalNumber });
  /** The value at the top. The highest value otherwise, and at least 0 for bars. */
  readonly max = input(undefined, { transform: optionalNumber });
  /** What a screen reader reads, such as "Revenue, up 12% in 30 days". Without it the sparkline is hidden from one. An interactive one needs it. */
  readonly label = input<string>();
  /**
   * Makes the line a slider that a finger, a mouse or the arrow keys scrub, as in the Stocks app: a
   * cursor and a dot follow, and the part after the cursor dims. Read the point from `activeIndex`.
   */
  readonly interactive = input(false, { transform: booleanAttribute });
  /**
   * The point under the cursor of an interactive sparkline, from 0, or null while nothing scrubs it.
   * Bind it with `[(activeIndex)]` to read it, or set it to put the cursor on a point.
   */
  readonly activeIndex = input<number | null>();
  readonly activeIndexChange = output<number | null>();
  /** What each point is, such as its date. A screen reader says it with the value. */
  readonly labels = input<readonly string[]>([]);
  /** The options of `Intl.NumberFormat` for the value a screen reader says. */
  readonly format = input<Intl.NumberFormatOptions>({});
  /** The language of the format, such as `de-DE`. Unset, it is the `LOCALE_ID` of the app. */
  readonly locale = input<string>();
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly appLocale = inject(LOCALE_ID);


  protected readonly classes = computed(() =>
    override(
      `inline-block h-8 w-24 shrink-0 align-middle ${this.interactive() ? 'group/sparkline relative rounded-sm outline-hidden focus-visible:ring-3 focus-visible:ring-ring/50' : ''}`,
      this.userClass(),
    ),
  );
  protected readonly plotClasses = computed(
    () =>
      `block size-full overflow-visible ${this.variant() === 'bars' ? '' : 'p-px'} ${this.interactive() ? 'transition-[clip-path] [transition-duration:calc(var(--motion-duration-morph)*var(--motion-speed)*var(--motion-movement))] ease-motion-morph' : ''}`,
  );

  // The part after the cursor is drawn again over the line, in a dim color, and fades in as the scrub
  // starts. The cut between the two moves with the cursor, on the same timing.
  protected readonly trailClasses = computed(() =>
    cn(
      'absolute inset-0 block size-full overflow-visible text-muted-foreground/30 transition-[clip-path,opacity] [transition-duration:calc(var(--motion-duration-morph)*var(--motion-speed)*var(--motion-movement)),calc(var(--motion-duration-effects)*var(--motion-speed))] [transition-timing-function:var(--motion-ease-morph),var(--motion-ease-effects)]',
      this.variant() !== 'bars' && 'p-px',
      !this.scrubbing() && 'opacity-0',
    ),
  );

  // The cursor and the dot cover the box and move with `translate` in % of it, so a new point that
  // comes halfway takes over the transition, and no frame is drawn in a script.
  protected readonly cursorClasses =
    'absolute inset-0 opacity-0 transition-[translate,opacity] [transition-duration:calc(var(--motion-duration-morph)*var(--motion-speed)*var(--motion-movement)),calc(var(--motion-duration-effects)*var(--motion-speed))] [transition-timing-function:var(--motion-ease-morph),var(--motion-ease-effects)] group-data-scrubbing/sparkline:opacity-100';
  protected readonly dotPlaceClasses =
    'absolute inset-0 transition-[translate] [transition-duration:calc(var(--motion-duration-morph)*var(--motion-speed)*var(--motion-movement))] ease-motion-morph';
  protected readonly dotClasses =
    'absolute top-0 start-0 -ms-1.25 -mt-1.25 size-2.5 rounded-full border-5 border-current ring-2 ring-background opacity-0 scale-70 transition-[scale,opacity] duration-motion-effects ease-motion-effects group-data-scrubbing/sparkline:opacity-100 group-data-scrubbing/sparkline:scale-100';

  /** The points that have a value. */
  protected readonly stops = computed(() => this.data().flatMap((value, at) => (Number.isFinite(value) ? [at] : [])));

  protected readonly scrubbing = computed(() => this.scrub().scrubbing && this.stops().length > 0);

  /** The point the cursor is on: the one scrubbed, or the newest one, where it waits out of sight. */
  private readonly shown = computed(() => {
    const stops = this.stops();
    const active = this.scrub().value;
    return active !== null && stops.includes(active) ? active : (stops.at(-1) ?? null);
  });

  /** A template that reads `activeValue` before the sparkline in it runs before `data` has a value. */
  readonly #given = signal(false);

  /** The value of the point under the cursor, or of the newest point while nothing scrubs. Null without data. */
  readonly activeValue = computed(() => {
    if (!this.#given()) return null;
    const at = this.shown();
    return at === null ? null : this.data()[at]!;
  });

  private readonly formatter = computed(() => new Intl.NumberFormat(this.locale() ?? this.appLocale, this.format()));

  /** What a screen reader says for a point: its label, or "Latest" for the newest point, and its value. */
  private readonly describe = (at: number): string => {
    const name = this.labels()[at] ?? (at === this.stops().at(-1) ? 'Latest' : `Point ${at + 1}`);
    return `${name}: ${this.formatter().format(this.data()[at]!)}`;
  };

  /** The width of one bar slot, in % of the box. */
  private readonly step = computed(() => 100 / (Math.max(this.data().length, BAR_SLOTS) - 0.25));

  /**
   * Where the cursor and the dot are, and where the line is cut, as CSS. A point is at its share of the
   * box inside the padding of the line. While nothing scrubs, the cut is past the end of the line.
   */
  protected readonly cursor = computed(() => {
    if (!this.interactive()) return null;
    const at = this.shown();
    const count = this.data().length;
    const bars = this.variant() === 'bars';
    const pad = bars ? 0 : 1;
    const along = (share: number) => `calc(${pad}px + (100% - ${2 * pad}px) * ${round(share)})`;
    const point = at === null ? null : this.points().find((_, index) => this.stops()[index] === at);
    const x = at === null ? 1 : bars ? ((at + 0.375) * this.step()) / 100 : count > 1 ? at / (count - 1) : 1;
    const y = at === null ? 0.5 : bars ? this.scale()(this.data()[at]!) / 100 : (point?.y ?? this.points().at(-1)?.y ?? 50) / 100;
    // Bars are cut between two bars, and a line at its point.
    const cut = bars && at !== null ? Math.min(1, ((at + 0.875) * this.step()) / 100) : x;
    const scrubbing = this.scrubbing();
    const OUT = '-8px';
    return {
      x: along(x),
      y: along(y),
      drawn: `inset(${OUT} ${scrubbing ? `calc(100% - ${along(cut)})` : OUT} ${OUT} ${OUT})`,
      trail: `inset(${OUT} ${OUT} ${OUT} ${scrubbing ? along(cut) : `calc(100% + 8px)`})`,
    };
  });

  /** The point nearest to a place across the page, for the slider. */
  protected readonly pick = (clientX: number): number => {
    const box = this.host.getBoundingClientRect();
    const share = box.width > 0 ? clamp((clientX - box.left) / box.width, 0, 1) : 1;
    const count = this.data().length;
    if (this.variant() === 'bars') return clamp(Math.floor((share * 100) / this.step() + 0.125), 0, count - 1);
    return Math.round(share * (count - 1));
  };

  readonly handle = usePrimitive(scrubOf, () => ({
    interactive: this.interactive(),
    value: this.activeIndex(),
    stops: this.stops(),
    pick: this.pick,
    describe: this.describe,
    onValueChange: (value, details) => {
      if (!details.canceled) this.activeIndexChange.emit(value);
    },
  }));
  private readonly scrub = usePart(this.handle, 'root').state;

  /**
   * Where a value is between the top, 0, and the bottom, 100. A flat series is in the middle, unless it
   * is at or past the one bound that is set: then it is at the edge of that bound.
   */
  protected readonly scale = computed(() => {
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

  ngOnInit(): void {
    this.#given.set(true);
  }
}
