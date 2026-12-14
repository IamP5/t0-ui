import { NgTemplateOutlet, isPlatformServer } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  LOCALE_ID,
  NgZone,
  PLATFORM_ID,
  afterRenderEffect,
  booleanAttribute,
  computed,
  inject,
  input,
  viewChild,
} from '@angular/core';

import { motionOf } from '@/lib/motion-policy';
import { cn } from '@/lib/utils';

// Text that moves in parts. Both components draw the moving text for the eye alone and keep one
// plain copy of the whole text for a screen reader. A copy and not an `aria-label`, which a <p> or
// a <span> may not have.

/** The scripts written from right to left. */
const RTL =
  '[\\p{Script=Adlam}\\p{Script=Arabic}\\p{Script=Hanifi_Rohingya}\\p{Script=Hebrew}\\p{Script=Mandaic}\\p{Script=Nko}\\p{Script=Samaritan}\\p{Script=Syriac}\\p{Script=Thaana}]';
const HAS_RTL = new RegExp(RTL, 'u');
const HAS_LTR = new RegExp(`(?!${RTL})\\p{L}`, 'u');

/** The scripts whose letters join or change shape next to each other, so a word of them stays whole. */
const SHAPED =
  /[\p{Script=Adlam}\p{Script=Arabic}\p{Script=Hanifi_Rohingya}\p{Script=Mandaic}\p{Script=Mongolian}\p{Script=Nko}\p{Script=Syriac}\p{Script=Bengali}\p{Script=Devanagari}\p{Script=Gujarati}\p{Script=Gurmukhi}\p{Script=Kannada}\p{Script=Khmer}\p{Script=Malayalam}\p{Script=Myanmar}\p{Script=Oriya}\p{Script=Sinhala}\p{Script=Tamil}\p{Script=Telugu}\p{Script=Tibetan}]/u;

/** The scripts that put no space between words. */
const UNSPACED =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Khmer}\p{Script=Lao}\p{Script=Myanmar}\p{Script=Thai}]/u;

/** A quote or a bracket that opens, which belongs to the word after it. */
const OPENING = /^[\p{Ps}\p{Pi}]+$/u;

function segments(
  text: string,
  granularity: 'grapheme' | 'word',
  locale: string,
): Intl.SegmentData[] | undefined {
  if (typeof Intl.Segmenter !== 'function') return undefined;
  return [...new Intl.Segmenter(locale, { granularity }).segment(text)];
}

/** The words of a text that has no space in it. Punctuation stays with its word, so no line starts with a comma. */
function words(text: string, locale: string): string[] {
  const found = UNSPACED.test(text) && segments(text, 'word', locale);
  if (!found) return [text];
  const list: string[] = [];
  let open = false;
  for (const { segment, isWordLike } of found) {
    if (list.length && (open || (!isWordLike && !OPENING.test(segment))))
      list[list.length - 1] += segment;
    else list.push(segment);
    open = OPENING.test(segment);
  }
  return list;
}

interface Piece {
  readonly text: string;
  readonly index: number;
  /** Another text in the same place is another piece, so it enters. */
  readonly key: string;
}

interface Run {
  /** The white space between two words, as it was written. */
  readonly space?: string;
  readonly pieces: readonly Piece[];
  readonly key: string;
  readonly dir: 'ltr' | null;
}

interface Split {
  readonly runs: readonly Run[];
  readonly dir: 'ltr' | 'rtl' | null;
}

function split(text: string, by: 'char' | 'word' | 'line', locale: string): Split {
  const rtl = HAS_RTL.test(text);
  const ltr = HAS_LTR.test(text);
  // Each piece is a box, and the browser puts boxes in the order of the element and not of their
  // letters. So the text gets its own direction. One that mixes the two has no such order: it stays whole.
  const whole = by !== 'line' && rtl && ltr;
  const runs: Run[] = [];
  let index = 0;
  const add = (pieces: readonly string[], dir: Run['dir'] = null) => {
    const list = pieces.map((piece) => ({ text: piece, index, key: `${index++} ${piece}` }));
    // The box of a split word stays while its characters change.
    runs.push({ pieces: list, dir, key: by === 'char' ? `${runs.length}` : list[0]!.key });
  };

  if (whole) add([text]);
  else if (by === 'line') for (const line of text.split(/\r\n?|\n/)) add([line]);
  else {
    for (const part of text.split(/(\s+)/)) {
      if (!part) continue;
      if (/^\s/.test(part)) {
        runs.push({ space: part, pieces: [], dir: null, key: `${runs.length}` });
        continue;
      }
      for (const word of words(part, locale)) {
        if (by === 'word') {
          add([word]);
          continue;
        }
        // A number runs from left to right in every script, and so do the boxes of its digits.
        const reversed = HAS_RTL.test(word);
        const keep = SHAPED.test(word) || (reversed && /\p{Nd}/u.test(word));
        const chars = keep
          ? undefined
          : segments(word, 'grapheme', locale)?.map(({ segment }) => segment);
        add(chars ?? [word], reversed ? null : 'ltr');
      }
    }
  }
  return { runs, dir: whole || by === 'line' || rtl === ltr ? null : rtl ? 'rtl' : 'ltr' };
}

