import { isPlatformServer } from '@angular/common';
import {
  DestroyRef,
  Directive,
  ElementRef,
  PLATFORM_ID,
  afterRenderEffect,
  booleanAttribute,
  inject,
  input,
  linkedSignal,
  output,
  untracked,
  type Signal,
} from '@angular/core';
import { animateIn, animateOut } from '@ui-sdk/core';

import { motionOf } from '@/lib/motion-policy';

// Enter and exit for plain content. A ui-sdk popup already gets `data-starting-style` as it enters
// and `data-ending-style` as it leaves, so do not put this on one. `animateIn` and `animateOut` of
// ui-sdk write the same two attributes here, so `motion-presence` draws both the same way.

/** The present state of each `t0Presence` element, for a leaving one to find a neighbor that stays. */
const presences = new WeakMap<Element, Signal<boolean>>();

const CONTROLS = 'a[href], button, input:not([type="hidden"]), select, textarea, summary, iframe, [contenteditable], [tabindex]';

/**
 * Plays the enter and the exit of its element. Put it next to `motion-presence` and the motion to
 * draw, such as `motion-fade` or `motion-zoom`.
 *
 * Angular removes an `@if` block in the render that turns its condition false, which leaves no time
 * for an exit. So the block follows a second signal, which turns on with the condition and off with
 * `exited`:
 *
 * ```ts
 * readonly open = signal(false);
 * readonly shown = linkedSignal<boolean, boolean>({
 *   source: this.open,
 *   computation: (open, previous) => open || (previous?.value ?? false),
 * });
 * ```
 * ```html
 * @if (shown()) {
 *   <p class="motion-presence motion-fade" [t0Presence]="open()" (exited)="shown.set(false)">Saved</p>
 * }
 * ```
 *
 * `[hidden]="!shown()"` in place of the `@if` keeps the element. For a list, see `presenceList`.
 *
 * A leaving element is `inert`. If it holds focus, focus moves first: to the same control of the
 * next sibling that has `t0Presence` and stays, else of the one before, else to the parent element.
 * So in a list the directive goes on the row itself. Focus that a handler already moved stays there.
 */
@Directive({ selector: '[t0Presence]' })
export class Presence {
  /** Whether the element is here to stay. False plays the exit, and true again turns it back. */
  readonly present = input(true, { alias: 't0Presence', transform: booleanAttribute });
  /** Whether an element that is created present plays its enter. Turn it off for what a page opens with. */
  readonly presenceEnter = input(true, { transform: booleanAttribute });
  /**
   * The exit has finished, so the owner can remove or hide the element. An element that is still
   * here two frames later returns to its resting look. One created not present emits at once.
   */
  readonly exited = output<void>();

  constructor() {
    if (isPlatformServer(inject(PLATFORM_ID))) return;
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    let was: boolean | undefined;
    let stop = () => {};
    let leaving = false;
    const left = () => {
      leaving = false;
      this.exited.emit();
    };

    const change = (present: boolean) => {
      if (present === was) return;
      const created = was === undefined;
      was = present;
      stop();
      stop = () => {};
      if (created && !present) return left();
      if (created && !this.presenceEnter()) return;
      // The exit is off the element, so its transitions run back from where they are. The first
      // frame of an enter would make them jump.
      if (present && leaving) {
        leaving = false;
        return;
      }
      if (!present) moveFocusOut(element);
      // `animateOut` waits for what runs, so a transition that ignores the motion tokens would hold
      // the element at speed 0. Both count frames, so without frames there is no motion either.
      if (motionOf(element).mode === 'instant' || typeof requestAnimationFrame !== 'function') {
        if (!present) left();
        return;
      }
      leaving = !present;
      stop = present ? animateIn(element) : animateOut(element, left);
    };

    presences.set(element, this.present);
    // After the render the element is in the document, and no frame of it has been drawn yet.
    afterRenderEffect({
      mixedReadWrite: () => {
        const present = this.present();
        untracked(() => change(present));
      },
    });
    inject(DestroyRef).onDestroy(() => stop());
  }
}

