import { isPlatformServer } from '@angular/common';
import { Component, ElementRef, LOCALE_ID, PLATFORM_ID, afterRenderEffect, computed, inject, input, viewChild } from '@angular/core';
import type { ClassValue } from 'clsx';
import { AutoSize } from '@/lib/auto-size';
import { motionOf } from '@/lib/motion-policy';
import { override } from '@/lib/utils';

/**
 * The scripts whose letters look the same next to any other letter. A word of another script, such as
 * Arabic or Devanagari, is one glyph, because its letters join.
 */
const SEPARATE =
  /^[\p{Script=Common}\p{Script=Inherited}\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{Script=Armenian}\p{Script=Georgian}\p{Script=Hebrew}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Bopomofo}\p{Script=Thai}\p{Script=Lao}]+$/u;

/**
 * A space at the start of a line has no width. Without it `text-transform: capitalize` takes a word of
 * the layer for the end of the text before it, and gives it no capital.
 */
const WORD_START = ' ';

/** In how many steps the way of the width is read. */
const STEPS = 60;

/** A glyph of a text, and how far it is from the start edge of the text, in pixels. */
interface Place {
  readonly text: string;
  readonly at: number;
  /** How far its other edge is. */
  readonly end: number;
}

/** A number on its way. */
interface Tween {
  readonly from: number;
  readonly to: number;
  readonly animation?: Animation;
}

/** One letter that is drawn while the text changes. */
interface Glyph {
  readonly element: HTMLElement;
  readonly text: string;
  at: number;
  /** How far it is from `at`. */
  offset: Tween;
  opacity: Tween;
  leaving: boolean;
}

interface Timing {
  readonly duration: number;
  readonly easing: string;
  readonly delay?: number;
}

// The progress has the easing in it. It is null once the animation is over.
const now = ({ from, to, animation }: Tween) => from + (to - from) * (animation?.effect?.getComputedTiming().progress ?? 1);

/**
 * Pairs the letters of two texts that stay: the longest list that both have in the same order. So two
 * letters that stay never cross, and the "c" of Connect is not the first one of Disconnect.
 */
function pair<A extends { readonly text: string }, B extends { readonly text: string }>(before: readonly A[], after: readonly B[]): Map<B, A> {
  const longest = Array.from({ length: before.length + 1 }, () => new Array<number>(after.length + 1).fill(0));
  for (let a = before.length - 1; a >= 0; a--) {
    for (let b = after.length - 1; b >= 0; b--) {
      longest[a]![b] = before[a]!.text === after[b]!.text ? longest[a + 1]![b + 1]! + 1 : Math.max(longest[a + 1]![b]!, longest[a]![b + 1]!);
    }
  }
  const pairs = new Map<B, A>();
  for (let a = 0, b = 0; a < before.length && b < after.length; ) {
    if (before[a]!.text === after[b]!.text) pairs.set(after[b++]!, before[a++]!);
    else if (longest[a + 1]![b]! >= longest[a]![b + 1]!) a++;
    else b++;
  }
  return pairs;
}

// At rest the text is one plain text node, so it has its kerning and its ligatures, and a screen
// reader, a selection and the server have nothing else. While it changes, that text is transparent and
// a layer over it draws the letters one by one, each at the place the browser gives it in the text.
//
// The letters that stay take the timing of the width, so one at the end of the text stays at the end
// of the room. The new ones come one after another, each once the room for it is open, so none is drawn
// over what stands beside the text.

/**
 * Draws a short text. When it changes, the letters that both texts have move to their new places, the
 * new ones fade in and the old ones fade out:
 *
 * ```html
 * <span t0TextMorph [text]="published() ? 'Published' : 'Publish'"></span>
 * ```
 *
 * It stays on one line.
 */
