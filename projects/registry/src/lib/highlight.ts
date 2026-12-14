import { DOCUMENT, isPlatformServer } from '@angular/common';
import {
  DestroyRef,
  Directive,
  ElementRef,
  InjectionToken,
  Injector,
  NgZone,
  PLATFORM_ID,
  afterEveryRender,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
  type Provider,
} from '@angular/core';
import type { ClassValue } from 'clsx';

import { motionOf } from '@/lib/motion-policy';
import { cn } from '@/lib/utils';

// One element that glides from option to option, for a list whose ui-sdk part has no indicator of
// its own. Tabs and a segmented control have one, so do not put this on those.

/**
 * Which item the indicator is on.
 * - `state`: the item a `stateSelector` matches, such as the pressed toggle.
 * - `hover`: the item the mouse or the focus reached last, until either leaves the container.
 * - `focus`: the item with focus, for a menu that moves the real focus.
 */
export type HighlightMode = 'state' | 'hover' | 'focus';

export interface HighlightOptions {
  readonly mode?: HighlightMode;
  readonly itemSelector?: string;
  readonly stateSelector?: string;
}

const HIGHLIGHT_OPTIONS = new InjectionToken<HighlightOptions>('t0 highlight options');

/**
 * The settings of a `Highlight` in `hostDirectives`. A host cannot bind the inputs of its own host
 * directive, so it writes them in `providers`:
 *
 * ```ts
 * @Directive({
 *   selector: '[t0MenuContent]',
 *   hostDirectives: [Highlight],
 *   providers: [provideHighlight({ mode: 'focus' })],
 * })
 * ```
 */
export function provideHighlight(options: HighlightOptions): Provider {
  return { provide: HIGHLIGHT_OPTIONS, useValue: options };
}

/** In a list that has a highlighted and a selected item, the highlighted one wins. */
const STATES: readonly string[] = [
  '[data-highlighted]',
  '[data-pressed], [aria-checked="true"], [aria-selected="true"], [aria-current]:not([aria-current="false"]), [data-active]:not([data-active="false"])',
];
const DISABLED = ':disabled, [data-disabled], [aria-disabled="true"]';

const EDGES = ['left', 'top', 'width', 'height'] as const;
type Box = Readonly<Record<(typeof EDGES)[number], number>>;

interface Place {
  readonly target: HTMLElement;
  readonly box: Box;
  /** The corners of the item, as the browser computes them. */
  readonly radius: string;
}
/** What a read found: an item and its box, no item, or an item in a part that is not displayed. */
interface Reading {
  readonly items: readonly HTMLElement[];
  readonly place: Place | 'none' | 'not displayed';
  readonly way: Way;
}
/**
 * How the indicator gets from one item to another: a glide that starts at a box, a fade at its new
 * place, or at once.
 */
type Way = Box | 'fade' | 'jump';

/**
 * The container of a highlight. It needs a position, such as `relative`, and `isolate` when the
 * indicator is drawn under the items with `-z-10`.
 *
 * ```html
 * <div t0Highlight mode="hover" class="relative isolate flex">
 *   <span t0HighlightIndicator class="-z-10 rounded-md bg-accent"></span>
 *   @for (link of links; track link) { <a t0HighlightItem [href]="link.url">{{ link.name }}</a> }
 * </div>
 * ```
 *
 * It does nothing until it has an indicator, so a part can host it for an indicator the user may
 * add. While it works the container has `data-highlight`, and the item under the indicator has
 * `data-highlight-target`, for the item to drop the background the indicator now draws.
 *
 * The indicator glides from item to item, and stays on its item while something else moves that. It
 * goes to the next item at once when the last move is hardly started, as with an arrow key that is
 * held, and when the list has other items, as after a filter.
 *
 * It reads the items after each render of Angular. ui-sdk can change an attribute without one: then
 * call `refresh()`, for instance in the highlight output of a list.
 */
@Directive({
  selector: '[t0Highlight]',
  exportAs: 't0Highlight',
  host: { '[attr.data-highlight]': 'active() ? "" : null' },
})
export class Highlight {
  readonly #options = inject(HIGHLIGHT_OPTIONS, { optional: true, self: true });

