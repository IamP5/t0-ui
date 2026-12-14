import { isPlatformServer } from '@angular/common';
import { ApplicationRef, DOCUMENT, DestroyRef, Directive, ElementRef, PLATFORM_ID, afterEveryRender, inject, input } from '@angular/core';
import { solveSpring } from '@ui-sdk/angular/gesture';
import { animateIn } from '@ui-sdk/core';

import { motionOf, supports } from '@/lib/motion-policy';
import { Presence } from '@/lib/presence';
import { springOf, type Spring } from '@/lib/spring';

// Layout moves. Angular runs its render hooks after it has written the DOM, so the place an item
// comes from is the one the last render or the last resize left it in.

interface Point {
  readonly x: number;
  readonly y: number;
}

const ZERO: Point = Object.freeze({ x: 0, y: 0 });
const add = (a: Point, b: Point): Point => ({ x: a.x + b.x, y: a.y + b.y });
const subtract = (a: Point, b: Point): Point => ({ x: a.x - b.x, y: a.y - b.y });
/** The places are whole pixels, so less than one is no move. */
const near = (a: Point, b: Point) => Math.abs(a.x - b.x) < 1 && Math.abs(a.y - b.y) < 1;

/** The milliseconds between two keyframes of a sampled spring. */
const STEP = 1000 / 60;
/** The distance in pixels that counts as settled. */
const REST = 0.5;
/** Ends a spring that a custom damping near 0 would keep swinging. */
const MAX_FRAMES = 600;

/**
 * The way of a spring from `offset` to 0, as keyframes with the same time between them. Both moves
 * of this file run as a Web Animation and not frame by frame with `animateSpring`: a row can carry
 * `motion-morph`, whose transition on `translate` would lag behind a style written on each frame,
 * and the pictures of a view transition have no element to write a style on.
 */
function sample(spring: Spring, offset: Point, velocity: Point = ZERO) {
  const x = solveSpring(spring.response, spring.damping, offset.x, velocity.x);
  const y = solveSpring(spring.response, spring.damping, offset.y, velocity.y);
  const points: Point[] = [];
  const swing = (spring.response * 1000) / STEP;
  // It may pass the target at speed, so it rests only when the next swing stays within reach too.
  let moving = 0;
  for (let i = 0; i <= moving + swing && i < MAX_FRAMES; i++) {
    const point = { x: x.position(i * STEP), y: y.position(i * STEP) };
    if (Math.hypot(point.x, point.y) > REST) moving = i;
    points.push(point);
  }
  return {
    points: [...points.slice(0, moving + 1), ZERO],
    duration: (moving + 1) * STEP,
    at: (t: number) => ({
      offset: { x: x.position(t), y: y.position(t) },
      velocity: { x: x.velocity(t), y: y.velocity(t) },
    }),
  };
}

/** An item on its way to its place. */
interface Glide {
  /** How far it is from its place now, and its speed in pixels per millisecond. */
  now(): { readonly offset: Point; readonly velocity: Point };
  running(): boolean;
  cancel(): void;
}

function glide(element: HTMLElement, spring: Spring, offset: Point, velocity: Point): Glide | undefined {
  if (!(spring.response > 0) || typeof element.animate !== 'function') return undefined;
  const { points, duration, at } = sample(spring, offset, velocity);
  const translate = points.map(({ x, y }) => `${x.toFixed(2)}px ${y.toFixed(2)}px`);
  const animation = element.animate({ translate }, { duration, id: 't0-flip' });
  return {
    now: () =>
      animation.currentTime === null || animation.playState === 'finished'
        ? { offset: ZERO, velocity: ZERO }
        : at(Number(animation.currentTime)),
    running: () => animation.playState === 'running',
    cancel: () => animation.cancel(),
  };
}

/** What the list knows of one key. */
interface Track {
  readonly element: HTMLElement;
  /** The place in the layout, from the corner of the list. None while the item is not displayed. */
  place: Point | undefined;
  /** What moves the item in place of the list, if anything. */
  readonly grip: Grip | undefined;
  /** Where the pointer had the item last. */
  drawn?: Point | undefined;
  glide?: Glide | undefined;
}

/** `drag` while a pointer moves the item, `settle` while a script brings it to rest after that. */
type Grip = 'drag' | 'settle';

