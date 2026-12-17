import {
  Directive,
  InjectionToken,
  NgZone,
  booleanAttribute,
  inject,
  input,
  numberAttribute,
  output,
  type Provider,
} from '@angular/core';
import { createVelocityTracker, projectDistance, rubberBand as stretch } from '@ui-sdk/angular/gesture';
import { clamp, scrubTo, stepBy, stepFromKey, type NumberRange } from '@ui-sdk/angular/number';
import { usePart, usePrimitive } from '@ui-sdk/angular/primitive';
import {
  bindDrag,
  bindHold,
  createChange,
  createCommit,
  css,
  definePrimitive,
  dragThreshold,
  isComposing,
  isRTL,
  live,
  type ChangeDetails,
  type CommitDetails,
} from '@ui-sdk/core';

import { motionOf } from '@/lib/motion-policy';
import { keepLockedDrag } from '@/lib/pointer-lock';
import { animateSpring, springOf, type Spring, type SpringAnimation, type SpringRole } from '@/lib/spring';

// Drag, hold and scrub for an element that has no ui-sdk part. ui-sdk already has the gesture of a
// slider, a drawer, a toast, a carousel, a split view, a sortable list and a number field, so use
// its part for those. Each directive here is a ui-sdk part too, so do not put one on an element
// that has another ui-sdk directive.

// Drag ---------------------------------------------------------------------------------------------

export type DragAxis = 'x' | 'y' | 'both';

/** A distance in px from where the element lies in the page. Right and down are positive, also in right to left. */
export interface Point {
  readonly x: number;
  readonly y: number;
}

/** A number is a place on the axis of the drag. On both axes it is the same distance on each. */
export type DragPoint = number | Point;

export interface DragBounds {
  readonly min: DragPoint;
  readonly max: DragPoint;
}

/** Where the element is while the pointer holds it. */
export interface DragState extends Point {
  /** In px per millisecond. */
  readonly velocity: Point;
}

export interface DragEnd extends DragState {
  /** Escape, a lost pointer or `moveTo()` ended the drag, and not a release. */
  readonly canceled: boolean;
  /** Where the speed of the release would carry the element. */
  readonly projected: Point;
  /** Where the element goes now, unless a handler of `dragEnd` calls `moveTo()`. */
  readonly target: Point;
}

/** The inputs of a `Drag` that `provideDrag` can set. */
export interface DragOptions {
  readonly axis?: DragAxis;
  readonly snapPoints?: readonly DragPoint[];
  readonly bounds?: DragBounds | 'parent' | null;
  readonly rubberBand?: boolean;
  readonly spring?: SpringRole | Spring;
  readonly step?: number;
}

interface DragPrimitiveOptions extends DragOptions {
  disabled?: boolean;
  onDragStart?: (state: DragState) => void;
  onDragMove?: (state: DragState) => void;
  onDragEnd?: (end: DragEnd) => void;
  onSettle?: (point: DragPoint) => void;
}

type Axis = keyof Point;

const AXES: readonly Axis[] = ['x', 'y'];
const ZERO: Point = { x: 0, y: 0 };
/** How far the pointer moves, in px, before the press is a drag and no longer a click. */
const SLOP = 4;
/** The speed that is left after each millisecond of a throw. */
const THROW = 0.994;
/** The least a rubber band can stretch to, in px, for an element smaller than this. */
const BAND = 40;
const LARGE = 10;
const TOUCH: Readonly<Record<DragAxis, string>> = { x: 'pan-y pinch-zoom', y: 'pan-x pinch-zoom', both: 'none' };
const ARROWS: Readonly<Record<string, readonly [Axis, 1 | -1]>> = {
  ArrowLeft: ['x', -1],
  ArrowRight: ['x', 1],
  ArrowUp: ['y', -1],
  ArrowDown: ['y', 1],
};
/** A press on one of these inside the element edits text or opens a list, so it starts no drag. */
const EDITS = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])';

/** The presses a gesture of this file follows. Each goes on to the elements around it, which leave it alone. */
const followed = new WeakSet<Event>();
/**
 * A browser gives a finger, and the pen of a tablet, to the element it went down on until it lifts.
 * Nothing tells that from an element which took the pointer for itself. So a gesture gives the pointer
 * of each press that `follows` says it follows back, before the elements inside it hear the press.
 * What holds the pointer after that has taken it. The gesture takes it itself when it starts.
 * Returns what ends this.
 */
function freeTouch(el: HTMLElement, follows: (down: PointerEvent) => boolean): () => void {
  const free = (down: PointerEvent) => {
    const target = down.target as Element;
    if (down.pointerType === 'mouse' || target === el || !follows(down)) return;
    if (target.hasPointerCapture?.(down.pointerId)) target.releasePointerCapture(down.pointerId);
  };
  el.addEventListener('pointerdown', free, true);
  return () => el.removeEventListener('pointerdown', free, true);
}

/**
 * Whether something inside `el` took the pointer, such as a slider with the press or a list of
 * ui-sdk that reorders as it moved.
 */
function isTaken(down: PointerEvent, el: HTMLElement): boolean {
  for (let inner = down.target as Element | null; inner && inner !== el; inner = inner.parentElement) {
    if (inner.hasPointerCapture?.(down.pointerId)) return true;
  }
  return false;
}

const px = (value: number) => `${Math.round(value * 100) / 100}px`;
const same = (a: Point, b: Point) => a.x === b.x && a.y === b.y;
const uses = (axis: DragAxis, one: Axis) => axis === 'both' || axis === one;