/** Moves focus out of a leaving element, if it holds it, to the nearest place that stays. */
function moveFocusOut(leaving: HTMLElement): void {
  const root = leaving.getRootNode() as Document | ShadowRoot;
  const active = root.activeElement;
  if (!active || !leaving.contains(active)) return;
  const takes = (element: HTMLElement) => {
    element.focus({ preventScroll: true });
    return root.activeElement === element;
  };
  const takesItself = (element: HTMLElement) => {
    if (takes(element)) return true;
    if (element.hasAttribute('tabindex')) return false;
    element.setAttribute('tabindex', '-1');
    element.addEventListener('blur', () => element.removeAttribute('tabindex'), { once: true });
    if (takes(element)) return true;
    element.removeAttribute('tabindex');
    return false;
  };

  // The same control of the neighbor, so a second press of Enter on "Remove" removes the next row.
  const place = controls(leaving).indexOf(active as HTMLElement);
  for (const step of ['nextElementSibling', 'previousElementSibling'] as const) {
    for (let sibling = leaving[step] as HTMLElement | null; sibling; sibling = sibling[step] as HTMLElement | null) {
      if (!presences.get(sibling)?.()) continue;
      const inside = place < 0 ? [] : controls(sibling);
      const nearest = inside[Math.min(place, inside.length - 1)];
      if ((nearest && takes(nearest)) || inside.some(takes) || takesItself(sibling)) return;
    }
  }
  if (leaving.parentElement) takesItself(leaving.parentElement);
}

const controls = (element: HTMLElement) => [...element.querySelectorAll<HTMLElement>(CONTROLS)];

/** One row of `presenceList`. */
export interface PresenceItem<T> {
  readonly item: T;
  /** False once the list no longer holds the item. Bind it to `t0Presence`. */
  readonly present: boolean;
  /** Whether the item came after the list was first read. Bind it to `presenceEnter`. */
  readonly added: boolean;
  /** Drops the row once its exit is over. Does nothing while the item is in the list. */
  done(): void;
}

const START = Symbol('start');

/**
 * The items of a list and the ones that are leaving it, each in its place until `done()`:
 *
 * ```ts
 * readonly rows = presenceList(this.tasks, (task) => task.id);
 * ```
 * ```html
 * @for (row of rows(); track row.item.id) {
 *   <li class="motion-presence motion-fade" [t0Presence]="row.present" [presenceEnter]="row.added" (exited)="row.done()">
 *     {{ row.item.name }}
 *   </li>
 * }
 * ```
 *
 * Track the same key, so an item that returns before its exit is over keeps its element. A leaving
 * row stays behind the row it followed, wherever that one moves, and holds the last value of its item.
 */
export function presenceList<T>(items: Signal<readonly T[]>, key: (item: T) => unknown): Signal<readonly PresenceItem<T>[]> {
  const done = (gone: unknown) =>
    rows.update((list) => {
      const left = list.filter((row) => row.present || key(row.item) !== gone);
      return left.length === list.length ? list : left;
    });

  const rows = linkedSignal<readonly T[], readonly PresenceItem<T>[]>({
    source: items,
    computation: (list, previous) => {
      const before = new Map(previous?.value.map((row) => [key(row.item), row]));
      const keys = new Set(list.map(key));

      // The leaving rows, by the key of the row that stays in front of them.
      const leaving = new Map<unknown, PresenceItem<T>[]>();
      let front: unknown = START;
      for (const [id, row] of before) {
        if (keys.has(id)) front = id;
        else leaving.set(front, [...(leaving.get(front) ?? []), row.present ? { ...row, present: false } : row]);
      }

      return [
        ...(leaving.get(START) ?? []),
        ...list.flatMap((item) => {
          const id = key(item);
          const row = before.get(id);
          const next = row?.present && row.item === item ? row : { item, present: true, added: row?.added ?? !!previous, done: row?.done ?? (() => done(id)) };
          return [next, ...(leaving.get(id) ?? [])];
        }),
      ];
    },
  });
  return rows.asReadonly();
}