/** What can end a drag, and the move before it, for a drag that code ends. */
const DRAG_EVENTS = ['pointermove', 'pointerup', 'pointercancel', 'keydown'] as const;

/**
 * A list whose items glide to their new places when a render moves them: after a sort, a filter, an
 * item added or removed, or an item that grew.
 *
 * ```html
 * <ul t0Flip>
 *   @for (task of tasks(); track task.id) { <li [t0FlipItem]="task.id">{{ task.name }}</li> }
 * </ul>
 * ```
 *
 * Only a render makes items glide. When the list or an item changes size by itself, as with the
 * window, the items are in their new places at once. Scrolling the page or the list is no move, nor
 * is a move of the list itself. An item that turns around halfway keeps its speed.
 *
 * An item that comes later gets `data-starting-style` for a frame, so with `motion-presence` and a
 * motion such as `motion-fade` it enters. One with `t0Presence` enters as that says. For items that
 * also leave, use `presenceList`.
 *
 * The glide owns `translate` of the item, so no `translate-*` utility shows while it runs.
 */
@Directive({ selector: '[t0Flip]' })
export class Flip {
  readonly #list = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #items = new Set<FlipItem>();
  /** None before the first render, which moves nothing. */
  #tracks: ReadonlyMap<unknown, Track> | undefined;
  #observer: ResizeObserver | undefined;
  /** The next look at what glides, while something does. */
  #frame = 0;
  #drag: AbortController | undefined;

