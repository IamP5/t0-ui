import { Component, LOCALE_ID, booleanAttribute, computed, inject, input, linkedSignal } from '@angular/core';
import type { ClassValue } from 'clsx';
import { Presence, presenceList } from '@/lib/presence';
import { override } from '@/lib/utils';

/** A letter or a mark that is written from right to left. */
const RTL = /[؜‏]|(?=\p{L})[֐-ࣿיִ-﷿ﹰ-ﻼ]/u;
/** A character that has a direction. A digit, a sign and a space have none of their own. */
const STRONG = /[\p{L}؜‎‏]/u;
const MARKS = /[؜‎‏]/g;

/** One piece of the formatted number: a digit, or a symbol such as a separator or a currency. */
interface Piece {
  /** A digit has its place in the number as its key, so the ones stay the ones from 999 to 1,000. */
  readonly key: string;
  /** The symbol, or the digit as it is written. */
  readonly text: string;
  readonly digit?: number;
  readonly dir: 'rtl' | null;
}

interface Split {
  readonly pieces: readonly Piece[];
  /** The digits 0 to 9 in the numbering system of the locale. */
  readonly digits: readonly string[];
}

/** The pieces of a number from left to right, as a reader sees them. */
function split(formatter: Intl.NumberFormat, value: number): Split {
  const { locale, numberingSystem } = formatter.resolvedOptions();
  const digits = [...new Intl.NumberFormat(locale, { numberingSystem, useGrouping: false }).format(9876543210)].reverse();
  const parts = formatter.formatToParts(value);
  const isNumber = ({ type }: Intl.NumberFormatPart) => type === 'integer' || type === 'fraction' || type === 'exponentInteger';

  let place = parts.reduce((sum, { type, value }) => sum + (type === 'integer' ? [...value].length : 0), 0);
  const seen = new Map<string, number>();
  const symbol = (type: string, text: string, dir: Piece['dir'] = null): Piece[] => {
    if (!text.replace(MARKS, '')) return [];
    // Another symbol is another piece, so the two cross-fade. A currency can be there twice.
    const name = type === 'group' ? `group ${place}` : `${type} ${text}`;
    const count = seen.get(name) ?? 0;
    seen.set(name, count + 1);
    return [{ key: `${name} ${count}`, text, dir }];
  };
  const draw = (list: readonly Intl.NumberFormatPart[]) =>
    list.flatMap((part) => {
      if (!isNumber(part)) return symbol(part.type, part.value);
      return [...part.value].map((text, index): Piece => ({
        key: `${part.type} ${part.type === 'integer' ? --place : index}`,
        text,
        digit: digits.indexOf(text),
        dir: null,
      }));
    });

  const text = parts.map((part) => part.value).join('');
  if (!RTL.test(text)) return { pieces: draw(parts), digits };

  // The browser orders text and not boxes, so a text with letters from right to left is ordered
  // here. The number itself runs from left to right. What is written before it stands at its right
  // and what is written after it at its left, unless a letter or a mark from left to right is next to
  // the number.
  const first = parts.findIndex(isNumber);
  if (first < 0) return { pieces: symbol('text', text, 'rtl'), digits };
  const last = parts.length - [...parts].reverse().findIndex(isNumber);
  const write = (list: readonly Intl.NumberFormatPart[]) => list.map((part) => part.value).join('');
  const before = write(parts.slice(0, first));
  const after = write(parts.slice(last));
  const isLtr = (char: string | undefined) => !!char && !RTL.test(char);
  const beforeAtLeft = isLtr([...before].reverse().find((char) => STRONG.test(char)));
  const afterAtRight = isLtr([...after].find((char) => STRONG.test(char)));
  const pieces = [
    ...(afterAtRight ? [] : symbol('after', after, 'rtl')),
    ...(beforeAtLeft ? symbol('before', before, 'rtl') : []),
    ...draw(parts.slice(first, last)),
    ...(afterAtRight ? symbol('after', after, 'rtl') : []),
    ...(beforeAtLeft ? [] : symbol('before', before, 'rtl')),
  ];
  return { pieces, digits };
}

/** A digit and the wheel that shows it. A wheel has one row per digit, 0 to 9 and over again, without end. */
interface Drawn extends Piece {
  /** The row on show. It grows past 9 and below 0, so 9 rolls on to 0 and not back through every digit. */
  readonly row: number;
  /** The first and the last row that are written. */
  readonly from: number;
  readonly to: number;
  readonly rows: string;
  /** Another number is another wheel, which is drawn anew. */
  readonly wheel: number;
  /** The place in the stagger of a wheel that rolls up from 0. Null from the next change on. */
  readonly order: number | null;
}

interface Source {
  readonly split: Split;
  readonly value: number;
  readonly start: boolean;
  readonly direction: 'auto' | 'up' | 'down';
}

interface State {
  /** How many changes came before. It names the wheels that the change made. */
  readonly change: number;
  readonly pieces: readonly Drawn[];
}

/** Rows kept above and below the way of a roll, for a change that comes while the last one still runs. */
const SPARE = 20;
/** After this many rows a wheel starts again near 0, where the browser still places it to the pixel. */
const LIMIT = 1000;

const turn = (row: number) => ((row % 10) + 10) % 10;