/**
 * Whether a finger or a pen that moves this way scrolls, and the browser takes the pointer for it:
 * across the axis the page, and along it a scroller inside `el`. A browser lets a finger pan an
 * element whose `overflow` on that axis is `auto` or `scroll`, also when all of it shows, unless
 * `touch-action` of the element or of one inside it says otherwise.
 */
function scrolls(down: PointerEvent, move: PointerEvent, axis: DragAxis, el: HTMLElement): boolean {
  if (down.pointerType === 'mouse') return false;
  const [x, y] = [Math.abs(move.clientX - down.clientX), Math.abs(move.clientY - down.clientY)];
  if (axis !== 'both' && (axis === 'x' ? y > x : x > y)) return true;
  const [overflow, pans] = x >= y ? (['overflowX', /auto|manipulation|pan-(x|left|right)/] as const) : (['overflowY', /auto|manipulation|pan-(y|up|down)/] as const);
  for (let inner = down.target as Element | null; inner && inner !== el; inner = inner.parentElement) {
    const style = getComputedStyle(inner);
    if (!pans.test(style.touchAction || 'auto')) return false;
    if (/auto|scroll/.test(style[overflow])) return true;
  }
  return false;
}

function pointOf(point: DragPoint, axis: DragAxis): Point {
  const { x, y } = typeof point === 'number' ? { x: point, y: point } : (point ?? {});
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    throw new Error(`A drag moves to a number of pixels or to { x, y }, not to ${JSON.stringify(point)}.`);
  }
  return { x: uses(axis, 'x') ? x : 0, y: uses(axis, 'y') ? y : 0 };
}

/**
 * The first and the last place of the element on one axis. For `parent` it is measured from the
 * layout, which a translate does not change. An element larger than its parent moves until its far
 * edge is at the parent's, as a map does.
 */
function rangeOf(el: HTMLElement, bounds: DragBounds | 'parent' | null | undefined, axis: Axis): readonly [number, number] {
  const parent = el.parentElement;
  if (!bounds || (bounds === 'parent' && !parent)) return [-Infinity, Infinity];
  if (bounds !== 'parent') {
    const at = (point: DragPoint) => (typeof point === 'number' ? point : point[axis]);
    return [at(bounds.min), at(bounds.max)];
  }
  const [start, border, room, size] = (
    axis === 'x' ? ['offsetLeft', 'clientLeft', 'clientWidth', 'offsetWidth'] : ['offsetTop', 'clientTop', 'clientHeight', 'offsetHeight']
  ) as ['offsetLeft', 'clientLeft', 'clientWidth', 'offsetWidth'];
  const place = el.offsetParent === parent ? el[start] : el[start] - parent![start] - parent![border];
  const ends = [-place, parent![room] - el[size] - place] as const;
  return ends[0] <= ends[1] ? ends : [ends[1], ends[0]];
}

