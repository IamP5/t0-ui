import { isPlatformServer } from '@angular/common';
import { DestroyRef, Directive, ElementRef, PLATFORM_ID, afterEveryRender, inject, input } from '@angular/core';

import { motionOf, supports } from '@/lib/motion-policy';

type Side = 'blockSize' | 'inlineSize';
type Size = Record<Side, number>;

const SIDES: Readonly<Record<'block' | 'inline' | 'both', readonly Side[]>> = {
  block: ['blockSize'],
  inline: ['inlineSize'],
  both: ['blockSize', 'inlineSize'],
};
/** The properties whose transition changes a side, in a horizontal writing mode. */
const PROPERTIES: Readonly<Record<Side, readonly string[]>> = {
  blockSize: ['height', 'block-size', 'grid-template-rows'],
  inlineSize: ['width', 'inline-size', 'grid-template-columns'],
};
const ANIMATION_ID = 't0-auto-size';

/** The effect of an animation whose keyframes can be taken away and put back, or undefined. */
function emptiable(animation: Animation | undefined): KeyframeEffect | undefined {
  const effect = animation?.effect as Partial<KeyframeEffect> | null | undefined;
  return typeof effect?.setKeyframes === 'function' ? (effect as KeyframeEffect) : undefined;
}

/**
 * Chromium lays out in units of 1/64px and gives a used size to three places: 116.40625px reads
 * 116.406, and written back it is one unit less. This gives the size that was laid out.
 */
function laidOut(size: number): number {
  const unit = Math.round(size * 64) / 64;
  return Math.abs(unit - size) < 0.0006 ? unit : size;
}

/**
 * Animates its element to the size of its content when the content changes. Put it on a wrapper with
 * one element in it, whose size it watches. That element may be replaced by another:
 *
 * ```html
 * <div t0AutoSize class="motion-morph flow-root overflow-clip">
 *   <div>content that grows and shrinks</div>
 * </div>
 * ```
 *
 * - The duration and the easing are those the wrapper's class gives `height` or `width`, so the knobs
 *   of `motion-morph` work here. Without such a class the size changes at once, as it does under
 *   reduced motion and at speed 0.
 * - `flow-root` keeps the margins of the content inside the wrapper, where they are measured.
 * - To animate the width, let the content set it: `w-fit` on the wrapper and `w-max` on its child.
 * - A part inside that animates its own size, such as an open accordion, is followed as it moves.
 *
 * The size never stays on the element, so it has no inline size at rest and none on the server.
 * While it moves, the wrapper is narrower or lower than its content. A part that has to know what fits
 * in it at the end asks with `atRest(read)`.
 *
 * Where the browser has `interpolate-size` it is switched on, so a class that changes the wrapper, or
 * an element in it, between a length and `auto` animates in CSS. It does nothing for content that
 * changes while the size stays `auto`, which is why the content is measured in every browser.
 */
@Directive({
  selector: '[t0AutoSize]',
  host: { '[style.interpolate-size]': 'keywords' },
})
export class AutoSize {
  /** The side that follows the content: `block` is the height, `inline` the width. */
  readonly axis = input<'block' | 'inline' | 'both'>('block');

  readonly #host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #server = isPlatformServer(inject(PLATFORM_ID));
  protected readonly keywords = !this.#server && supports('interpolate-size') ? 'allow-keywords' : null;

  #observer: ResizeObserver | undefined;
  #child: Element | null = null;
  /** The size last drawn or, while an animation runs, the size it ends at. */
  #size: Size | undefined;
  #running: Animation | undefined;
  /** The keyframes of `#running`. */
  #frames: Keyframe[] = [];
  /** The content, while it is not watched: see `#resize`. */
  #unwatched: Element | undefined;