  constructor() {
    if (isPlatformServer(inject(PLATFORM_ID))) return;
    if (typeof ResizeObserver === 'function') {
      this.#observer = new ResizeObserver(() => this.#measure());
      this.#observer.observe(this.#list);
    }
    // The last phase, though it writes: `t0Presence` hides a new item in an earlier one, and that
    // can change where the others are.
    afterEveryRender({ read: () => this.#update() });
    inject(DestroyRef).onDestroy(() => {
      this.#observer?.disconnect();
      if (this.#frame) cancelAnimationFrame(this.#frame);
      this.#drag?.abort();
    });
  }

  /** For `FlipItem`. Returns what takes the item out again. */
  addItem(item: FlipItem): () => void {
    this.#items.add(item);
    this.#observer?.observe(item.element);
    return () => {
      this.#items.delete(item);
      this.#observer?.unobserve(item.element);
    };
  }

  #update(): void {
    const before = this.#tracks;
    const placeOf = reader(this.#list);
    const tracks = new Map<unknown, Track>();
    const entering: FlipItem[] = [];
    const moves: { track: Track; offset: Point; velocity: Point }[] = [];

    for (const item of this.#items) {
      const { element } = item;
      const key = item.key();
      const last = before?.get(key);
      const track: Track = { element, place: placeOf(element), grip: item.grip() };
      tracks.set(key, track);
      if (!last) {
        if (before && track.place) entering.push(item);
        if (track.grip === 'drag') track.drawn = drawnAt(track);
        continue;
      }
      if (track.grip) {
        last.glide?.cancel();
        if (track.grip === 'drag') track.drawn = last.drawn ?? drawnAt(track);
        continue;
      }
      const { place } = track;
      if (!last.grip && last.element === element && last.place && place && near(last.place, place)) {
        track.glide = last.glide;
        continue;
      }
      const { offset, velocity } = last.glide?.now() ?? { offset: ZERO, velocity: ZERO };
      last.glide?.cancel();
      const from = last.grip ? last.drawn : last.place && add(last.place, offset);
      if (last.grip) stopTransition(element);
      if (place && from && !near(from, place)) moves.push({ track, offset: subtract(from, place), velocity });
    }

    before?.forEach((track, key) => {
      if (!tracks.has(key)) track.glide?.cancel();
    });
    this.#tracks = tracks;
    this.#followDrag([...tracks.values()].some((track) => track.grip === 'drag'));

    if (moves.length) {
      const spring = springOf(this.#list);
      for (const { track, offset, velocity } of moves) track.glide = glide(track.element, spring, offset, velocity);
      this.#watchGlides();
    }
    if (entering.length && motionOf(this.#list).mode !== 'instant') entering.forEach((item) => item.enter());
  }

  /**
   * Stops a glide when something else moves its item. A script such as `t0Drag` writes
   * `data-dragging` itself and no render follows, and the glide would go on over its `translate`.
   */
  #watchGlides(): void {
    if (this.#frame || typeof requestAnimationFrame !== 'function') return;
    const look = () => {
      let gliding = false;
      for (const item of this.#items) {
        const track = this.#tracks?.get(item.key());
        if (!track?.glide?.running()) continue;
        if (!item.grip()) {
          gliding = true;
          continue;
        }
        track.glide.cancel();
        track.glide = undefined;
      }
      this.#frame = gliding ? requestAnimationFrame(look) : 0;
    };
    this.#frame = requestAnimationFrame(look);
  }

  /** Takes the places as they are. A glide goes on, now to the new place. */
  #measure(): void {
    const placeOf = reader(this.#list);
    this.#tracks?.forEach((track) => (track.place = placeOf(track.element)));
  }

  /**
   * A drag clears its offset as it ends, before the render that hears of it. So the last place under
   * the pointer is read on the events of the drag, before their handlers run.
   */
  #followDrag(on: boolean): void {
    if (on === !!this.#drag) return;
    this.#drag?.abort();
    this.#drag = on ? new AbortController() : undefined;
    const signal = this.#drag?.signal;
    if (!signal) return;
    const read = (event: Event) => {
      // The mouse can move on between the release and the render.
      if (event.type === 'pointermove' && (event as PointerEvent).buttons === 0) return;
      this.#tracks?.forEach((track) => {
        if (track.grip === 'drag') track.drawn = drawnAt(track);
      });
    };
    for (const type of DRAG_EVENTS) {
      this.#list.ownerDocument.defaultView?.addEventListener(type, read, { capture: true, passive: true, signal });
    }
  }
}

/**
 * One item of the `t0Flip` around it, with a key that stays the same when the item moves, as for
 * `track`. An item with `data-dragging` or `data-settling` is left to the script that moves it. When
 * `data-dragging` goes away, it glides from where the pointer had it, as long as the drag moved it
 * with `translate`.
 */
@Directive({ selector: '[t0FlipItem]' })
export class FlipItem {
  readonly key = input.required<unknown>({ alias: 't0FlipItem' });
  /**
   * Whether a pointer moves the item. By default its attributes say so. Set it where `data-dragging`
   * is also there for a move with the keyboard, in which the item itself should glide.
   */
  readonly flipHeld = input<boolean | null>(null);

  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #presence = inject(Presence, { self: true, optional: true });
  #stopEnter = () => {};

  constructor() {
    const remove = inject(Flip, { skipSelf: true }).addItem(this);
    inject(DestroyRef).onDestroy(() => {
      remove();
      this.#stopEnter();
    });
  }

  /** For `Flip`. */
  grip(): Grip | undefined {
    const held = this.flipHeld();
    if (held !== null) return held ? 'drag' : undefined;
    const has = (name: string) => (this.element.getAttribute(name) ?? 'false') !== 'false';
    return has('data-dragging') ? 'drag' : has('data-settling') ? 'settle' : undefined;
  }

  /** For `Flip`. */
  enter(): void {
    if (this.#presence || this.element.hasAttribute('data-starting-style') || typeof requestAnimationFrame !== 'function') return;
    this.#stopEnter = animateIn(this.element);
  }
}

/**
 * Reads where an element is in the layout of the list. The offsets leave out every transform and
 * every scroll position, so a running glide or a popup that still grows does not change them.
 */
function reader(list: HTMLElement): (element: HTMLElement) => Point | undefined {
  const corners = new Map<HTMLElement, Point>();
  const cornerOf = (element: HTMLElement): Point => {
    let corner = corners.get(element);
    if (!corner) {
      const parent = element.offsetParent as HTMLElement | null;
      corner = { x: element.offsetLeft, y: element.offsetTop };
      if (parent) corner = add(corner, add(cornerOf(parent), { x: parent.clientLeft, y: parent.clientTop }));
      corners.set(element, corner);
    }
    return corner;
  };
  // A document with no layout, as in a unit test, has no `checkVisibility`.
  return (element) => ((element.checkVisibility?.() ?? true) ? subtract(cornerOf(element), cornerOf(list)) : undefined);
}

/** The place of a dragged item with the `translate` of the drag. */
function drawnAt({ element, place }: Track): Point | undefined {
  const [x, y] = getComputedStyle(element).getPropertyValue('translate').split(' ');
  return place && add(place, { x: parseFloat(x ?? '') || 0, y: parseFloat(y ?? '') || 0 });
}

/**
 * The end of a drag takes its `translate` away. A class such as `motion-morph` makes a transition of
 * that, which would show where the glide ends before it.
 */
function stopTransition(element: HTMLElement): void {
  for (const animation of element.getAnimations?.() ?? []) {
    if ((animation as Partial<CSSTransition>).transitionProperty === 'translate') animation.cancel();
  }
}

export interface ViewTransitionOptions {
  /**
   * Where the new page opens from, as a circle that grows over the old one: the middle of an
   * element, or a point in the window such as that of a click. Without it the pages cross-fade.
   */
  readonly origin?: Element | { readonly x: number; readonly y: number };
}

export type ViewTransitionRunner = (update: () => void | Promise<void>, options?: ViewTransitionOptions) => Promise<void>;

/**
 * Gives a function that runs a change of the page in a view transition. Call this in an injection
 * context, and the function anywhere:
 *
 * ```ts
 * readonly #transition = injectViewTransition();
 *
 * toggle(event: MouseEvent) {
 *   void this.#transition(() => this.dark.update((dark) => !dark), { origin: event.currentTarget as Element });
 * }
 * ```
 *
 * The browser takes the new picture as soon as `update` is done, and a signal draws later than that.
 * So the function renders the app after `update`. The page is frozen until then: load what `update`
 * needs before you call it. The browser may call `update` a moment later and not at once.
 *
 * The promise resolves when the transition is over, and rejects with what `update` throws. In a
 * browser without view transitions, under reduced motion, at speed 0 and on the server it only runs
 * `update`.
 */
export function injectViewTransition(): ViewTransitionRunner {
  const app = inject(ApplicationRef);
  const document = inject(DOCUMENT);
  const server = isPlatformServer(inject(PLATFORM_ID));

  return async (update, { origin } = {}) => {
    const root = document.documentElement;
    if (server || !supports('view-transition') || motionOf(root).mode !== 'full') return update();
    // Now, because the update may move or remove the element.
    const center = origin && centerOf(origin);
    stopReveal(document);
    const transition = document.startViewTransition(async () => {
      await update();
      if (!app.destroyed) app.tick();
    });
    // `finished` says it when the update fails. `ready` also rejects when the browser skips the
    // transition, as in a hidden tab, and then the update still ran.
    transition.updateCallbackDone.catch(() => {});
    transition.ready.then(
      () => center && reveal(root, center),
      () => {},
    );
    await transition.finished;
  };
}

function centerOf(origin: NonNullable<ViewTransitionOptions['origin']>): Point {
  if (!('getBoundingClientRect' in origin)) return origin;
  const { left, top, width, height } = origin.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
}

/** The animations of the last circle of each document. */
const reveals = new WeakMap<Document, readonly Animation[]>();

/**
 * Takes the circle off the pictures. A new transition throws the pictures of the running one away, and
 * Chromium crashes the page when a script's animation is still on them. A key can start one at any
 * time: the pictures take the pointer, and not the keyboard.
 */
function stopReveal(document: Document): void {
  for (const animation of reveals.get(document) ?? []) animation.cancel();
  reveals.delete(document);
}

/** Opens the new picture as a circle over the old one, with the spring of the morph role, which never passes its target. */
function reveal(root: HTMLElement, { x, y }: Point): void {
  const spring = springOf(root, 'morph');
  if (!(spring.response > 0)) return;
  const { innerWidth, innerHeight } = root.ownerDocument.defaultView!;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const { points, duration } = sample(spring, { x: radius, y: 0 });
  // Both pictures stay opaque, in place of the browser's own cross-fade.
  const opaque = { opacity: [1, 1], mixBlendMode: ['normal', 'normal'] };
  const clipPath = points.map((left) => `circle(${(radius - left.x).toFixed(2)}px at ${x}px ${y}px)`);
  reveals.set(root.ownerDocument, [
    root.animate(opaque, { duration, pseudoElement: '::view-transition-old(root)' }),
    root.animate({ ...opaque, clipPath }, { duration, pseudoElement: '::view-transition-new(root)' }),
  ]);
}
