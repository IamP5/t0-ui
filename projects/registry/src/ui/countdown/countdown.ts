import {
  Component,
  Directive,
  ElementRef,
  LOCALE_ID,
  NgZone,
  type OnDestroy,
  type OnInit,
  afterRenderEffect,
  booleanAttribute,
  computed,
  inject,
  input,
  numberAttribute,
  output,
  signal,
  untracked,
} from '@angular/core';
import { announce, prepareAnnouncements } from '@ui-sdk/core';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'clsx';
import { AnimatedCounter } from '@/components/ui/animated-counter/animated-counter';
import { override } from '@/lib/utils';

export type CountdownUnit = 'days' | 'hours' | 'minutes' | 'seconds';
/** A moment: a `Date`, milliseconds since 1970, or a string such as `2027-01-01T00:00:00Z`. */
export type CountdownMoment = Date | number | string;

/** The seconds in each unit, from the largest to the smallest. */
const SECONDS: Readonly<Record<CountdownUnit, number>> = { days: 86_400, hours: 3_600, minutes: 60, seconds: 1 };
const UNITS = Object.keys(SECONDS) as CountdownUnit[];

const toTime = (moment: CountdownMoment): number => new Date(moment).getTime();
const optionalNumber = (value: unknown) => (value == null ? undefined : numberAttribute(value));

const unitFormat = (locale: string, unit: CountdownUnit, unitDisplay: 'long' | 'narrow') =>
  new Intl.NumberFormat(locale, { style: 'unit', unit: unit.slice(0, -1), unitDisplay });

/** "2 hours, 5 minutes" in the language of the page. */
function spoken(locale: string, seconds: number): string {
  const parts = UNITS.slice(0, 3)
    .map((unit, index) => ({ unit, value: Math.floor((index ? seconds % SECONDS[UNITS[index - 1]!] : seconds) / SECONDS[unit]) }))
    .filter(({ unit, value }) => value || (unit === 'minutes' && seconds < 60))
    .map(({ unit, value }) => unitFormat(locale, unit, 'long').format(value));
  return new Intl.ListFormat(locale, { type: 'unit' }).format(parts);
}

