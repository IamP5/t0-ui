import { isPlatformServer } from '@angular/common';
import {
  DOCUMENT,
  DestroyRef,
  ElementRef,
  PLATFORM_ID,
  afterNextRender,
  inject,
  signal,
  type Signal,
} from '@angular/core';

// The motion policy for code that animates in a script. CSS reads the same three variables, which
// motion.css sets from the motion level, `data-motion` and the system's reduced motion setting.
// This file is not named `motion`, because the registry item `motion` is that stylesheet.

/**
 * What a script animation may do.
 * - `full`: move.
 * - `still`: reduced motion. Change opacity and color, and put a position or a size in place at once.
 * - `instant`: the speed is 0. Change everything at once.
 */
export type MotionMode = 'full' | 'still' | 'instant';

export interface MotionState {
  readonly mode: MotionMode;
  /** `--motion-speed`. Multiply every duration by it. */
  readonly speed: number;
  /** `--motion-intensity`. Multiply a distance, a change of scale and a blur by it. */
  readonly intensity: number;
  /** `--motion-movement`: 0 under reduced motion, else 1. */
  readonly movement: number;
}

/**
 * The event that tells `injectMotion` the motion settings changed. The browser has no event for a
 * changed attribute or variable, so whoever changes `data-motion` or `--motion-speed` dispatches
 * this one on the root once the change is in the DOM:
 *
 * ```ts
 * document.documentElement.setAttribute('data-motion', 'subtle');
 * document.documentElement.dispatchEvent(new Event('t0-motion-change'));
 * ```
 *
 * A change of the system's reduced motion setting needs no event.
 */
export const MOTION_CHANGE = 't0-motion-change';

const REDUCED_QUERY = '(prefers-reduced-motion: reduce)';
const SERVER: MotionState = Object.freeze({ mode: 'instant', speed: 0, intensity: 0, movement: 0 });

// Angular sets it to a constant in each bundle, the unit tests included, so no test can stub it.
const onServer = () => typeof ngServerMode !== 'undefined' && !!ngServerMode;

/**
 * The element whose computed style holds the motion settings of `el`. An element outside the
 * document has no computed style, so the root stands in for it. The host of a directive on an
 * `<ng-container>` is a comment, which has no style either, so its parent does.
 */
export function styledElement(el: Element): Element {
  const element = el.nodeType === 1 ? el : el.parentElement;
  return element?.isConnected ? element : el.ownerDocument.documentElement;
}

/**
 * The motion settings that apply to `el`, read from the computed style of `styledElement(el)`. Read
 * it when a motion starts, not on each frame: it makes the browser bring the styles up to date. A
 * variable that nothing sets counts as 1. On the server it is `instant`.
 */
export function motionOf(el: Element): MotionState {
  const view = el.ownerDocument.defaultView;
  if (onServer() || !view?.getComputedStyle) return SERVER;
  const style = view.getComputedStyle(styledElement(el));
  const read = (name: string) => {
    const value = parseFloat(style.getPropertyValue(name));
    return Number.isNaN(value) ? 1 : value;
  };
  const speed = read('--motion-speed');
  const movement = read('--motion-movement');
  return {
    mode: speed <= 0 ? 'instant' : movement <= 0 ? 'still' : 'full',
    speed,
    intensity: read('--motion-intensity'),
    movement,
  };
}

const same = (a: MotionState, b: MotionState) =>
  a.speed === b.speed && a.intensity === b.intensity && a.movement === b.movement && a.mode === b.mode;

/**
 * `motionOf` the host element as a signal. Call it in the injection context of a directive or a
 * component. It is read again when the host is in the document, when the system's reduced motion
 * setting changes, and on `MOTION_CHANGE`. Until the first render it holds the settings of the root.
 */
export function injectMotion(): Signal<MotionState> {
  if (isPlatformServer(inject(PLATFORM_ID))) return signal(SERVER).asReadonly();
  const host: Element = inject<ElementRef<Element>>(ElementRef).nativeElement;
  const document = inject(DOCUMENT);
  const root = document.documentElement;
  const query = document.defaultView?.matchMedia?.(REDUCED_QUERY);
  const motion = signal(motionOf(host), { equal: same });
  const refresh = () => motion.set(motionOf(host));

  afterNextRender({ read: refresh });
  query?.addEventListener('change', refresh);
  root.addEventListener(MOTION_CHANGE, refresh);
  inject(DestroyRef).onDestroy(() => {
    query?.removeEventListener('change', refresh);
    root.removeEventListener(MOTION_CHANGE, refresh);
  });
  return motion.asReadonly();
}

export type MotionFeature = 'linear' | 'sibling-index' | 'interpolate-size' | 'scroll-timeline' | 'view-transition';

// The declarations motion.css tests with `@supports`, so a script and the stylesheet agree.
const DECLARATIONS: Readonly<Record<Exclude<MotionFeature, 'view-transition'>, readonly [property: string, value: string]>> = {
  linear: ['transition-timing-function', 'linear(0, 1)'],
  'sibling-index': ['z-index', 'sibling-index()'],
  'interpolate-size': ['interpolate-size', 'allow-keywords'],
  'scroll-timeline': ['animation-timeline', 'scroll()'],
};

/**
 * Whether the browser has a feature that a motion has a fallback for. False on the server. It asks
 * `CSS.supports` and `document.startViewTransition` on every call, so a test stubs those.
 */
export function supports(feature: MotionFeature): boolean {
  if (onServer()) return false;
  if (feature === 'view-transition') {
    return typeof document !== 'undefined' && typeof document.startViewTransition === 'function';
  }
  return typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports(...DECLARATIONS[feature]);
}