  constructor() {
    if (this.#server || typeof ResizeObserver === 'undefined') return;
    // The wrapper is watched too, but not while it animates: a size written in the callback that the
    // callback cannot report any more is a "ResizeObserver loop" error.
    const observer = (this.#observer = new ResizeObserver((entries) => {
      if (entries.some((entry) => entry.target === this.#child)) this.#resize();
      else if (!this.#running) this.#size = this.#measure();
    }));
    observer.observe(this.#host, { box: 'border-box' });

    afterEveryRender({
      read: () => {
        const child = this.#host.firstElementChild;
        if (child === this.#child) return;
        if (this.#child) observer.unobserve(this.#child);
        if (child) observer.observe(child, { box: 'border-box' });
        this.#child = child;
      },
    });

    inject(DestroyRef).onDestroy(() => {
      observer.disconnect();
      this.#observer = undefined;
      if (this.#running) this.#running.onfinish = this.#running.oncancel = null;
    });
  }

  /**
   * Gives what `read` returns while the wrapper has the size of its content, which it does not have
   * on the way there. Nothing of that layout is drawn.
   */
  atRest<T>(read: () => T): T {
    const effect = emptiable(this.#running);
    if (!effect) return read();
    effect.setKeyframes([]);
    try {
      return read();
    } finally {
      effect.setKeyframes(this.#frames);
    }
  }

  /** The used size, or undefined where there is none, as in `display: none`. */
  #measure(): Size | undefined {
    const style = getComputedStyle(this.#host);
    const size = { blockSize: laidOut(parseFloat(style.blockSize)), inlineSize: laidOut(parseFloat(style.inlineSize)) };
    return Number.isNaN(size.blockSize + size.inlineSize) ? undefined : size;
  }

  /** Runs between the layout of the new content and its first paint. */
  #resize(): void {
    const running = this.#running;
    const end = this.#size;
    const from = running ? this.#measure() : end;
    const start = running?.startTime ?? null;
    // An animation that is cancelled here ends inside the callback of the observer, and what waits for
    // it goes on right after the callback. ui-sdk waits for the animations that start in the frame in
    // which a layer closes, and then hides the layer: the content has no size any more after its size
    // was reported, which is a "ResizeObserver loop" error. So the animation only loses its keyframes
    // here, which gives the wrapper its own size too, and is cancelled with the next frame.
    const effect = typeof requestAnimationFrame === 'function' ? emptiable(running) : undefined;
    if (effect) effect.setKeyframes([]);
    else running?.cancel();
    this.#running = undefined;

    const to = (this.#size = this.#measure());
    const sides = SIDES[this.axis()];
    const same = (a: Size, b: Size) => sides.every((side) => Math.abs(a[side] - b[side]) < 0.5);

    if (running && start !== null && to && end && same(end, to)) {
      // The other side changed, or the content wraps to the width as it moves: go on, not over again.
      if (effect) effect.setKeyframes(this.#frames);
      else running.startTime = start;
      this.#running = running;
      return;
    }
    if (running && effect) this.#retire(running);
    if (!from || !to || !end) return;
    const timing = !same(from, to) && typeof this.#host.animate === 'function' && motionOf(this.#host).mode === 'full' && !this.#moves(sides) && this.#timing(sides);
    if (!timing || !timing.duration) {
      // The animation that was given up held the wrapper at another size than it has now, if only by a
      // part of a pixel. Content that is as wide or as high as the wrapper changed with it, after its
      // size was reported, and that too would be a "ResizeObserver loop" error. So the content is not
      // watched until the next frame.
      if (running && this.#child) this.#observer?.unobserve((this.#unwatched = this.#child));
      return;
    }

    const frame = (size: Size): Keyframe => Object.fromEntries(sides.map((side) => [side, `${size[side]}px`]));
    const animation = this.#host.animate((this.#frames = [frame(from), frame(to)]), { ...timing, id: ANIMATION_ID });
    // It starts with the frame that first shows it, as a CSS transition and `t0Flip` do: in a late
    // frame a wrapper that went ahead would cut off the rows that still glide. One that takes over
    // from another goes on now, because a change on each frame would hold it at its start.
    if (running) animation.startTime = document.timeline.currentTime;
    animation.onfinish = () => {
      this.#running = undefined;
      this.#observer?.observe(this.#host, { box: 'border-box' });
    };
    animation.oncancel = () => this.#watch();
    this.#observer?.unobserve(this.#host);
    this.#running = animation;
  }

  /** Ends an animation that lost its keyframes, with the next frame: see `#resize`. It is none of this wrapper's any more. */
  #retire(animation: Animation): void {
    animation.id = '';
    animation.onfinish = animation.oncancel = null;
    requestAnimationFrame(() => {
      animation.cancel();
      this.#watch();
    });
  }

  /** Runs with the frame after an animation was given up, when another animation may have taken over. */
  #watch(): void {
    if (!this.#running) this.#observer?.observe(this.#host, { box: 'border-box' });
    // Other content may have taken its place, and that is watched already.
    if (this.#unwatched && this.#unwatched === this.#child) this.#observer?.observe(this.#unwatched, { box: 'border-box' });
    this.#unwatched = undefined;
  }

  /** Whether the wrapper or a part inside it is already animating one of the sides. */
  #moves(sides: readonly Side[]): boolean {
    return this.#host.getAnimations({ subtree: true }).some((animation) => {
      const property = (animation as Partial<CSSTransition>).transitionProperty;
      return animation.id === ANIMATION_ID || (!!property && sides.some((side) => PROPERTIES[side].includes(property)));
    });
  }

  /** What the class of the wrapper gives a change of its size. */
  #timing(sides: readonly Side[]): { duration: number; easing: string } {
    const style = getComputedStyle(this.#host);
    // A comma inside `linear()` or `cubic-bezier()` does not end an entry.
    const list = (value: string) => value.split(/,\s*(?![^(]*\))/);
    const index = list(style.transitionProperty)
      .map((name) => name === 'all' || sides.some((side) => PROPERTIES[side].includes(name)))
      .lastIndexOf(true);
    const durations = list(style.transitionDuration);
    const easings = list(style.transitionTimingFunction);
    return {
      duration: index < 0 ? 0 : parseFloat(durations[index % durations.length]!) * 1000 || 0,
      easing: easings[index % easings.length] || 'ease',
    };
  }
}