/**
 * Draws a text as pieces that enter one after another:
 *
 * ```html
 * <h1 t0TextSplit text="Built to move"></h1>
 * <p t0TextSplit by="char" [text]="status()" pieceClass="motion-enter motion-fade motion-blur"></p>
 * ```
 *
 * Each piece has its place as `--motion-index`, which the `motion-*` utilities with a delay read.
 * They cap the whole delay with `--motion-stagger-max`. A piece enters when it is created, so after
 * a change of the text only the pieces that differ enter.
 *
 * To hold the pieces until the text scrolls into view, pause them while `t0InView` says so:
 *
 * ```html
 * <h2 t0TextSplit t0InView [text]="title" pieceClass="motion-enter motion-fade motion-slide
 *   in-data-[reveal=pending]:[animation-play-state:paused] print:animate-none"></h2>
 * ```
 *
 * The component draws all of its host's content. A word never breaks inside, unless it is wider
 * than the line. The letters of a script that joins them, such as Arabic or Devanagari, stay
 * together in their word. A text that mixes left-to-right and right-to-left letters stays whole.
 */
@Component({
  selector: '[t0TextSplit]',
  imports: [NgTemplateOutlet],
  template: `
    <span class="sr-only select-none">{{ text() }}</span>
    <span aria-hidden="true" [attr.dir]="split().dir">
      @for (run of split().runs; track run.key) {
        @if (run.space) {
          <ng-container>{{ run.space }}</ng-container>
        } @else if (by() === 'char') {
          <span class="inline-block" [attr.dir]="run.dir">
            @for (piece of run.pieces; track piece.key) {
              <ng-container *ngTemplateOutlet="part; context: { $implicit: piece }" />
            }
          </span>
        } @else {
          <ng-container *ngTemplateOutlet="part; context: { $implicit: run.pieces[0] }" />
        }
      }
    </span>
    <ng-template #part let-piece>
      <span [class]="classes()" [style.--motion-index]="piece.index">{{ piece.text }}</span>
    </ng-template>
  `,
})
export class TextSplit {
  readonly text = input.required<string>();

  /**
   * What one piece is. `line` is a line you wrote, ended by a newline, and not a line the browser
   * wrapped. Where the browser has no `Intl.Segmenter`, `char` gives words, and a text with no
   * spaces stays whole.
   */
  readonly by = input<'char' | 'word' | 'line'>('word');

  /** The classes of each piece: an entrance that `--motion-index` can delay. Unset, a piece fades and slides in. */
  readonly pieceClass = input<string>();

  readonly #locale = inject(LOCALE_ID);
  protected readonly split = computed(() => split(this.text(), this.by(), this.#locale));
  protected readonly classes = computed(() =>
    // A line that is empty keeps its height.
    cn(
      this.by() === 'line' ? 'block min-h-lh' : 'inline-block',
      this.pieceClass() ?? 'motion-enter motion-fade motion-slide',
    ),
  );
}

// What motion.css writes, for a page that has no motion.css.
const DURATION = 450;
const DECELERATE: Bezier = [0.05, 0.7, 0.1, 1];

type Bezier = readonly [x1: number, y1: number, x2: number, y2: number];

/** The height of a `cubic-bezier()` at a fraction of its time. */
function ease([x1, y1, x2, y2]: Bezier, time: number): number {
  const at = (a: number, b: number, t: number) =>
    3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  let low = 0;
  let high = 1;
  for (let i = 0; i < 20; i++) {
    const middle = (low + high) / 2;
    if (at(x1, x2, middle) < time) low = middle;
    else high = middle;
  }
  return at(y1, y2, (low + high) / 2);
}

interface Count {
  readonly from: number;
  readonly to: number;
  /** In milliseconds. 0 shows the value at once. */
  readonly duration: number;
  readonly curve: Bezier;
}

/**
 * Draws a number, and counts from the old one to the new one when it changes. A screen reader always
 * reads the new one.
 *
 * ```html
 * <span t0CountUp [value]="revenue()" [format]="{ style: 'currency', currency: 'EUR' }"></span>
 * ```
 *
 * The first value is drawn as it is. To count to it from 0, turn `start` on later, as the first view
 * does here. A number that is on the screen at load keeps its value:
 *
 * ```html
 * <p t0InView margin="0px" #view="t0InView" t0CountUp [value]="1200" [start]="view.entered()"></p>
 * ```
 *
 * Keep the margin at `0px`, or hide the host with `motion-reveal`. Else the visitor sees the value
 * at the edge of the screen before the count starts at 0.
 *
 * It formats in the language of `LOCALE_ID`. Under reduced motion, at speed 0 and on the server it
 * draws the value at once.
 */
@Component({
  selector: '[t0CountUp]',
  template: `
    <span class="sr-only select-none">{{ final() }}</span>
    <span #drawn aria-hidden="true" class="tabular-nums">{{ final() }}</span>
  `,
})
export class CountUp {
  readonly value = input.required<number>();

  /** Counts while it is true, and shows the value as it is while it is false. Each time it turns true it counts from 0. */
  readonly start = input(true, { transform: booleanAttribute });

  /** The options of `Intl.NumberFormat`. The steps of a count show as many decimals as the value at its end. */
  readonly format = input<Intl.NumberFormatOptions>({});

  readonly #host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #locale = inject(LOCALE_ID);
  readonly #zone = inject(NgZone);
  private readonly drawn = viewChild.required<ElementRef<HTMLElement>>('drawn');

  readonly #formatter = computed(() => new Intl.NumberFormat(this.#locale, this.format()));
  protected readonly final = computed(() => this.#formatter().format(this.value()));

  readonly #step = computed(() => {
    const format = this.format();
    // Significant digits and the notations that shorten a number set the decimals themselves.
    if (
      format.maximumSignificantDigits ||
      format.minimumSignificantDigits ||
      (format.notation ?? 'standard') !== 'standard'
    ) {
      return this.#formatter();
    }
    const digits = this.#formatter()
      .formatToParts(this.value())
      .reduce((sum, part) => sum + (part.type === 'fraction' ? part.value.length : 0), 0);
    return new Intl.NumberFormat(this.#locale, {
      ...format,
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });
  });