export const drag = definePrimitive({
  name: 'drag',
  options: {
    axis: 'string',
    snapPoints: 'value',
    bounds: 'value',
    rubberBand: 'boolean',
    spring: 'value',
    step: 'number',
    disabled: 'boolean',
    onDragStart: 'callback',
    onDragMove: 'callback',
    onDragEnd: 'callback',
    onSettle: 'callback',
  },
  state: (options: DragPrimitiveOptions) => ({
    /** Where it rests, or is on its way to. */
    position: ZERO,
    /** Where it is drawn. */
    x: 0,
    y: 0,
    dragging: false,
    settling: false,
    axis: options.axis ?? 'x',
    disabled: options.disabled ?? false,
  }),
  live: ['x', 'y', 'dragging', 'settling'],
  sync: (options) => ({ axis: options.axis ?? 'x', disabled: options.disabled ?? false }),
  api: (context) => {
    const { store } = context;
    const change = createChange(context);
    const trackers = { x: createVelocityTracker(), y: createVelocityTracker() };
    let springs: Partial<Record<Axis, SpringAnimation>> = {};
    /** The speed the next move starts with. */
    let velocity = ZERO;
    /** Counts the moves, so a release can tell that its handler asked for another one. */
    let moves = 0;
    let stop = () => {};
    let pressed = false;
    /** Where the drag began, and where the keys began, which Escape returns to. */
    let start = ZERO;
    let anchor = ZERO;

    const axisOf = () => context.options().axis ?? 'x';
    const element = () => context.element('root') as HTMLElement | null;
    const here = (): Point => ({ x: store.get().x, y: store.get().y });
    const points = () => (context.options().snapPoints ?? []).map((point) => pointOf(point, axisOf()));

    /** Stops the springs, and keeps the speed they had for the move that follows. */
    const halt = () => {
      for (const axis of AXES) {
        const spring = springs[axis];
        if (!spring) continue;
        velocity = { ...velocity, [axis]: spring.velocity() };
        spring.stop();
      }
      springs = {};
    };

    const inside = (point: Point): Point => {
      const el = element();
      if (!el) return point;
      const { bounds } = context.options();
      const on = (axis: Axis) => (uses(axisOf(), axis) ? clamp(point[axis], ...rangeOf(el, bounds, axis)) : 0);
      return { x: on('x'), y: on('y') };
    };

    /** Where the element was, or the edge of a parent that is smaller now. Where nothing has moved it, the page laid it out. */
    const stillInside = (point: Point) => (same(point, ZERO) ? point : inside(point));

    const restOf = (point: Point, at: Point): Point => {
      const away = (snap: Point) => Math.hypot(snap.x - point.x, snap.y - point.y);
      const snaps = points();
      return inside(snaps.length ? snaps.reduce((best, snap) => (away(snap) < away(best) ? snap : best)) : at);
    };

    const springFor = (el: HTMLElement): Spring => {
      const given = context.options().spring ?? 'spatial';
      if (typeof given === 'string') return springOf(el, given);
      const { mode, speed } = motionOf(el);
      return { response: mode === 'full' ? given.response * speed : 0, damping: given.damping };
    };

    const go = (to: Point, details: { reason: 'drag' | 'move-key' | 'escape-key' | 'imperative'; event?: Event }, instant = false) => {
      moves++;
      halt();
      const thrown = velocity;
      velocity = ZERO;
      if (!same(to, store.get().position)) change('position', to, details);
      const { position } = store.get();
      const el = element();
      const spring = el && !instant ? springFor(el) : { response: 0, damping: 1 };
      const from = here();
      // `motion-follow` transitions the variables, but not under this attribute.
      store.set({ dragging: false, settling: true });

      let moving = AXES.length;
      const arrive = () => {
        if (--moving) return;
        // The last step has to be in the computed style before the transition is back, or it would run one.
        void el?.offsetWidth;
        store.set({ settling: false });
        context.options().onSettle?.(axisOf() === 'both' ? position : position[axisOf() as Axis]);
      };
      const own = (springs = {} as Partial<Record<Axis, SpringAnimation>>);
      for (const axis of AXES) {
        own[axis] = animateSpring({
          from: from[axis],
          to: position[axis],
          velocity: thrown[axis],
          spring,
          onUpdate: (value) => store.set(axis === 'x' ? { x: value } : { y: value }),
          onRest: arrive,
        });
      }
    };

    /** Ends the drag and says so. The caller sends the element on, unless the handler did. */
    const finish = (canceled: boolean, time = 0) => {
      const at = here();
      const speed = canceled ? ZERO : { x: trackers.x.velocity(time), y: trackers.y.velocity(time) };
      const projected = { x: at.x + projectDistance(speed.x, THROW), y: at.y + projectDistance(speed.y, THROW) };
      const target = canceled ? stillInside(start) : restOf(projected, at);
      const before = moves;
      velocity = speed;
      store.set({ dragging: false, settling: true });
      context.options().onDragEnd?.({ ...at, velocity: speed, canceled, projected, target });
      return moves === before ? target : null;
    };

    const cancel = () => {
      stop();
      pressed = false;
      if (!store.get().dragging) return;
      const target = finish(true);
      if (target) go(target, { reason: 'imperative' });
    };

    /** Watches the element and its parent while the parent is its bounds. */
    let sizes: ResizeObserver | undefined;
    const watchSizes = (el: HTMLElement | null, { bounds }: DragPrimitiveOptions) => {
      const parent = bounds === 'parent' ? el?.parentElement : undefined;
      if (!parent === !sizes) return;
      sizes?.disconnect();
      sizes = undefined;
      if (!el || !parent || typeof ResizeObserver !== 'function') return;
      sizes = new ResizeObserver(() => {
        const { position, dragging, settling } = store.get();
        // A drag comes back in when it ends, and what is hidden has no size.
        if (dragging || !(el.checkVisibility?.() ?? true)) return;
        const to = stillInside(position);
        if (!same(to, position)) go(to, { reason: 'imperative' }, !settling);
      });
      sizes.observe(el);
      sizes.observe(parent);
    };

    context.onOptions((options) => {
      if (options.disabled) cancel();
      watchSizes(element(), options);
    });
    context.onDestroy(() => {
      stop();
      halt();
      sizes?.disconnect();
    });

    /** The place one arrow key away: the next snap point on that side, or one step. */
    const next = (axis: Axis, sign: 1 | -1, large: boolean): Point => {
      const { position } = store.get();
      const other = axis === 'x' ? 'y' : 'x';
      const snaps = points();
      const step = (context.options().step ?? 16) * (large ? LARGE : 1);
      if (!snaps.length) return inside({ ...position, [axis]: position[axis] + sign * step });
      const ahead = snaps.filter((snap) => (snap[axis] - position[axis]) * sign > 0);
      const away = (snap: Point) => Math.abs(snap[axis] - position[axis]) + 2 * Math.abs(snap[other] - position[other]);
      return ahead.length ? inside(ahead.reduce((best, snap) => (away(snap) < away(best) ? snap : best))) : position;
    };

    /** The first or the last place there is, or null where the drag has no end on that side. */
    const end = (el: HTMLElement, side: 0 | 1): Point | null => {
      const snaps = points();
      const single = axisOf();
      if (single !== 'both') snaps.sort((a, b) => a[single] - b[single]);
      if (snaps.length) return inside(snaps.at(side === 0 ? 0 : -1)!);
      const { position } = store.get();
      const ends = AXES.map((axis) => (uses(single, axis) ? rangeOf(el, context.options().bounds, axis)[side] : Infinity));
      if (!ends.some(Number.isFinite)) return null;
      return { x: Number.isFinite(ends[0]) ? ends[0]! : position.x, y: Number.isFinite(ends[1]) ? ends[1]! : position.y };
    };

    /** Whether this press can become a drag. */
    const follows = (down: PointerEvent, el: HTMLElement): boolean => {
      const { disabled, dragging } = store.get();
      if (down.button !== 0 || disabled || dragging || followed.has(down)) return false;
      const edits = (down.target as Element).closest(EDITS);
      return !(edits && edits !== el && el.contains(edits));
    };

    return {
      /** Moves the element, within its bounds. An agent moves it with this too. */
      moveTo(point: DragPoint, options: { instant?: boolean } = {}) {
        const to = inside(pointOf(point, axisOf()));
        stop();
        pressed = false;
        if (store.get().dragging) finish(true);
        anchor = to;
        go(to, { reason: 'imperative' }, options.instant);
      },

      bind(el: HTMLElement) {
        watchSizes(el, context.options());
        return freeTouch(el, (down) => follows(down, el));
      },
      pressed: () => pressed,
      focus() {
        anchor = store.get().position;
      },

      pointerdown(event: PointerEvent, el: HTMLElement) {
        if (!follows(event, el)) return;
        followed.add(event);

        let from = ZERO;
        let origin = ZERO;
        let held: Partial<Record<Axis, readonly [number, number]>> = {};
        let full = true;
        stop();
        pressed = true;
        stop = bindDrag(el, event, {
          threshold: SLOP,
          cancelOnEscape: true,
          onStart: (move) => {
            if (isTaken(event, el) || scrolls(event, move, axisOf(), el)) return (pressed = false);
            halt();
            velocity = ZERO;
            from = here();
            start = store.get().position;
            full = motionOf(el).mode === 'full';
            // Counted from the edge of the slop, so the element does not jump by it.
            origin = {
              x: event.clientX + clamp(move.clientX - event.clientX, -SLOP, SLOP),
              y: event.clientY + clamp(move.clientY - event.clientY, -SLOP, SLOP),
            };
            held = {};
            for (const axis of AXES) {
              trackers[axis].reset();
              if (!uses(axisOf(), axis)) continue;
              // Caught past an edge, it stays where it is, and the band starts there.
              const [min, max] = rangeOf(el, context.options().bounds, axis);
              held[axis] = [Math.min(min, from[axis]), Math.max(max, from[axis])];
              trackers[axis].add(event.timeStamp, from[axis]);
            }
            store.set({ dragging: true, settling: false });
            context.options().onDragStart?.({ ...from, velocity: ZERO });
            return true;
          },
          onMove: ({ x, y, event: move }) => {
            const band = full && (context.options().rubberBand ?? true);
            const along = (axis: Axis, pointer: number) => {
              const range = held[axis];
              if (!range) return 0;
              const wanted = from[axis] + pointer - origin[axis];
              const kept = clamp(wanted, ...range);
              const past = band ? stretch(Math.abs(wanted - kept), Math.max(axis === 'x' ? el.offsetWidth : el.offsetHeight, BAND)) : 0;
              const value = kept + Math.sign(wanted - kept) * past;
              trackers[axis].add(move.timeStamp, value);
              return value;
            };
            const at = { x: along('x', x), y: along('y', y) };
            store.set(at);
            context.options().onDragMove?.({
              ...at,
              velocity: { x: trackers.x.velocity(move.timeStamp), y: trackers.y.velocity(move.timeStamp) },
            });
          },
          onEnd: (up, canceled) => {
            pressed = false;
            if (!store.get().dragging) return;
            const target = finish(canceled, up.timeStamp);
            if (!target) return;
            anchor = target;
            // An axis with nowhere to go stops under the finger. Its speed would only carry it away and
            // back. A throw to a snap point keeps the speed of both, so the curve bends and does not break.
            const at = here();
            if (same(target, at)) velocity = ZERO;
            else if (canceled || !points().length) velocity = { x: target.x === at.x ? 0 : velocity.x, y: target.y === at.y ? 0 : velocity.y };
            go(target, { reason: 'drag', event: up });
          },
        });
      },

      keydown(event: KeyboardEvent, el: HTMLElement) {
        const { disabled, dragging, position } = store.get();
        if (event.target !== el || disabled || dragging || event.ctrlKey || event.metaKey || event.altKey || isComposing(event)) return;
        const take = () => {
          event.preventDefault();
          event.stopPropagation();
        };
        const [axis, sign] = ARROWS[event.key] ?? [];
        if (axis && sign && uses(axisOf(), axis)) {
          take();
          return go(next(axis, sign, event.shiftKey), { reason: 'move-key', event });
        }
        if (event.key === 'Home' || event.key === 'End') {
          const to = end(el, event.key === 'Home' ? 0 : 1);
          if (!to) return;
          take();
          return go(to, { reason: 'move-key', event });
        }
        // Only while there is something to take back, so that Escape closes a dialog around it otherwise.
        const back = stillInside(anchor);
        if (event.key === 'Escape' && !same(back, position)) {
          take();
          go(back, { reason: 'escape-key', event });
        }
      },
    };
  },
  slots: (slot) => ({
    root: slot<object, { x: number; y: number; dragging: boolean; settling: boolean }>({
      role: 'group',
      state: ({ x, y, dragging, settling }) => ({ x, y, dragging, settling }),
      attrs: (state) => ({
        tabindex: state.disabled ? undefined : '0',
        'aria-disabled': state.disabled ? 'true' : undefined,
        'data-disabled': state.disabled ? '' : undefined,
        style: state.disabled
          ? undefined
          : css({ 'touch-action': TOUCH[state.axis], 'user-select': 'none', '-webkit-user-select': 'none' }),
      }),
      live: live((state) => ({
        'data-dragging': state.dragging ? '' : undefined,
        'data-settling': state.settling ? '' : undefined,
        style: css({
          '--motion-x': uses(state.axis, 'x') ? px(state.x) : undefined,
          '--motion-y': uses(state.axis, 'y') ? px(state.y) : undefined,
        }),
      })),
      on: {
        pointerdown: (event, { el, api }) => api.pointerdown(event, el!),
        keydown: (event, { el, api }) => api.keydown(event, el!),
        focus: (_event, { api }) => api.focus(),
        // The browser's own drag of an image or a link would take the pointer.
        dragstart: (event, { api }) => {
          if (api.pressed()) event.preventDefault();
        },
      },
      bind: (el, { api }) => api.bind(el),
    }),
  }),
  agent: { actions: ['moveTo'], shown: (state) => !state.disabled },
});