  readonly mode = input<HighlightMode>(this.#options?.mode ?? 'state');
  /** The items, for a container whose items are parts of another component and have no `t0HighlightItem`. */
  readonly itemSelector = input<string | null>(this.#options?.itemSelector ?? null);
  /** What the item of mode `state` matches. By default any attribute ui-sdk gives a highlighted, chosen or current item. */
  readonly stateSelector = input<string | null>(this.#options?.stateSelector ?? null);

  readonly #container = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #document = inject(DOCUMENT);
  readonly #injector = inject(Injector);
  readonly #zone = inject(NgZone);
  readonly #server = isPlatformServer(inject(PLATFORM_ID));

  readonly #indicator = signal<HTMLElement | null>(null);
  readonly #disabled = signal(false);
  protected readonly active = computed(() => !this.#server && !this.#disabled() && this.#indicator() !== null);

  readonly #items = new Set<HTMLElement>();
  /** The containers of the highlights inside this one, such as those of a submenu. Their items are not this one's. */
  readonly #nested = new Set<HTMLElement>();

  /** The item the mouse or the focus reached last. */
  #reached: HTMLElement | null = null;
  #shown: Place | undefined;
  /** When the indicator last went to another item, and when its glide there is over. */
  #movedAt = -Infinity;
  #glidesUntil = -Infinity;
  /** How far the container was scrolled when the indicator was last put in place. */
  #scroll = { left: 0, top: 0 };
  #frame: number | undefined;
  #observer: ResizeObserver | undefined;
  readonly #observed = new Set<HTMLElement>();

  constructor() {
    const parent = inject(Highlight, { optional: true, skipSelf: true });
    if (parent) {
      parent.#nested.add(this.#container);
      inject(DestroyRef).onDestroy(() => parent.#nested.delete(this.#container));
    }

    effect((onCleanup) => {
      const indicator = this.#indicator();
      if (!indicator || !this.active()) return;
      const mode = this.mode();
      onCleanup(untracked(() => this.#start(indicator, mode)));
    });
  }

  /**
   * Reads the items again after the next render. Call it when a list moved its highlight without a
   * render, as an active descendant does.
   */
  refresh(): void {
    untracked(() => {
      // The hook of #start runs after every render, and an empty hook asks for a render.
      if (this.active()) afterNextRender(() => {}, { injector: this.#injector });
    });
  }

  /** Turns the highlight off, for a host that at times has no single item, such as a toggle group with `multiple`. */
  setDisabled(disabled: boolean): void {
    untracked(() => this.#disabled.set(disabled));
  }

  /** For `HighlightItem`. Returns what takes the item out again. */
  addItem(item: HTMLElement): () => void {
    this.#items.add(item);
    return () => this.#items.delete(item);
  }

  /** For `HighlightIndicator`. The last one added is used. */
  addIndicator(indicator: HTMLElement): () => void {
    untracked(() => this.#indicator.set(indicator));
    return () => untracked(() => this.#indicator.update((current) => (current === indicator ? null : current)));
  }

  #start(indicator: HTMLElement, mode: HighlightMode): () => void {
    const container = this.#container;
    const update = () => this.#write(indicator, this.#read(indicator, mode));
    const reach = (item: HTMLElement | null) => {
      this.#reached = item;
      update();
    };
    const listeners = new AbortController();

    this.#zone.runOutsideAngular(() => {
      if (typeof ResizeObserver === 'function') this.#observer = new ResizeObserver(update);
      const listen = <K extends keyof HTMLElementEventMap>(type: K, listener: (event: HTMLElementEventMap[K]) => void) =>
        container.addEventListener(type, listener, { signal: listeners.signal });

      // A scroll that a person saw takes the indicator with it. One that a list makes to show its next
      // item is written in the same frame, so wait until the render of that frame has read the items.
      listen('scroll', () => {
        const view = this.#document.defaultView;
        if (typeof view?.requestAnimationFrame === 'function') view.requestAnimationFrame(() => this.#keepScroll());
        else this.#keepScroll();
      });
      if (mode === 'state') return;

      listen('focusin', (event) => {
        if (!this.#inNested(event.target)) reach(this.#itemOf(event.target));
      });
      listen('focusout', (event) => {
        const to = event.relatedTarget as Node | null;
        if (!container.contains(to) && !this.#inNested(to)) reach(null);
      });
      if (mode === 'hover') {
        listen('pointerover', (event) => {
          if (event.pointerType === 'touch' || this.#inNested(event.target)) return;
          const item = this.#itemOf(event.target);
          if (item && item !== this.#reached && !item.matches(DISABLED)) reach(item);
        });
        listen('pointerleave', () => reach(null));
      }
      // A menu can focus its first item before its indicator is here.
      this.#reached = this.#itemOf(this.#document.activeElement);
    });

    const render = afterEveryRender(
      {
        earlyRead: () => this.#read(indicator, mode),
        write: (reading: Reading) => {
          this.#observe(reading.items);
          this.#write(indicator, reading);
        },
      },
      { injector: this.#injector },
    );

    return () => {
      render.destroy();
      listeners.abort();
      this.#observer?.disconnect();
      this.#observer = undefined;
      this.#observed.clear();
      this.#cancelFrame();
      this.#shown?.target.removeAttribute('data-highlight-target');
      this.#shown = undefined;
      this.#reached = null;
      for (const name of ['data-visible', 'data-hidden', 'data-instant', 'data-variant']) indicator.removeAttribute(name);
    };
  }

  #allItems(): readonly HTMLElement[] {
    const selector = this.itemSelector();
    if (selector === null) return [...this.#items];
    return [...this.#container.querySelectorAll<HTMLElement>(selector)].filter((item) => !this.#inNested(item));
  }

  #inNested(node: EventTarget | null): boolean {
    return [...this.#nested].some((container) => container.contains(node as Node | null));
  }

  /** The item an element is in, or none. */
  #itemOf(node: EventTarget | null): HTMLElement | null {
    const items = new Set(this.#allItems());
    let element = node as HTMLElement | null;
    while (element && element !== this.#container && !items.has(element)) element = element.parentElement;
    return element === this.#container ? null : element;
  }

  #read(indicator: HTMLElement, mode: HighlightMode): Reading {
    const items = untracked(() => this.#allItems());
    const target = mode === 'state' ? this.#chosen(items) : items.find((item) => item === this.#reached);
    if (!target) return { items, place: 'none', way: 'jump' };
    if (!isDisplayed(target)) return { items, place: 'not displayed', way: 'jump' };
    const origin = (indicator.offsetParent as HTMLElement | null) ?? this.#container;
    return {
      items,
      place: { target, box: boxOf(target, origin), radius: getComputedStyle(target).borderRadius },
      way: this.#shown && this.#shown.target !== target ? this.#wayFrom(this.#shown, indicator, origin) : 'jump',
    };
  }

  #wayFrom({ target, box }: Place, indicator: HTMLElement, origin: HTMLElement): Way {
    // A held arrow key comes every 33 ms. A glide that starts again with each press hardly moves, and
    // leaves the item that Enter would choose without a background. A third of the glide lets two
    // quick presses glide.
    if (performance.now() - this.#movedAt < durationOf(indicator) / 3) return 'jump';
    if (motionOf(indicator).mode === 'still') return 'fade';
    // The list has other items now, as after a filter: what is at the old place is not the old item.
    if (!isDisplayed(target) || !overlap(boxOf(target, origin), box)) return 'jump';
    if (origin !== this.#container) return box;
    // A list that scrolled to show the item took the indicator with it. It starts where it was on the screen.
    return {
      ...box,
      left: box.left + origin.scrollLeft - this.#scroll.left,
      top: box.top + origin.scrollTop - this.#scroll.top,
    };
  }

  #keepScroll(): void {
    this.#scroll = { left: this.#container.scrollLeft, top: this.#container.scrollTop };
  }

  #chosen(items: readonly HTMLElement[]): HTMLElement | undefined {
    const custom = untracked(this.stateSelector);
    for (const selector of custom === null ? STATES : [custom]) {
      const item = items.find((candidate) => candidate.matches(selector));
      if (item) return item;
    }
    return undefined;
  }

  #write(indicator: HTMLElement, { place, way }: Reading): void {
    const shown = this.#shown;
    if (typeof place === 'string') {
      shown?.target.removeAttribute('data-highlight-target');
      this.#shown = undefined;
      // Not `setAttribute`: that tells every observer of the page also when nothing changes.
      if (place === 'none') indicator.toggleAttribute('data-hidden', true);
      else {
        // The next place is a first one, and the part that then appears has an entrance of its own.
        indicator.removeAttribute('data-hidden');
        indicator.removeAttribute('data-visible');
      }
      return;
    }

    const { target, box, radius } = place;
    const sameTarget = shown?.target === target;
    const change = Math.max(...EDGES.map((edge) => Math.abs(box[edge] - (shown?.box[edge] ?? Infinity))));
    const put = (to: Box) => {
      for (const edge of EDGES) indicator.style.setProperty(`--motion-indicator-${edge}`, `${to[edge]}px`);
    };
    if (shown && !sameTarget && typeof way === 'object' && (way.left !== shown.box.left || way.top !== shown.box.top)) {
      indicator.setAttribute('data-instant', '');
      put(way);
      settle(indicator);
      this.#cancelFrame();
      indicator.removeAttribute('data-instant');
    }
    const variant = target.getAttribute('data-variant');
    if (variant !== indicator.getAttribute('data-variant')) {
      if (variant === null) indicator.removeAttribute('data-variant');
      else indicator.setAttribute('data-variant', variant);
    }
    if (sameTarget && change === 0 && radius === shown.radius) return;

    if (!sameTarget) {
      shown?.target.removeAttribute('data-highlight-target');
      target.setAttribute('data-highlight-target', '');
    }
    this.#shown = place;
    this.#keepScroll();
    const now = performance.now();
    if (shown && !sameTarget) {
      this.#movedAt = now;
      this.#glidesUntil = now + (way === 'jump' ? 0 : durationOf(indicator));
    }
    const move = () => {
      put(box);
      indicator.style.setProperty('--motion-indicator-radius', radius);
      indicator.setAttribute('data-visible', '');
    };

    if (indicator.hasAttribute('data-hidden') || (shown && !sameTarget && way === 'fade')) {
      // Put it in place while it cannot be seen, and fade it in there. Under reduced motion that is
      // also how it gets from one item to the next.
      indicator.setAttribute('data-instant', '');
      indicator.setAttribute('data-hidden', '');
      move();
      settle(indicator);
      this.#cancelFrame();
      indicator.removeAttribute('data-instant');
      indicator.removeAttribute('data-hidden');
      return;
    }
    // The first place and a new place or size of the same item are no move from one item to another.
    // But a glide goes on when its end is less than a pixel off, as a box is that was read in a popup
    // that still grew.
    if (!shown || (sameTarget ? change >= 1 || now >= this.#glidesUntil : way === 'jump')) this.#holdStill(indicator);
    move();
  }

  /** Turns the glide off until the next frame. The state of an item can take a second render to settle. */
  #holdStill(indicator: HTMLElement): void {
    indicator.setAttribute('data-instant', '');
    this.#cancelFrame();
    const release = () => {
      this.#frame = undefined;
      settle(indicator);
      indicator.removeAttribute('data-instant');
    };
    const view = this.#document.defaultView;
    if (typeof view?.requestAnimationFrame === 'function') {
      this.#frame = this.#zone.runOutsideAngular(() => view.requestAnimationFrame(release));
    } else {
      // Not now: the caller has yet to write the place.
      queueMicrotask(() => indicator.hasAttribute('data-instant') && release());
    }
  }

  #cancelFrame(): void {
    if (this.#frame !== undefined) this.#document.defaultView?.cancelAnimationFrame(this.#frame);
    this.#frame = undefined;
  }

  #observe(items: readonly HTMLElement[]): void {
    const observer = this.#observer;
    if (!observer) return;
    const wanted = new Set([this.#container, ...items]);
    for (const element of this.#observed) {
      if (wanted.has(element)) continue;
      observer.unobserve(element);
      this.#observed.delete(element);
    }
    for (const element of wanted) {
      if (this.#observed.has(element)) continue;
      observer.observe(element);
      this.#observed.add(element);
    }
  }
}

/** One option of the `Highlight` around it. Without one it does nothing. */
@Directive({ selector: '[t0HighlightItem]' })
export class HighlightItem {
  constructor() {
    const remove = inject(Highlight, { optional: true })?.addItem(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement);
    if (remove) inject(DestroyRef).onDestroy(remove);
  }
}

/**
 * `motion-indicator` glides. Its place comes from the `--motion-indicator-*` variables, which this
 * file writes. To that this adds the fade of `data-hidden`, the color and the corners, on the effects
 * role. The two durations and easings take turns along the list, so every second property is a move.
 */
const INDICATOR = cn(
  'motion-indicator pointer-events-none',
  'rounded-(--motion-indicator-radius)',
  '[transition-property:opacity,transform,background-color,width,border-color,height,border-radius]',
  '[transition-duration:calc(var(--motion-duration-effects)*var(--motion-speed)),calc(var(--motion-duration,var(--motion-duration-morph))*var(--motion-speed)*var(--motion-movement))]',
  '[transition-timing-function:var(--motion-ease-effects),var(--motion-ease,var(--motion-ease-morph))]',
  'data-hidden:opacity-0 data-instant:[transition-duration:0s]',
);

/**
 * The element that glides. Put one anywhere in the container, and give it only the look of the
 * chosen item: a background, a shadow and a layer such as `-z-10`. It is `absolute` and gets its
 * place, its size and its corners from the item. A `rounded-*` utility on it replaces those corners.
 * Write no `transition-*` utility on it.
 *
 * It moves on the morph role, which never passes its target, so it stays inside a joined group and a
 * track at every motion level.
 *
 * An item with a fill of its own under the pointer keeps that fill while the pointer is on it. Else a
 * press empties the item and the indicator fills it again a moment later. Write the variant
 * `not-hover:` on what clears it: `data-highlight-target:not-hover:bg-transparent`.
 *
 * An item with `motion-press` is a little smaller while it is pressed, and that is when it is
 * measured. Give such an item `[--motion-press-scale:1]`.
 *
 * It repeats the `data-variant` of the item, so `data-[variant=destructive]:bg-destructive/10`
 * follows a destructive one.
 */
@Directive({
  selector: '[t0HighlightIndicator]',
  host: { '[class]': 'classes()', 'aria-hidden': 'true' },
})
export class HighlightIndicator {
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  protected readonly classes = computed(() => cn(INDICATOR, this.userClass()));

  constructor() {
    inject(DestroyRef).onDestroy(
      inject(Highlight).addIndicator(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement),
    );
  }
}

/** Makes the browser apply the styles written so far, so that a transition turned on next does not start from older ones. */
function settle(element: HTMLElement): void {
  void element.offsetWidth;
}

/** How long the indicator takes to another item, in milliseconds. Under reduced motion that is its fade. */
function durationOf(indicator: HTMLElement): number {
  return Math.max(...getComputedStyle(indicator).transitionDuration.split(',').map((time) => parseFloat(time) * 1000 || 0));
}

const overlap = (a: Box, b: Box) =>
  a.left < b.left + b.width && b.left < a.left + a.width && a.top < b.top + b.height && b.top < a.top + a.height;

/** False in a closed popup. A document with no layout, as in a unit test, has no `checkVisibility`. */
function isDisplayed(element: HTMLElement): boolean {
  return element.checkVisibility?.() ?? true;
}

/**
 * The box of an item, from the padding edge of the element the indicator is placed in. The offsets
 * leave out every transform, so a popup that still grows gives the box it ends with. They are whole
 * pixels, so where nothing is transformed the exact box is used.
 */
function boxOf(item: HTMLElement, origin: HTMLElement): Box {
  let left = 0;
  let top = 0;
  for (let element: HTMLElement | null = item; element && element !== origin; ) {
    left += element.offsetLeft;
    top += element.offsetTop;
    const parent = element.offsetParent as HTMLElement | null;
    if (parent && parent !== origin) {
      left += parent.clientLeft - parent.scrollLeft;
      top += parent.clientTop - parent.scrollTop;
    }
    element = parent;
  }
  const rect = item.getBoundingClientRect();
  const from = origin.getBoundingClientRect();
  const exact = {
    left: rect.left - from.left - origin.clientLeft + origin.scrollLeft,
    top: rect.top - from.top - origin.clientTop + origin.scrollTop,
    width: rect.width,
    height: rect.height,
  };
  const whole = { left, top, width: item.offsetWidth, height: item.offsetHeight };
  return EDGES.every((edge) => Math.abs(exact[edge] - whole[edge]) < 1) ? exact : whole;
}