  /** The number on the screen. */
  #shown = 0;
  /** `start` at the last render, undefined before the first. */
  #started: boolean | undefined;
  #running: Count | undefined;
  #frame = 0;

  constructor() {
    if (isPlatformServer(inject(PLATFORM_ID))) return;
    let last: Count | undefined;
    afterRenderEffect({
      earlyRead: () => this.#next(this.value(), this.start()),
      write: (next) => {
        const count = next();
        // The template has just written the final value, also when only the format changed.
        this.final();
        if (count !== last) this.#play((last = count));
        else if (this.#running) this.#draw(this.#shown);
      },
    });
    inject(DestroyRef).onDestroy(() => this.#stop());
  }

  #next(to: number, start: boolean): Count {
    const started = this.#started;
    this.#started = start;
    const from = !start || started === undefined ? to : started ? this.#shown : 0;
    const still: Count = { from, to, duration: 0, curve: DECELERATE };
    if (from === to || !Number.isFinite(to - from) || typeof requestAnimationFrame !== 'function')
      return still;
    const { mode, speed } = motionOf(this.#host);
    if (mode !== 'full') return still;

    const style = getComputedStyle(this.#host);
    const [, length, unit] =
      /^([\d.]+)(m?s)$/.exec(style.getPropertyValue('--motion-duration-slower').trim()) ?? [];
    const points = /^cubic-bezier\(([^)]+)\)$/
      .exec(style.getPropertyValue('--motion-ease-decelerate').trim())?.[1]!
      .split(',')
      .map(Number);
    return {
      from,
      to,
      duration: (length ? Number(length) * (unit === 's' ? 1000 : 1) : DURATION) * speed,
      curve:
        points?.length === 4 && points.every(Number.isFinite)
          ? (points as unknown as Bezier)
          : DECELERATE,
    };
  }

  #play(count: Count): void {
    this.#stop();
    if (!count.duration) return this.#rest(count);
    // The first frame and not now: on a busy page it comes late, and the count would start in its
    // middle, ahead of a line or a bar that a transition moves with it.
    let began: number | undefined;
    const tick = (now: number) => {
      const time = (now - (began ??= now)) / count.duration;
      if (time >= 1) return this.#rest(count);
      this.#frame = requestAnimationFrame(tick);
      this.#draw(count.from + (count.to - count.from) * ease(count.curve, time));
    };
    this.#running = count;
    this.#draw(count.from);
    // In an app with zone.js a frame inside the zone would check the whole app.
    this.#zone.runOutsideAngular(() => (this.#frame = requestAnimationFrame(tick)));
  }

  #stop(): void {
    if (this.#running) cancelAnimationFrame(this.#frame);
    this.#running = undefined;
  }

  #rest({ to }: Count): void {
    this.#running = undefined;
    this.#shown = to;
    this.#write(this.final());
  }

  #draw(value: number): void {
    this.#shown = value;
    const step = this.#step();
    const text = step.format(value);
    // A small negative number rounds to "-0".
    this.#write(value < 0 && text === step.format(-0) ? step.format(0) : text);
  }

  /** Writes into the text node of the template, so no frame needs a change detection. */
  #write(text: string): void {
    this.drawn().nativeElement.firstChild!.nodeValue = text;
  }
}