const DRAG_OPTIONS = new InjectionToken<DragOptions>('t0 drag options');

/**
 * The settings of a `Drag` in `hostDirectives`. A host cannot bind the inputs of its own host
 * directive, so it writes them in `providers`:
 *
 * ```ts
 * @Directive({
 *   selector: '[t0CardStackItem]',
 *   hostDirectives: [Drag],
 *   providers: [provideDrag({ snapPoints: [-600, 0, 600] })],
 * })
 * ```
 */
export function provideDrag(options: DragOptions): Provider {
  return { provide: DRAG_OPTIONS, useValue: options };
}

/**
 * Lets people move an element with a mouse, a finger, a pen or the keyboard. Put it next to
 * `motion-follow`, which draws the two variables it writes, and give it a name:
 *
 * ```html
 * <div t0Drag class="motion-follow" bounds="parent" aria-label="Photo">…</div>
 * ```
 *
 * A release goes to the snap point nearest to where its speed would carry the element. With no snap
 * points it stays where it was let go, within the bounds. A click without a drag still clicks what
 * it hit, and a drag never does.
 *
 * What is inside keeps what it has: a field its text, a slider or a signature pad the pointer it took,
 * and a scroller the finger that moves along its `overflow`. A list that scrolls down has
 * `overflow-x: auto` too, and the browser takes a finger that moves sideways on it. Give such a
 * list `touch-action: pan-y`, and a finger moves the element from there.
 *
 * - `--motion-x` and `--motion-y`: where the element is.
 * - `data-dragging` while the pointer holds it, and `data-settling` while a spring moves it.
 *
 * With focus on the element the arrow keys of its axis go to the next snap point, or move it by
 * `step`, and by ten steps with Shift. Home and End go to the first and the last place, and Escape
 * back to where the drag or the keys began. A screen reader does not pass on those keys in every
 * mode, so also give the page a button that calls `moveTo()`.
 */