// A wheel is `motion-roll` with its ten rows of height. The written rows sit inside it, so only their
// place and their text change, and the wheel glides. A roll up from 0 is a new wheel that enters with
// `starting:`, so it needs no script, and a browser without `@starting-style` shows the final digit.
//
// The window of a wheel is a quarter of an em taller than the line on both sides, and fades there. The
// rows are as far apart as the window is high, so at rest it shows one digit and nothing of the next.
// That room and the line are whole pixels. Else the browser puts the digits of a small text a pixel
// apart, or a pixel away from the text beside them. The line is rounded down, so it never makes the
// line around it taller.
// A window, and the piece around it, is also wider than its text by a part of an em on both sides, which
// a negative margin takes back. An italic digit leans that far out of its own width.
@Component({
  selector: '[t0AnimatedCounter]',
  imports: [Presence],
  host: { 'data-slot': 'animated-counter', '[class]': 'classes()' },
  template: `
    <span class="sr-only">{{ text() }}</span>
    <span aria-hidden="true" dir="ltr" class="inline-flex items-baseline leading-[round(down,1lh,1px)] whitespace-pre select-none [--digit-room:0.25em] supports-[width:round(1em,1px)]:[--digit-room:round(0.25em,1px)]">
      @for (row of rows(); track row.item.key) {
        <span
          [t0Presence]="row.present"
          [presenceEnter]="row.added"
          (exited)="row.done()"
          class="motion-morph motion-fade -mx-[0.15em] grid shrink-0 grid-cols-[minmax(0,1fr)] overflow-x-clip px-[0.15em] data-ending-style:grid-cols-[minmax(0,0fr)] data-starting-style:grid-cols-[minmax(0,0fr)]"
        >
          @if (row.item.digit === undefined) {
            <span class="w-max" [attr.dir]="row.item.dir">{{ row.item.text }}</span>
          } @else {
            <span
              class="relative -mx-[0.15em] -my-(--digit-room) w-max overflow-clip px-[0.15em] py-(--digit-room) [mask-image:linear-gradient(transparent,#000_0.1em,#000_calc(100%-0.1em),transparent)]"
            >
              <span class="invisible">{{ zero() }}</span>
              @for (wheel of [row.item.wheel]; track wheel) {
                <span
                  [class]="wheelClasses(row.item.order !== null)"
                  [style.--motion-roll-index]="row.item.row"
                  [style.--motion-index]="row.item.order"
                >
                  <span class="absolute inset-x-0 text-center leading-[calc(1lh+2*var(--digit-room))]" [style.top.%]="row.item.from * 10">{{
                    row.item.rows
                  }}</span>
                </span>
              }
            </span>
          }
        </span>
      }
    </span>
  `,
})
export class AnimatedCounter {
  /**
   * The number to show. A change rolls the digits that differ: up when the number
   * without its sign grows, else down, as on an odometer.
   */
  readonly value = input.required<number>();
  /** The options of `Intl.NumberFormat`. */
  readonly format = input<Intl.NumberFormatOptions>({});
  /** The language of the format, such as `de-DE`. Unset, it is the `LOCALE_ID` of the app. */
  readonly locale = input<string>();
  /** Which way the digits roll. `auto` is up for a number that grows, without its sign, and down for another. */
  readonly direction = input<'auto' | 'up' | 'down'>('auto');
  /** Each time it turns from false to true, every digit rolls up from 0. While it is false the value is shown as it is. */
  readonly start = input(true, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly #locale = inject(LOCALE_ID);
  readonly #formatter = computed(() => new Intl.NumberFormat(this.locale() ?? this.#locale, this.format()));
  readonly #split = computed(() => split(this.#formatter(), this.value()));
  readonly #source = computed((): Source => ({ split: this.#split(), value: this.value(), start: this.start(), direction: this.direction() }));

  readonly #drawn = linkedSignal<Source, State>({
    source: this.#source,
    computation: ({ split: { pieces, digits }, value, start, direction }, previous) => {
      const change = (previous?.value.change ?? -1) + 1;
      const restart = !!previous && start && !previous.source.start;
      const down = direction === 'auto' ? !!previous && Math.abs(value) < Math.abs(previous.source.value) : direction === 'down';
      const before = new Map(previous?.value.pieces.map((piece) => [piece.key, piece]));
      let order = 0;

      const draw = (piece: Piece): Drawn => {
        const digit = piece.digit ?? 0;
        const roll = (row: number, from: number, to: number, wheel: number, order: number | null = null): Drawn => ({
          ...piece,
          row,
          from,
          to,
          rows: Array.from({ length: to - from + 1 }, (_, index) => digits[turn(from + index)]).join('\n'),
          wheel,
          order,
        });
        if (restart && piece.digit !== undefined) return roll(digit, 0, digit, change, order++);
        const old = before.get(piece.key);
        if (!old || Math.abs(old.row) > LIMIT) return roll(digit, digit, digit, change);
        if (turn(old.row) === digit) return roll(old.row, old.from, old.to, old.wheel);
        const row = old.row + (down ? -turn(old.row - digit) : turn(digit - old.row));
        return roll(row, Math.min(old.row, row) - SPARE, Math.max(old.row, row) + SPARE, old.wheel);
      };
      return { change, pieces: pieces.map(draw) };
    },
  });

  protected readonly text = computed(() => this.#formatter().format(this.value()));
  protected readonly zero = computed(() => this.#split().digits[0]);
  protected readonly rows = presenceList(
    computed(() => this.#drawn().pieces),
    (piece) => piece.key,
  );
  protected readonly classes = computed(() => override('relative inline-block tabular-nums', this.userClass()));

  protected wheelClasses(rolls: boolean): string {
    return `motion-roll absolute inset-x-0 top-0 h-[calc(10*(1lh+2*var(--digit-room)))] ${rolls ? 'starting:translate-y-0' : ''}`;
  }
}