export const countdownVariants = cva('group/countdown', {
  variants: {
    variant: {
      default: 'flex items-start gap-4 text-3xl leading-none',
      inline: 'inline-flex items-baseline gap-1.5',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

export type CountdownVariants = VariantProps<typeof countdownVariants>;
export type CountdownVariant = NonNullable<CountdownVariants['variant']>;

@Directive({
  selector: '[t0Countdown]',
  exportAs: 't0Countdown',
  host: {
    'data-slot': 'countdown',
    role: 'timer',
    '[attr.data-variant]': 'variant()',
    '[attr.data-complete]': "remaining() === 0 ? '' : null",
    '[class]': 'classes()',
  },
})
export class Countdown {
  /** The moment it counts down to. Give a string its time zone, or the visitor's own is taken. */
  readonly to = input.required<number, CountdownMoment>({ transform: toTime });
  /**
   * The time it is now, for the render before the clock of the browser starts. Set it on a server, so
   * its page holds numbers. Without it the segments show dashes until then.
   */
  readonly now = input(undefined, { transform: (now: CountdownMoment | undefined) => (now === undefined ? undefined : toTime(now)) });
  /** Segments under each other's labels, or one line of text such as `2d 04h`. */
  readonly variant = input<CountdownVariant>('default');
  /** Says the time that is left to a screen reader each time a minute ends. */
  readonly announce = input(false, { transform: booleanAttribute });
  /** The language of the numbers and the units, such as `de-DE`. Unset, it is the `LOCALE_ID` of the app. */
  readonly locale = input<string>();
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  /** The moment has come. Not emitted for a moment that had passed when the countdown started. */
  readonly complete = output<void>();

  readonly #clock = signal<number | undefined>(undefined);
  /** The milliseconds left, never below 0. Undefined while the time is not known. */
  readonly remaining = computed(() => {
    const left = this.to() - (this.#clock() ?? this.now() ?? NaN);
    return Number.isNaN(left) ? undefined : Math.max(0, left);
  });
  /** A second counts until it is over, so the last one turns to 0 at the moment itself. */
  readonly #seconds = computed(() => {
    const left = this.remaining();
    return left === undefined ? undefined : Math.ceil(left / 1000);
  });

  readonly #segments = signal<readonly CountdownSegment[]>([]);
  readonly #locale = inject(LOCALE_ID);
  readonly #zone = inject(NgZone);
  readonly #host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** @internal */
  readonly language = computed(() => this.locale() ?? this.#locale);
  protected readonly classes = computed(() => override(countdownVariants({ variant: this.variant() }), this.userClass()));

  constructor() {
    afterRenderEffect({
      read: (onCleanup) => {
        const to = this.to();
        if (Number.isNaN(to)) return;
        let timer: ReturnType<typeof setTimeout> | undefined;
        let minutes: number | undefined;
        const tick = () => {
          // The clock is read again each time, so a tab that slept is right at once when it wakes.
          this.#clock.set(Date.now());
          const left = this.remaining()!;
          const before = minutes;
          minutes = Math.ceil(this.#seconds()! / 60);
          if (before !== undefined && minutes < before) this.#say(minutes);
          if (left > 0) timer = setTimeout(tick, left % 1000 || 1000);
          else if (before !== undefined) this.#zone.run(() => this.complete.emit());
        };
        untracked(() => this.#zone.runOutsideAngular(tick));
        onCleanup(() => clearTimeout(timer));
      },
    });
    // A live region has to be in the page before its text changes.
    afterRenderEffect({ write: () => this.announce() && prepareAnnouncements(this.#host.ownerDocument) });
  }

  #say(minutes: number): void {
    if (!this.announce()) return;
    const text = spoken(this.language(), minutes * 60);
    const label = this.#host.getAttribute('aria-label');
    announce(label ? `${label}: ${text}` : text, { doc: this.#host.ownerDocument });
  }

  /** @internal A segment joins once it knows its unit, which one inside an `@for` does after the others. */
  join(segment: CountdownSegment): void {
    this.#segments.update((segments) => [...segments, segment]);
  }

  /** @internal */
  leave(segment: CountdownSegment): void {
    this.#segments.update((segments) => segments.filter((other) => other !== segment));
  }

  /** @internal The larger unit next to this one that has a segment. This one starts over where that one takes one more. */
  above(unit: CountdownUnit): CountdownUnit | undefined {
    const shown = new Set(this.#segments().map((segment) => segment.unit()));
    return UNITS.slice(0, UNITS.indexOf(unit)).reverse().find((other) => shown.has(other));
  }

  /** @internal What a segment shows. Undefined while the time is not known. */
  amount(unit: CountdownUnit): number | undefined {
    const seconds = this.#seconds();
    if (seconds === undefined) return undefined;
    const above = this.above(unit);
    return Math.floor((above ? seconds % SECONDS[above] : seconds) / SECONDS[unit]);
  }
}

@Component({
  selector: '[t0CountdownSegment]',
  imports: [AnimatedCounter],
  host: {
    'data-slot': 'countdown-segment',
    '[attr.data-unit]': 'unit()',
    '[class]': 'classes()',
  },
  template: `
    <span data-slot="countdown-value" [class]="valueClasses">
      @if (amount(); as at) {
        <span t0AnimatedCounter [value]="at.value" [format]="format()" direction="down" [locale]="countdown.language()"></span>
      } @else {
        <span aria-hidden="true" class="relative tabular-nums">
          <span class="invisible">00</span>
          <span class="absolute inset-0 text-center">--</span>
        </span>
      }
    </span>
    <span data-slot="countdown-label" [class]="labelClasses()">
      <ng-content>
        @if (inline()) {
          <span aria-hidden="true">{{ narrow() }}</span>
          <span class="sr-only">{{ long() }}</span>
        } @else {
          <span class="inline-grid justify-items-center *:[grid-area:1/1]">
            <span>{{ long() }}</span>
            @for (name of names(); track name) {
              <span aria-hidden="true" class="invisible before:content-[attr(data-name)]" [attr.data-name]="name"></span>
            }
          </span>
        }
      </ng-content>
    </span>
  `,
})
export class CountdownSegment implements OnInit, OnDestroy {
  readonly unit = input.required<CountdownUnit>();
  /** The fewest digits. Unset, it is 1 for the largest unit of the countdown and 2 for the others. */
  readonly digits = input(undefined, { transform: optionalNumber });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly countdown = inject(Countdown);
  protected readonly inline = computed(() => this.countdown.variant() === 'inline');

  /** In an object, because 0 is a value that `@if` would hide. */
  protected readonly amount = computed(() => {
    const value = this.countdown.amount(this.unit());
    return value === undefined ? undefined : { value };
  });
  protected readonly format = computed(
    (): Intl.NumberFormatOptions => ({
      minimumIntegerDigits: this.digits() ?? (this.countdown.above(this.unit()) ? 2 : 1),
      useGrouping: false,
    }),
  );
  protected readonly long = computed(() => this.#name('long', this.#value()));
  protected readonly narrow = computed(() => this.#name('narrow', this.#value()));
  /**
   * Every name of the unit. Each takes its room under the one on show, so the numbers stay where they
   * are when "seconds" turns into "second". These amounts have all plural forms of every language.
   */
  protected readonly names = computed(() => [...new Set([0, 1, 2, 3, 5, 11, 20, 100].map((amount) => this.#name('long', amount)))]);

  protected readonly valueClasses = 'font-heading font-semibold';
  // A digit rolls a quarter of an em past its line, and the name stays clear of it.
  protected readonly classes = computed(() =>
    override(this.inline() ? 'inline-flex items-baseline' : 'flex flex-col items-center gap-[0.3em]', this.userClass()),
  );
  protected readonly labelClasses = computed(() =>
    this.inline() ? 'font-normal text-muted-foreground' : 'cn-countdown-label font-normal text-muted-foreground',
  );

  ngOnInit(): void {
    this.countdown.join(this);
  }

  ngOnDestroy(): void {
    this.countdown.leave(this);
  }

  #value(): number {
    return this.amount()?.value ?? 0;
  }

  /** The name of the unit for an amount, as the language writes it: "1 day" and "2 days". */
  #name(display: 'long' | 'narrow', amount: number): string {
    const parts = unitFormat(this.countdown.language(), this.unit(), display).formatToParts(amount);
    return parts.find((part) => part.type === 'unit')?.value.trim() ?? this.unit();
  }
}