@Directive({ selector: '[t0Drag]', exportAs: 't0Drag' })
export class Drag {
  readonly #options = inject(DRAG_OPTIONS, { optional: true, self: true });
  readonly #zone = inject(NgZone);

  readonly axis = input<DragAxis>(this.#options?.axis ?? 'x');
  /** The only places where the element rests. */
  readonly snapPoints = input<readonly DragPoint[]>(this.#options?.snapPoints ?? []);
  /** How far the element may go. `parent` keeps it inside its parent element, also when that changes size. */
  readonly bounds = input<DragBounds | 'parent' | null>(this.#options?.bounds ?? null);
  /** Whether a pull past the bounds stretches, and does not stop at the edge. */
  readonly rubberBand = input(this.#options?.rubberBand ?? true, { transform: booleanAttribute });
  /** The spring of a release. At speed 0 and under reduced motion the element jumps. */
  readonly spring = input<SpringRole | Spring>(this.#options?.spring ?? 'spatial');
  /** How far an arrow key moves the element, in px. */
  readonly step = input(this.#options?.step ?? 16, { transform: numberAttribute });
  readonly dragDisabled = input(false, { transform: booleanAttribute });

  readonly dragStart = output<DragState>();
  readonly dragMove = output<DragState>();
  /** The drag is over. Call `moveTo()` in the handler to send the element elsewhere, at the speed of the release. */
  readonly dragEnd = output<DragEnd>();
  /** The element came to rest: a number, or a point on both axes. */
  readonly settle = output<DragPoint>();

  readonly handle = usePrimitive(drag, () => ({
    axis: this.axis(),
    snapPoints: this.snapPoints(),
    bounds: this.bounds(),
    rubberBand: this.rubberBand(),
    spring: this.spring(),
    step: this.step(),
    disabled: this.dragDisabled(),
    onDragStart: (state) => this.dragStart.emit(state),
    onDragMove: (state) => this.dragMove.emit(state),
    onDragEnd: (end) => this.dragEnd.emit(end),
    onSettle: (point) => this.settle.emit(point),
  }));
  /** `x`, `y`, `dragging` and `settling`, on each frame. A template that reads it renders on each frame. */
  readonly state = usePart(this.handle, 'root').state;

  /** Moves the element within its bounds, with the spring or at once. It ends a drag under way. */
  moveTo(point: DragPoint, options?: { instant?: boolean }): void {
    this.#zone.runOutsideAngular(() => this.handle.api.moveTo(point, options));
  }
}

// Hold ---------------------------------------------------------------------------------------------

interface HoldOptions {
  duration?: number | null;
  disabled?: boolean;
  haptics?: boolean;
  onHoldProgress?: (progress: number) => void;
  onHoldComplete?: () => void;
  onHoldCancel?: () => void;
}

/** What `--motion-hold-duration` is, for a page that has no motion.css. */
const HOLD = 800;
/** The least a hold takes, in ms. A hold is there to prevent a mistake, so the speed cannot take it away. */
const LEAST_HOLD = 400;
/** How far off the button, in px, a pointer that slides away cancels the hold. A thumb rolls, and may leave the edge a little. */
const OFF = 24;
/** How long the phone shakes when a hold is complete, in ms. */
const BUZZ = 12;

/** A CSS time in milliseconds, or `fallback` for anything else. */
function timeOf(el: Element, name: string, fallback: number): number {
  const [, value, unit] = /^([\d.]+)(m?s)$/.exec(getComputedStyle(el).getPropertyValue(name).trim()) ?? [];
  return value ? Number(value) * (unit === 's' ? 1000 : 1) : fallback;
}

/** Keeps the click of a pointer that is still down from `el`, where it was canceled and may yet be let go. */
function dropClick(el: HTMLElement, pointerId: number): void {
  const over = new AbortController();
  const options = { capture: true, signal: over.signal };
  const doc = el.ownerDocument;
  el.addEventListener(
    'click',
    (event) => {
      event.preventDefault();
      event.stopImmediatePropagation();
    },
    options,
  );
  // The click comes after `pointerup`, and before the next press.
  const up = (event: PointerEvent) => event.pointerId === pointerId && setTimeout(() => over.abort());
  for (const type of ['pointerup', 'pointercancel'] as const) doc.addEventListener(type, up, options);
}

export const hold = definePrimitive({
  name: 'hold',
  options: {
    duration: 'number',
    disabled: 'boolean',
    haptics: 'boolean',
    onHoldProgress: 'callback',
    onHoldComplete: 'callback',
    onHoldCancel: 'callback',
  },
  state: (options: HoldOptions) => ({ progress: 0, disabled: options.disabled ?? false }),
  live: ['progress'],
  sync: (options) => ({ disabled: options.disabled ?? false }),
  api: (context) => {
    const { store } = context;
    let frame = 0;
    let rewind: SpringAnimation | undefined;

    const show = (progress: number) => {
      if (progress === store.get().progress) return;
      store.set({ progress });
      context.options().onHoldProgress?.(progress);
    };
    const halt = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      rewind?.stop();
      rewind = undefined;
    };
    /** Fills what is left over `ms`. Without frames it stays where it is until the hold is complete. */
    const fill = (ms: number) => {
      halt();
      if (typeof requestAnimationFrame !== 'function') return;
      const from = store.get().progress;
      const began = performance.now();
      const tick = (now: number) => {
        const t = clamp((now - began) / ms, 0, 1);
        if (t < 1) frame = requestAnimationFrame(tick);
        show(from + (1 - from) * t);
      };
      frame = requestAnimationFrame(tick);
    };
    /** Lets the fill go back. The next press goes on from where it is by then. */
    const empty = (el: HTMLElement) => {
      halt();
      rewind = animateSpring({ from: store.get().progress, to: 0, spring: springOf(el, 'morph'), onUpdate: (value) => show(Math.max(0, value)) });
    };
    context.onDestroy(halt);

    const off = (el: HTMLElement) => store.get().disabled || el.matches(':disabled, [aria-disabled="true"]');
    const durationOf = (el: HTMLElement) =>
      Math.max(LEAST_HOLD, (context.options().duration ?? timeOf(el, '--motion-hold-duration', HOLD)) * motionOf(el).speed);

    return {
      /** Does what a full hold does. An agent has no way to hold, so it calls this. */
      confirm() {
        const el = context.element('root') as HTMLElement | null;
        if (el && off(el)) throw new Error('This button is disabled, so it cannot be confirmed.');
        context.options().onHoldComplete?.();
      },

      bind(el: HTMLElement) {
        let pressing = false;
        let delay = 0;
        let unbind = () => {};
        const listeners = new AbortController();
        /** What ends with the press. */
        let press = new AbortController();

        // A press goes on from the fill that is left, so it takes a part of the time. No press takes
        // less than `LEAST_HOLD`, or a click on an almost full button would be a hold. The level may
        // have changed since the last press too, and `bindHold` takes its delay up front.
        const wanted = () => Math.max(LEAST_HOLD, durationOf(el) * (1 - store.get().progress));

        const end = (held: boolean) => {
          pressing = false;
          press.abort();
          empty(el);
          if (!held) context.options().onHoldCancel?.();
        };

        /** Cancels a press that slides well off the button. `bindHold` measures from the point of the press, which says little on a wide button. */
        const watch = (down: PointerEvent) => {
          const { signal } = press;
          el.ownerDocument.addEventListener(
            'pointermove',
            (move) => {
              if (move.pointerId !== down.pointerId || el.hasAttribute('data-held')) return;
              const box = el.getBoundingClientRect();
              const away = Math.max(box.left - move.clientX, move.clientX - box.right, box.top - move.clientY, move.clientY - box.bottom);
              if (away <= OFF) return;
              unbind();
              delay = 0;
              dropClick(el, down.pointerId);
              end(false);
              follow();
            },
            { signal },
          );
        };

        const follow = () => {
          if (pressing || delay === wanted()) return;
          unbind();
          delay = wanted();
          unbind = bindHold(el, {
            delay,
            tolerance: Infinity,
            disabled: () => off(el),
            onPress: ({ event }) => {
              pressing = true;
              press = new AbortController();
              fill(delay);
              if (event.type === 'pointerdown') watch(event as PointerEvent);
            },
            onHold: ({ input }) => {
              halt();
              show(1);
              // Safari has no vibration, and a mouse has nothing that shakes.
              if (input === 'touch' && context.options().haptics) navigator.vibrate?.(BUZZ);
              context.options().onHoldComplete?.();
            },
            onEnd: ({ held }) => end(held),
          });
        };
        follow();
        for (const type of ['pointerdown', 'keydown'] as const) {
          el.addEventListener(type, follow, { capture: true, signal: listeners.signal });
        }
        return () => {
          listeners.abort();
          press.abort();
          unbind();
          halt();
        };
      },
    };
  },
  slots: (slot) => ({
    root: slot<object, { progress: number }>({
      role: 'button',
      focus: 'native',
      press: { none: 'A short press is a click, and the page answers it.' },
      state: ({ progress }) => ({ progress }),
      attrs: (state) => ({
        type: 'button',
        'aria-disabled': state.disabled ? 'true' : undefined,
        'data-disabled': state.disabled ? '' : undefined,
      }),
      live: live((state) => ({ style: css({ '--motion-progress': String(Math.round(state.progress * 10_000) / 10_000) }) })),
      bind: (el, { api }) => api.bind(el),
    }),
  }),
  agent: { actions: ['confirm'], shown: (state) => !state.disabled },
});

/**
 * A button that acts after it is held, with a pointer or with Space or Enter:
 *
 * ```html
 * <button t0Hold (holdComplete)="remove()" (click)="hint.set(true)">Hold to delete</button>
 * ```
 *
 * The hold takes `duration`, or `--motion-hold-duration`, times the motion speed, and never less
 * than 400ms. Letting go early, sliding well off the button, Escape and losing focus cancel it. The
 * fill then goes back on a spring, and a new press goes on from what is left of it. That press takes
 * the rest of the time, and 400ms at least too.
 *
 * - `--motion-progress`: 0 to 1. It fills while the button is held and goes back after.
 * - `data-holding` while it is pressed, and `data-held` once the hold is complete.
 *
 * A short press is a plain click, and so is every press of a person who cannot hold a button down,
 * as with switch or voice control. So answer `(click)` with another way to confirm. The name of the
 * button has to say that it is held. Where the action cannot be undone, write
 * `data-agent-confirm="Deletes the project"`, so that an agent asks the person first.
 */
@Directive({ selector: '[t0Hold]', exportAs: 't0Hold' })
export class Hold {
  /** In milliseconds, at speed 1. `null` takes `--motion-hold-duration`. */
  readonly duration = input<number | null>(null);
  readonly holdDisabled = input(false, { transform: booleanAttribute });
  /** A short vibration when a hold by touch is complete, on a device that can. */
  readonly haptics = input(false, { transform: booleanAttribute });

  /** From 0 to 1, on each frame of the hold and of its way back. */
  readonly holdProgress = output<number>();
  readonly holdComplete = output<void>();
  /** The press ended before the hold was complete. */
  readonly holdCancel = output<void>();

  readonly handle = usePrimitive(hold, () => ({
    duration: this.duration(),
    disabled: this.holdDisabled(),
    haptics: this.haptics(),
    onHoldProgress: (progress) => this.holdProgress.emit(progress),
    onHoldComplete: () => this.holdComplete.emit(),
    onHoldCancel: () => this.holdCancel.emit(),
  }));
  /** `progress`, on each frame. A template that reads it renders on each frame. */
  readonly state = usePart(this.handle, 'root').state;
}

// Scrub --------------------------------------------------------------------------------------------

export type ScrubReason = 'scrub' | 'step-key' | 'imperative';
/** What `(beforeValueChange)` emits: the value about to be set, why, and `cancel()` to keep the current one. */
export type ScrubValueChange = ChangeDetails<ScrubReason> & { value: number };

interface ScrubOptions {
  value?: number;
  defaultValue?: number;
  min?: number;
  max?: number;
  step?: number;
  pixelsPerStep?: number;
  disabled?: boolean;
  onValueChange?: (value: number, details: ChangeDetails<ScrubReason>) => void;
  onValueCommit?: (value: number, details: CommitDetails<ScrubReason>) => void;
}

const boundsOf = ({ min = 0, max = 100 }: ScrubOptions) => ({ min, max });

export const scrub = definePrimitive({
  name: 'scrub',
  options: {
    value: 'number',
    defaultValue: 'number',
    min: 'number',
    max: 'number',
    step: 'number',
    pixelsPerStep: 'number',
    disabled: 'boolean',
    onValueChange: 'callback',
    onValueCommit: 'callback',
  },
  state: (options: ScrubOptions) => ({
    value: options.value ?? options.defaultValue ?? clamp(0, boundsOf(options).min, boundsOf(options).max),
    scrubbing: false,
    disabled: options.disabled ?? false,
    ...boundsOf(options),
  }),
  commits: ['value'],
  sync: (options) => ({
    ...(options.value === undefined ? {} : { value: options.value }),
    disabled: options.disabled ?? false,
    ...boundsOf(options),
  }),
  api: (context) => {
    const { store } = context;
    const change = createChange(context);
    const commit = createCommit(context);
    let stop = () => {};
    /** Ends a scrub under way and puts the value back, as Escape does. */
    let cancel = () => {};
    context.onOptions((options) => {
      if (options.disabled) cancel();
    });
    context.onDestroy(() => stop());

    const range = (): NumberRange => ({ ...boundsOf(context.options()), step: context.options().step ?? 1 });
    /** Whether this press can become a scrub. */
    const follows = (down: PointerEvent) => down.button === 0 && !store.get().disabled && !store.get().scrubbing && !followed.has(down);

    return {
      bind(el: HTMLElement) {
        const unbind = [freeTouch(el, follows), keepLockedDrag(el)];
        return () => unbind.forEach((off) => off());
      },

      setValue(value: number) {
        if (!Number.isFinite(value)) throw new Error(`setValue takes a number, not ${JSON.stringify(value)}.`);
        const to = scrubTo(value, range()).value;
        if (change('value', to, { reason: 'imperative' })) commit('value', to, { reason: 'imperative' });
      },

      pointerdown(event: PointerEvent, el: HTMLElement) {
        if (!follows(event)) return;
        followed.add(event);
        const start = store.get().value;
        const forward = isRTL(el) ? -1 : 1;
        /** A value a parent controls comes back with its next render, so the last one asked for is kept here. */
        let last = start;
        const ask = (value: number, cause: PointerEvent) => {
          if (change('value', value, { reason: 'scrub', event: cause }) || value === store.get().value) last = value;
        };
        // Between two steps, so a slow scrub adds up.
        let exact = start;
        const end = (up: PointerEvent, canceled: boolean) => {
          cancel = () => {};
          if (!store.get().scrubbing) return;
          store.set({ scrubbing: false });
          if (canceled && last !== start) ask(start, up);
          else if (last !== start) commit('value', last, { reason: 'scrub', event: up });
        };
        stop();
        let latest = event;
        cancel = () => {
          stop();
          end(latest, true);
        };
        stop = bindDrag(el, event, {
          threshold: dragThreshold,
          lock: true,
          cancelOnEscape: true,
          onStart: (move) => {
            if (isTaken(event, el) || scrolls(event, move, 'x', el)) return false;
            store.set({ scrubbing: true });
            return true;
          },
          onMove: ({ movementX, event: move }) => {
            latest = move;
            const { min, max, step } = range();
            const size = step * (move.shiftKey ? LARGE : 1);
            exact = clamp(exact + (forward * movementX * size) / (context.options().pixelsPerStep ?? 2), min, max);
            ask(scrubTo(exact, range()).value, move);
          },
          onEnd: end,
        });
      },

      keydown(event: KeyboardEvent, el: HTMLElement) {
        const { disabled, scrubbing, value } = store.get();
        if (event.target !== el || disabled || scrubbing || event.ctrlKey || event.metaKey) return;
        const move = stepFromKey(event, { dir: isRTL(el) ? 'rtl' : 'ltr' });
        if (!move || (move.bound && !Number.isFinite(range()[move.bound]))) return;
        event.preventDefault();
        const to = stepBy(value, move, range());
        if (change('value', to, { reason: 'step-key', event })) commit('value', to, { reason: 'step-key', event });
      },
    };
  },
  slots: (slot) => ({
    root: slot<object, { value: number; scrubbing: boolean }>({
      role: 'slider',
      focus: 'tab-stop',
      keys: ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'],
      state: ({ value, scrubbing }) => ({ value, scrubbing }),
      attrs: (state) => ({
        tabindex: state.disabled ? undefined : '0',
        'aria-valuenow': String(state.value),
        'aria-valuemin': Number.isFinite(state.min) ? String(state.min) : undefined,
        'aria-valuemax': Number.isFinite(state.max) ? String(state.max) : undefined,
        'aria-disabled': state.disabled ? 'true' : undefined,
        'data-disabled': state.disabled ? '' : undefined,
        'data-scrubbing': state.scrubbing ? '' : undefined,
        style: state.disabled
          ? undefined
          : css({ 'touch-action': 'pan-y pinch-zoom', 'user-select': 'none', '-webkit-user-select': 'none' }),
      }),
      on: {
        pointerdown: (event, { el, api }) => api.pointerdown(event, el!),
        keydown: (event, { el, api }) => api.keydown(event, el!),
      },
      bind: (el, { api }) => api.bind(el),
    }),
  }),
  agent: { actions: ['setValue'], shown: (state) => !state.disabled },
});

/**
 * Changes a number as the pointer moves sideways over the element, as the label of a field does in
 * a design tool. A mouse is locked while it scrubs, where the browser allows it, so it never meets
 * the edge of the screen. The element is a slider, so give it a name, which its text is not:
 *
 * ```html
 * <span t0Scrub [(value)]="opacity" aria-label="Opacity" class="cursor-ew-resize">Opacity</span>
 * ```
 *
 * The arrow keys change the value by `step`, Page Up, Page Down and Shift with an arrow by ten
 * steps, and Home and End go to the ends. Escape during a scrub puts the value back. The element
 * has `data-scrubbing` while the pointer scrubs.
 *
 * For a number people also type, use a number input of ui-sdk, which has a scrub area of its own.
 */
@Directive({ selector: '[t0Scrub]', exportAs: 't0Scrub' })
export class Scrub {
  readonly value = input<number>();
  readonly defaultValue = input<number>();
  readonly min = input(0, { transform: numberAttribute });
  readonly max = input(100, { transform: numberAttribute });
  readonly step = input(1, { transform: numberAttribute });
  /** How far the pointer moves for one step, in px. */
  readonly pixelsPerStep = input(2, { transform: numberAttribute });
  readonly scrubDisabled = input(false, { transform: booleanAttribute });

  readonly beforeValueChange = output<ScrubValueChange>();
  readonly valueChange = output<number>();
  /** The value once the pointer lets go, and after each key. */
  readonly valueCommit = output<number>();

  readonly handle = usePrimitive(scrub, () => ({
    value: this.value(),
    defaultValue: this.defaultValue(),
    min: this.min(),
    max: this.max(),
    step: this.step(),
    pixelsPerStep: this.pixelsPerStep(),
    disabled: this.scrubDisabled(),
    onValueChange: (value, details) => {
      this.beforeValueChange.emit({ ...details, value });
      if (!details.canceled) this.valueChange.emit(value);
    },
    onValueCommit: (value) => this.valueCommit.emit(value),
  }));
  readonly state = usePart(this.handle, 'root').state;
}