@Component({
  selector: '[t0TextMorph]',
  imports: [AutoSize],
  host: { 'data-slot': 'text-morph', '[class]': 'classes()' },
  template: `
    <span #room t0AutoSize axis="inline" class="motion-morph relative inline-grid w-max whitespace-nowrap [text-decoration-line:inherit]">
      <!-- With no text, the box before it keeps the line, and the letters that leave stay on it. -->
      <span #plain class="w-max empty:before:inline-block data-morphing:opacity-0">{{ text() }}</span>
      <span #layer aria-hidden="true" class="pointer-events-none absolute inset-0 select-none [text-decoration-line:inherit]"></span>
    </span>
  `,
})
export class TextMorph {
  /** The text to show. Keep it to a few words that share most of their letters. */
  readonly text = input.required<string>();
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('inline-block [text-decoration-line:inherit]', this.userClass()));

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #locale = inject(LOCALE_ID);
  private readonly room = viewChild.required('room', { read: ElementRef<HTMLElement> });
  private readonly plain = viewChild.required<ElementRef<HTMLElement>>('plain');
  private readonly layer = viewChild.required<ElementRef<HTMLElement>>('layer');

  /** What the layer draws. Empty at rest. */
  #glyphs: Glyph[] = [];
  readonly #running = new Set<Animation>();

  constructor() {
    if (isPlatformServer(inject(PLATFORM_ID))) return;
    let shown: string | undefined;
    afterRenderEffect({
      mixedReadWrite: () => {
        const text = this.text();
        if (shown !== undefined && shown !== text) this.#morph(shown, text);
        shown = text;
      },
    });
  }

  #morph(from: string, to: string): void {
    const { mode, speed, intensity } = motionOf(this.#host);
    if (mode === 'instant' || typeof this.#host.animate !== 'function') return this.#rest();

    const style = getComputedStyle(this.#host);
    const read = (name: string) => style.getPropertyValue(name).trim();
    const ms = (name: string) => parseFloat(read(name)) * (read(name).endsWith('ms') ? 1 : 1000) * speed || 0;
    const timing = (role: string): Timing => ({ duration: ms(`--motion-duration-${role}`), easing: read(`--motion-ease-${role}`) || 'ease' });
    const [morph, effects, exit] = [timing('morph'), timing('effects'), timing('exit')];
    const [stagger, longest] = mode === 'full' ? [ms('--motion-stagger'), ms('--motion-stagger-max')] : [0, 0];
    const blur = mode === 'full' ? (parseFloat(read('--motion-blur-sm')) || 0) * intensity : 0;
    const side = style.direction === 'rtl' ? -1 : 1;

    const start = this.#measure(from);
    if (!this.#glyphs.length) this.#glyphs = start.places.map((place) => this.#draw(place, 1));
    this.#glyphs = this.#glyphs.filter((glyph) => {
      const gone = glyph.leaving && now(glyph.opacity) === 0;
      if (gone) glyph.element.remove();
      return !gone;
    });
    const before = this.#glyphs.filter(({ leaving }) => !leaving);
    const { places, width } = this.#measure(to);
    const opens = mode === 'full' ? this.#opens(start.width, width, morph) : () => 0;
    const pairs = pair(before, places);
    const stay = new Set(pairs.values());

    for (const glyph of before) {
      if (stay.has(glyph)) continue;
      glyph.leaving = true;
      this.#fade(glyph, 0, blur, exit);
    }
    // The old letters clear a little before the first new one is there.
    let turn = stay.size < before.length ? 2 : 0;
    for (const place of places) {
      const kept = pairs.get(place);
      if (kept) {
        this.#move(kept, place.at, mode === 'full' ? morph : undefined, side);
        continue;
      }
      // A letter that still leaves turns back, so a quick press on Follow and Following draws it once.
      const back = this.#glyphs.find(({ leaving, text, at }) => leaving && text === place.text && Math.abs(at - place.at) < 1);
      const glyph = back ?? this.#draw(place, 0);
      if (!back) this.#glyphs.push(glyph);
      glyph.leaving = false;
      this.#fade(glyph, 1, blur, { ...effects, delay: Math.max(opens(place.end), back ? 0 : Math.min(turn++ * stagger, longest)) });
    }

    if (this.#running.size) this.plain().nativeElement.setAttribute('data-morphing', '');
    else this.#rest();
  }

  /** When the room is wide enough for a letter that ends at `end`, in milliseconds from now. */
  #opens(width: number, to: number, { duration, easing }: Timing): (end: number) => number {
    const room = this.room().nativeElement;
    // A room on its way goes on from the width it has.
    const from = room.getAnimations().length ? parseFloat(getComputedStyle(room).width) : width;
    if (to <= from) return () => 0;
    const clock = new Animation(new KeyframeEffect(null, null, { duration, easing, fill: 'both' }));
    const widths = Array.from({ length: STEPS }, (_, step) => {
      clock.currentTime = (duration * step) / STEPS;
      return from + (to - from) * (clock.effect!.getComputedTiming().progress ?? 1);
    });
    return (end) => {
      const step = widths.findIndex((width) => width >= end - 1);
      return (duration * (step < 0 ? STEPS : step)) / STEPS;
    };
  }

  /** The glyphs of a text at their places, and how wide it is. Spaces draw nothing, so they have none. */
  #measure(text: string): { places: Place[]; width: number } {
    const probe = document.createElement('span');
    probe.style.cssText = 'position: absolute; inset-inline-start: 0; width: max-content';
    const line = WORD_START + text;
    const node = probe.appendChild(document.createTextNode(line));
    this.layer().nativeElement.append(probe);

    const style = getComputedStyle(probe);
    const box = probe.getBoundingClientRect();
    // A button is a little smaller while it is pressed, and the boxes are too.
    const scale = box.width / parseFloat(style.width) || 1;
    const range = document.createRange();
    const places: Place[] = [];
    for (const { 0: word, index } of line.matchAll(/\S+/g)) {
      const whole = !SEPARATE.test(word) || style.textTransform === 'capitalize' || typeof Intl.Segmenter !== 'function';
      const glyphs = whole ? [word] : Array.from(new Intl.Segmenter(this.#locale).segment(word), ({ segment }) => segment);
      let start = index;
      for (const glyph of glyphs) {
        range.setStart(node, start);
        range.setEnd(node, (start += glyph.length));
        const { left, right } = range.getBoundingClientRect();
        const at = (style.direction === 'rtl' ? box.right - right : left - box.left) / scale;
        places.push({ text: glyph, at, end: at + (right - left) / scale });
      }
    }
    const width = parseFloat(style.width) || 0;
    probe.remove();
    return { places, width };
  }

  #draw({ text, at }: Place, opacity: number): Glyph {
    const element = document.createElement('span');
    element.textContent = WORD_START + text;
    element.style.cssText = `position: absolute; top: 0; inset-inline-start: ${at}px; text-decoration-line: inherit`;
    this.layer().nativeElement.append(element);
    return { element, text, at, offset: { from: 0, to: 0 }, opacity: { from: opacity, to: opacity }, leaving: false };
  }

  #move(glyph: Glyph, at: number, timing: Timing | undefined, side: number): void {
    const from = glyph.at + now(glyph.offset) - at;
    const old = glyph.offset.animation;
    // It is on its way there already.
    if (timing && old?.playState === 'running' && Math.abs(glyph.at - at) < 0.01) return;
    glyph.at = at;
    glyph.element.style.insetInlineStart = `${at}px`;
    if (!timing || Math.abs(from) < 0.01) {
      this.#stop(old);
      glyph.offset = { from: 0, to: 0 };
      return;
    }
    const animation = this.#play(glyph.element, { translate: [`${from * side}px`, '0px'] }, timing, old);
    glyph.offset = { from, to: 0, animation };
  }

  #fade(glyph: Glyph, to: number, blur: number, timing: Timing): void {
    const from = now(glyph.opacity);
    const filter = [from, to].map((opacity) => `blur(${(1 - opacity) * blur}px)`);
    const animation = this.#play(glyph.element, { opacity: [from, to], ...(blur && { filter }) }, timing, glyph.opacity.animation);
    glyph.opacity = { from, to, animation };
  }

  #play(element: HTMLElement, frames: PropertyIndexedKeyframes, timing: Timing, old: Animation | undefined): Animation {
    const animation = element.animate(frames, { ...timing, fill: 'both' });
    // The width does the same: one that takes over goes on now, and not with the next frame.
    if (old && this.#running.has(old)) animation.startTime = document.timeline.currentTime;
    this.#stop(old);
    this.#running.add(animation);
    animation.onfinish = () => {
      this.#running.delete(animation);
      if (!this.#running.size) this.#rest();
    };
    return animation;
  }

  #stop(animation: Animation | undefined): void {
    if (!animation) return;
    this.#running.delete(animation);
    animation.cancel();
  }

  /** Shows the plain text again. */
  #rest(): void {
    for (const { offset, opacity } of this.#glyphs) [offset, opacity].forEach(({ animation }) => this.#stop(animation));
    this.#glyphs = [];
    this.layer().nativeElement.replaceChildren();
    this.plain().nativeElement.removeAttribute('data-morphing');
  }
}
