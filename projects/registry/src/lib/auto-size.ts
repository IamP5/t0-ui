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

  /** The used size, or undefined where there is none, as in `display: none`. */
  #measure(): Size | undefined {
    const style = getComputedStyle(this.#host);
    const size = { blockSize: parseFloat(style.blockSize), inlineSize: parseFloat(style.inlineSize) };
    return Number.isNaN(size.blockSize + size.inlineSize) ? undefined : size;
  }

  /** Runs between the layout of the new content and its first paint. */
  #resize(): void {
    const running = this.#running;
    const end = this.#size;
    const from = running ? this.#measure() : end;
    const start = running?.startTime ?? null;
    running?.cancel();
    this.#running = undefined;

    const to = (this.#size = this.#measure());
    if (!from || !to || !end) return;
    const sides = SIDES[this.axis()];
    const same = (a: Size, b: Size) => sides.every((side) => Math.abs(a[side] - b[side]) < 0.5);

    if (running && start !== null && same(end, to)) {
      // The other side changed, or the content wraps to the width as it moves: go on, not over again.
      running.startTime = start;
      this.#running = running;
      return;
    }
    const timing = !same(from, to) && typeof this.#host.animate === 'function' && motionOf(this.#host).mode === 'full' && !this.#moves(sides) && this.#timing(sides);
    if (!timing || !timing.duration) {
      // The animation that was given up held the wrapper at another size than it has now, if only by a
      // part of a pixel. Content that is as wide or as high as the wrapper changed with it, after its
      // size was reported, and that too would be a "ResizeObserver loop" error. So the content is not
      // watched until the cancel event, which comes with the next frame.
      if (running && this.#child) this.#observer?.unobserve((this.#unwatched = this.#child));
      return;
    }

    const frame = (size: Size): Keyframe => Object.fromEntries(sides.map((side) => [side, `${size[side]}px`]));
    const animation = this.#host.animate([frame(from), frame(to)], { ...timing, id: ANIMATION_ID });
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

  /** A cancel event comes with the next frame, when another animation may have taken over. */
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
