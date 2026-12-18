import { Component, Directive, NgZone, booleanAttribute, computed, inject, input, output } from '@angular/core';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { createVelocityTracker, rubberBand } from '@ui-sdk/angular/gesture';
import { usePart, usePrimitive } from '@ui-sdk/angular/primitive';
import {
  createChange,
  createFocusRecovery,
  createSwipeActions,
  css,
  definePrimitive,
  isRTL,
  live,
  type ChangeDetails,
  type SwipeDraft,
  type SwipeOpen,
} from '@ui-sdk/core';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'clsx';
import { motionOf } from '@/lib/motion-policy';
import { animateSpring, springOf, type SpringAnimation } from '@/lib/spring';
import { cn, override } from '@/lib/utils';

/** The edge of the row the actions sit at. In left to right text `start` is the left one, and shows when the row slides right. */
export type SwipeActionsSide = 'start' | 'end';
export type SwipeActionsOpenChangeReason =
  | 'swipe'
  /** An arrow key. */
  | 'list-navigation'
  | 'escape-key'
  /** An action was pressed, or a full swipe ran it. */
  | 'item-press'
  /** A press outside the actions: on the content of the row, or anywhere else on the page. */
  | 'outside-press'
  | 'imperative';
/** What `(beforeOpenChange)` emits: the side that is about to show, or `null`, and why. `cancel()` refuses it. */
export type SwipeActionsOpenChange = ChangeDetails<SwipeActionsOpenChangeReason> & { open: SwipeActionsSide | null };

interface SwipeActionsOptions {
  open?: SwipeActionsSide | null;
  defaultOpen?: SwipeActionsSide | null;
  disabled?: boolean;
  haptics?: boolean;
  onOpenChange?: (open: SwipeActionsSide | null, details: ChangeDetails<SwipeActionsOpenChangeReason>) => void;
}

interface SwipeActionsStore {
  open: SwipeActionsSide | null;
  /** Where the pointer has the content, and whether letting go would run the action of a full swipe. */
  swiping: SwipeDraft | null;
  /** Where the content is while no pointer moves it and it is not at rest, in px. */
  glide: number | null;
  /** The side the row moved to last. The actions of the other one are hidden, as a long swipe would uncover them too. */
  facing: SwipeActionsSide | null;
  disabled: boolean;
  /** Counts the times the actions were measured at rest, so the content is drawn again in its place. */
  placed: number;
  /** The side whose action was pressed. The row stays as it is until the page has drawn what that did. */
  running: SwipeActionsSide | null;
  /** A full swipe ran its action. The content goes on to the edge it was on its way to, and waits there for the row to close or to leave. */
  through: boolean;
}

export interface SwipeActionsState {
  /** The side whose actions show, or `null`. */
  open: SwipeActionsSide | null;
  disabled: boolean;
}

// `createSwipeActions` keeps all rows of a list in one state. Here each row is a part of its own, so
// an agent finds it by its name, and its state has one key.
const ROW = 'row';
interface RowState {
  open: SwipeOpen | null;
  swiping: SwipeDraft | null;
}

const SIDES = ['start', 'end'] as const;
/** How far across the row a full swipe goes, as a part of its width. */
const FULL = 0.6;
/** The least it goes past the actions, in px, so a swipe that shows wide actions does not run one. */
const PAST = 48;
/** How far a swipe comes back from there, in px, before it no longer runs the action. A finger that trembles on the line changes nothing. */
const SLACK = 20;
/** The speed of a flick, in px per millisecond. */
const FLICK = 0.9;
/** How far ahead a release looks, in ms: the row goes to the place that is nearest to where it would be by then. */
const AHEAD = 100;
/** How long the phone shakes when the action is armed, in ms. */
const BUZZ = 8;
const FULL_ACTION = '[data-full-swipe]:not(:disabled, [data-disabled])';
/** A press on one of these inside the row edits text, opens a list or is in a popup, so it starts no swipe. */
const NO_SWIPE = 'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [popover]';

/** Closes the row that is open on a page. ui-sdk closes it on a press elsewhere. Keys, calls and agents do not press. */
const openRows = new WeakMap<Document, () => void>();

export const swipeActions = definePrimitive({
  name: 'swipe-actions',
  options: { open: 'string', defaultOpen: 'string', disabled: 'boolean', haptics: 'boolean', onOpenChange: 'callback' },
  controlled: ['open'],
  state: (options: SwipeActionsOptions): SwipeActionsStore => {
    const open = options.open ?? (options.disabled ? null : options.defaultOpen) ?? null;
    return { open, swiping: null, glide: null, facing: open, disabled: options.disabled ?? false, placed: 0, running: null, through: false };
  },
  live: ['swiping', 'glide', 'facing', 'placed', 'running', 'through'],
  sync: (options) => ({
    ...(options.open === undefined ? {} : { open: options.open }),
    disabled: options.disabled ?? false,
  }),
  api: (context) => {
    const { store } = context;
    const change = createChange(context);
    const root = () => context.element('root') as HTMLElement | undefined;
    const group = (side: SwipeActionsSide) => context.element('group', side) as HTMLElement | undefined;
    const widthOf = (el: HTMLElement | undefined) => el?.getBoundingClientRect().width ?? 0;
    const fullAction = (side: SwipeActionsSide) => group(side)?.querySelector<HTMLElement>(FULL_ACTION) ?? null;
    const rowState = ({ open, swiping, glide }: SwipeActionsStore): RowState => ({
      open: open && { key: ROW, side: open },
      swiping: swiping ?? (glide === null ? null : { key: ROW, x: glide, full: false }),
    });
    const sideOf = (x: number): SwipeActionsSide => (x > 0 !== isRTL(root()!) ? 'start' : 'end');
    /** Where the content rests while this side is open. */
    const restOf = (side: SwipeActionsSide | null): number => {
      const width = side ? widthOf(group(side)) : 0;
      return width && side !== sideOf(1) ? -width : width;
    };
    /** Where the content is drawn. */
    const here = (): number => {
      const { open, swiping, glide } = store.get();
      return swiping?.x ?? glide ?? restOf(open);
    };

    // The actions share what the content has uncovered. Their group keeps the width it has at rest,
    // because ui-sdk opens the row as far as that, and a margin on the inner edge, below 0 past that
    // width, gives them the rest of the room or takes it away. The width of each at rest is where its
    // share starts from.
    let shared: { readonly widths: Partial<Record<SwipeActionsSide, number>>; readonly items: readonly HTMLElement[] } | undefined;
    const share = (): void => {
      if (shared) return;
      const groups = SIDES.map((side) => [side, group(side)] as const);
      const items = groups.flatMap(([, el]) => [...(el?.children ?? [])] as HTMLElement[]);
      const basis = items.map(widthOf);
      shared = { widths: Object.fromEntries(groups.map(([side, el]) => [side, widthOf(el)])), items };
      items.forEach((item, at) => item.style.setProperty('--swipe-basis', `${basis[at]}px`));
    };
    const unshare = (): void => {
      shared?.items.forEach((item) => item.style.removeProperty('--swipe-basis'));
      shared = undefined;
    };
    /** What the actions of a side are drawn with while the content moves. An icon comes in before a text, which needs the room. */
    const shareOf = ({ swiping, glide, facing }: SwipeActionsStore, side: SwipeActionsSide): string | undefined => {
      const x = swiping?.x ?? glide;
      const width = shared?.widths[side];
      if (x === null || !width || facing !== side) return undefined;
      const part = Math.abs(x) / width;
      const ramp = (from: number, to: number) => String(Math.round(Math.min(1, Math.max(0, (part - from) / (to - from))) * 1000) / 1000);
      return css({ width: `${width}px`, '--swipe-inset': `${width - Math.abs(x)}px`, '--swipe-icon': ramp(0.25, 0.8), '--swipe-label': ramp(0.8, 1) });
    };

    let spring: SpringAnimation | undefined;
    let target = 0;
    /** The speed the next move starts with, in px per millisecond. */
    let speed = 0;
    /** A press caught the content on its way. It stays there until the press turns into a swipe, or is over. */
    let held = false;

    /** Takes the content to its place, or to `to`, where it stays. It goes on from where it is at the speed it has. */
    const move = (to?: number): void => {
      const stays = to !== undefined;
      const end = to ?? restOf(store.get().open);
      if (spring && target === end) return;
      const from = here();
      let velocity = spring?.velocity() ?? speed;
      spring?.stop();
      spring = undefined;
      speed = 0;
      held = false;
      const arrive = () => {
        spring = undefined;
        store.set({ swiping: null, glide: stays ? end : null });
        if (stays) return;
        unshare();
      };
      const el = root();
      if (from === end || !el) return arrive();

      share();
      store.set({ swiping: null, glide: from });
      const role = springOf(el, 'morph');
      // Faster than this the spring would pass the closed place, and show the actions of the other side for a moment.
      const most = (Math.abs(from) * 2 * Math.PI) / (role.response * 1000);
      if (!end && velocity * from < 0) velocity = -Math.sign(from) * Math.min(Math.abs(velocity), most);
      target = end;
      let over = false;
      const started = animateSpring({
        from,
        to: end,
        velocity,
        spring: role,
        onUpdate: (x) => store.set(x ? { glide: x, facing: sideOf(x) } : { glide: x }),
        onRest: () => {
          over = true;
          arrive();
        },
      });
      // A spring that jumps is over before there is a handle to it.
      if (!over) spring = started;
    };

    /** Why `createSwipeActions` is about to open or close the row, where it was not a pointer. */
    let cause: { reason: SwipeActionsOpenChangeReason; event?: Event } | undefined;
    const because = <T>(reason: SwipeActionsOpenChangeReason, event: Event | undefined, run: () => T): T => {
      cause = { reason, event };
      try {
        return run();
      } finally {
        cause = undefined;
      }
    };

    /** Drops what the row waits for after a press. */
    let stop: (() => void) | undefined;
    const wait = (ms: number, run: () => void): void => {
      stop?.();
      const timer = setTimeout(() => {
        stop = undefined;
        run();
      }, ms);
      stop = () => clearTimeout(timer);
    };
    /** Two frames: a modal dialog renders in one and makes the page `inert` in the next. A hidden page draws none. */
    const drawn = (run: () => void): void => {
      const view = root()?.ownerDocument.defaultView;
      if (!view || view.document.hidden) return wait(0, run);
      stop?.();
      let frame = view.requestAnimationFrame(() => (frame = view.requestAnimationFrame(() => wait(0, run))));
      stop = () => view.cancelAnimationFrame(frame);
    };
    /** The press that a swipe or a tap on this row began with. */
    let down: PointerEvent | undefined;
    /** The control under that press, if it opens a popup. */
    let opener: Element | null = null;
    /** The last move of that pointer, where the content was as it went down, and how fast it goes since. */
    let moved: PointerEvent | undefined;
    let start = 0;
    const tracker = createVelocityTracker();
    let pressing: AbortController | undefined;
    const follow = (event: PointerEvent, el: HTMLElement): void => {
      pressing?.abort();
      pressing = new AbortController();
      const { signal } = pressing;
      const doc = el.ownerDocument;
      const ours = (run: (event: PointerEvent) => void) => (event: PointerEvent) => event.pointerId === down?.pointerId && run(event);
      const over = () => {
        pressing?.abort();
        // After ui-sdk has heard of it. A press that turned into nothing lets the content go on.
        setTimeout(() => held && move());
      };
      moved = event;
      start = here();
      tracker.reset();
      tracker.add(event.timeStamp, start);
      doc.addEventListener('pointermove', ours((event) => (moved = event)), { signal });
      for (const type of ['pointerup', 'pointercancel'] as const) doc.addEventListener(type, ours(over), { signal });
      doc.defaultView?.addEventListener('blur', over, { signal });
      if (!spring || event.button !== 0 || !event.isPrimary) return;
      spring.stop();
      spring = undefined;
      held = true;
    };
    /** A mouse opens a menu or a select as it goes down. A swipe closes it again, as Escape does. */
    const dismissPopup = (): void => {
      if (opener?.getAttribute('aria-expanded') !== 'true') return;
      const doc = opener.ownerDocument;
      opener = null;
      doc.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    };

    /** `(beforeOpenChange)` canceled the last change. */
    let refused = false;
    /**
     * ui-sdk lets focus into the actions before it knows whether they open. Where the app keeps them
     * closed, focus goes back to the row. An app that owns `[open]` answers after its next render.
     */
    const reach = (run: () => boolean): boolean => {
      refused = false;
      const done = run();
      const check = () => {
        for (const side of SIDES) {
          const el = group(side);
          if (!el || el.inert !== false || store.get().open === side) continue;
          if (el.contains(el.ownerDocument.activeElement)) root()?.focus({ preventScroll: true });
          el.inert = true;
        }
      };
      if (refused) check();
      else setTimeout(check);
      return done && !refused;
    };

    /**
     * ui-sdk stops listening for a press elsewhere as it asks to close. Where the row stays open, as
     * `(beforeOpenChange)` or the app that owns `[open]` refused, it has to hear the next press too.
     */
    const listenAgain = (): void => {
      const { open, swiping } = store.get();
      if (open && !swiping && !store.get().running) swipe.show(ROW, open);
    };

    const closeThis = () => void because('imperative', undefined, () => swipe.close());
    /** How far across the row a swipe to this side runs its action. */
    const lineOf = (side: SwipeActionsSide) => Math.max(FULL * widthOf(root()), widthOf(group(side)) + PAST);

    /** Runs the action of a full swipe. The content goes on as it was going and leaves the row, so a strip of it does not stay until the row is gone. */
    const commit = (action: HTMLElement, side: SwipeActionsSide, x: number): void => {
      store.set({ running: side, through: true });
      move(Math.sign(x) * widthOf(root()));
      // ui-sdk swallows the click that follows a drag, until the next task. This click is meant.
      wait(0, () => {
        action.click();
        // No click arrives from an action that was disabled or left the page since.
        if (!stop) drawn(finish);
      });
    };

    const settle = (side: SwipeActionsSide | null): void => {
      const { open, swiping, running, disabled } = store.get();
      if (running) return;
      const now = root()?.ownerDocument.defaultView?.event;
      if (swiping && !cause && !disabled) {
        // ui-sdk decides from where its own swipe began and knows no speed above a slow one, so the row
        // decides here. A swipe that was canceled, as by Escape, has no speed and runs nothing.
        const released = now?.type === 'pointerup' || now?.type === 'pointermove';
        speed = released ? tracker.velocity(now.timeStamp) : 0;
        const { x, full } = swiping;
        const facing = sideOf(x);
        const out = speed * Math.sign(x);
        const ahead = Math.abs(x) + out * AHEAD;
        const room = widthOf(group(facing));
        const action = fullAction(facing);
        const thrown = out > FLICK && Math.abs(x) > room && ahead >= lineOf(facing);
        if (released && action && (full ? out > -FLICK : thrown)) return commit(action, facing, x);
        const opens = Math.abs(out) >= FLICK ? out > 0 : ahead > room / 2;
        side = x && room && opens ? facing : null;
      }
      // Nothing holds the content any more. What opens or closes the row below takes it on from here.
      if (swiping) store.set({ swiping: null, glide: swiping.x });
      if (side !== open) {
        // Without a cause it is the pointer: one that was let go on this row, or one that went down
        // elsewhere. ui-sdk does not hand its event on, and an app reads the kind of pointer from it.
        const event = now?.type === 'pointerdown' ? (now as PointerEvent) : down;
        // A tap on a button of the content closes the row after the click, so a button that shows or
        // hides the actions finds the row as it was.
        if (!cause && !swiping && event === down && (down?.target as Element | undefined)?.closest('button, a[href]')) {
          root()?.addEventListener('click', () => setTimeout(() => leave('outside-press', down)), { once: true });
          return;
        }
        const details = cause ?? { reason: swiping ? ('swipe' as const) : ('outside-press' as const), event };
        refused = !change('open', side, details);
      }
      if (swiping) move();
    };

    /** Draws the content under the pointer. ui-sdk counts from the place of the open side, and a row that was caught on its way began elsewhere. */
    const pull = (): void => {
      if (!moved || !down) return;
      held = false;
      const x = start + moved.clientX - down.clientX;
      const side = sideOf(x);
      const room = widthOf(group(side));
      const row = widthOf(root());
      const action = room ? fullAction(side) : null;
      // A side with no action for a full swipe resists past its actions, and one with such an action past the row.
      const most = action ? row : room;
      const past = Math.abs(x) - most;
      const { swiping, facing } = store.get();
      const armed = !!swiping?.full && facing === side;
      const full = !!action && Math.abs(x) >= lineOf(side) - (armed ? SLACK : 0);
      share();
      const at = past > 0 ? Math.sign(x) * (most + rubberBand(past, row || 1)) : x;
      tracker.add(moved.timeStamp, at);
      store.set({ swiping: { key: ROW, x: at, full }, glide: null, facing: side });
      // Safari has no vibration, and a mouse has nothing that shakes.
      if (full && !armed && moved.pointerType === 'touch' && context.options().haptics) navigator.vibrate?.(BUZZ);
    };

    const rows = {
      ...store,
      get: () => rowState(store.get()),
      set: (patch: Partial<RowState>) => {
        if (patch.open !== undefined) {
          settle(patch.open?.side ?? null);
          if (!patch.open && store.get().open) setTimeout(listenAgain);
        } else if (patch.swiping) {
          dismissPopup();
          pull();
        }
      },
    };
    const swipe = createSwipeActions<RowState>(
      { store: rows as never, onDestroy: context.onDestroy },
      { key: 'open', draft: 'swiping', disabled: () => store.get().disabled },
    );

    /** Closes the row. Where an action has focus the row takes it, before the next render makes the side `inert`. */
    const leave = (reason: SwipeActionsOpenChangeReason, event?: Event): void => {
      const { open } = store.get();
      const focused = !!open && !!group(open)?.contains(root()?.ownerDocument.activeElement ?? null);
      because(reason, event, () => swipe.close());
      if (focused && !store.get().open) root()?.focus({ preventScroll: true });
    };

    const finish = (event?: Event): void => {
      const el = root();
      // The action took the row off the list and it is on its way out, or opened a modal dialog.
      // The row stays swiped as long as that takes.
      if (el?.closest('[inert]')) {
        // A row that leaves the list takes its content away first, and the list closes the space after it.
        const x = here();
        if (x && !store.get().through && el.closest('[data-ending-style]') && motionOf(el).mode === 'full') move(Math.sign(x) * widthOf(el));
        wait(100, () => finish(event));
        return;
      }
      store.set({ running: null, through: false });
      leave('item-press', event);
      move();
    };

    /** Whether this is a click of an action that runs. */
    const runs = (event: Event): boolean => {
      const action = (event.target as Element).closest('button, a[href]');
      return !!action && !action.matches('[data-disabled]');
    };

    context.onDestroy(() => {
      stop?.();
      spring?.stop();
      pressing?.abort();
    });

    /** Puts an open row in its place, and has ui-sdk listen for a press elsewhere. */
    const place = (): void => {
      const { open, swiping, glide, running, placed } = store.get();
      // With no content or no actions yet there is nothing to measure. The part that comes last places it.
      if (!open || swiping || held || running || !context.element('content') || !widthOf(group(open))) return;
      swipe.show(ROW, open);
      if (glide === null) store.set({ placed: placed + 1 });
      else move();
    };

    /** The rows around this one, the next ones first, as they were when focus last came in. */
    let around: HTMLElement[] = [];
    const recovery = createFocusRecovery({ fallback: () => around.find((row) => row.isConnected && !row.closest('[inert]')) });

    return {
      swipe,
      place,
      shareOf,
      contentAttrs: (state: SwipeActionsStore) => swipe.contentAttrs(rowState(state), ROW),
      groupAttrs: (state: SwipeActionsStore, side: SwipeActionsSide) => swipe.actionsAttrs(rowState(state), ROW, side),
      show: (side: SwipeActionsSide, options?: { focus?: boolean }) =>
        reach(() => because('imperative', undefined, () => swipe.show(ROW, side, options))),
      close: (options?: { focus?: boolean }) => because('imperative', undefined, () => swipe.close(options)),
      openStart: () => openFor('start'),
      openEnd: () => openFor('end'),

      pointerdown(event: PointerEvent, el: HTMLElement) {
        const { open, running, disabled } = store.get();
        const target = event.target as Element;
        if (running || target.closest(NO_SWIPE)) return;
        down = event;
        opener = target.closest('[aria-haspopup]');
        if (!disabled && !(open && group(open)?.contains(target))) follow(event, el);
        swipe.pointerdown(event, ROW, el);
      },
      keydown(event: KeyboardEvent, el: HTMLElement) {
        // The arrow keys of a control inside the content stay with that control.
        const ours = event.target === el || SIDES.some((side) => group(side)?.contains(event.target as Node));
        if (event.key !== 'Escape' && (store.get().disabled || !ours)) return;
        reach(() => because(event.key === 'Escape' ? 'escape-key' : 'list-navigation', event, () => swipe.keydown(event, ROW)));
      },

      bindRow(el: HTMLElement, part: Parameters<typeof recovery.bind>[1]) {
        const doc = el.ownerDocument;
        let { open: shown, disabled: off } = store.get();
        const follow = () => {
          if (store.get().disabled !== off) {
            off = !off;
            // Where the app keeps the row open all the same, its actions are `inert` until it is enabled again.
            if (off) leave('imperative');
            else listenAgain();
          }
          const { open, glide, swiping } = store.get();
          if (open === shown) return;
          // The store has the new side already, and the content is still where the old one had it.
          if (glide === null && !swiping) store.set({ glide: restOf(shown) });
          shown = open;
          const other = openRows.get(doc);
          if (!open) {
            if (other === closeThis) openRows.delete(doc);
            if (!swiping) move();
            return;
          }
          if (other !== closeThis) other?.();
          openRows.set(doc, closeThis);
          if (!here()) store.set({ facing: open });
          // Where the app opened the row through its input, ui-sdk has not heard of it yet.
          swipe.show(ROW, open);
          if (!swiping) move();
        };
        const offs = [swipe.bindRow(el, ROW), recovery.bind(el, part), store.subscribe(follow)];
        const focusin = () => {
          const list = el.closest('ul, ol, [role="list"]') ?? el.parentElement;
          const all = [...(list?.querySelectorAll<HTMLElement>('[data-slot="swipe-actions"]') ?? [])];
          const at = all.indexOf(el);
          around = [...all.slice(at + 1), ...all.slice(0, at).reverse()];
        };
        el.addEventListener('focusin', focusin);
        return () => {
          el.removeEventListener('focusin', focusin);
          if (openRows.get(doc) === closeThis) openRows.delete(doc);
          offs.forEach((off) => off());
        };
      },
      bindGroup(el: HTMLElement, side: SwipeActionsSide) {
        const unbind = swipe.bindActions(el, ROW, side);
        const sizes = typeof ResizeObserver === 'function' ? new ResizeObserver(place) : undefined;
        sizes?.observe(el);
        // Not `on`, which skips a click whose default is prevented. A router link prevents it on each one.
        // Closes the row after one of its actions, once the page has drawn what the action did.
        const pressed = (event: Event) => runs(event) && drawn(() => finish(event));
        // Before the action hears it: the list item it removes reads `data-running` as it starts to leave.
        const pressing = (event: Event) => runs(event) && store.set({ running: side });
        el.addEventListener('click', pressing, true);
        el.addEventListener('click', pressed);
        place();
        return () => {
          el.removeEventListener('click', pressing, true);
          el.removeEventListener('click', pressed);
          sizes?.disconnect();
          unbind();
        };
      },
    };

    function openFor(side: SwipeActionsSide): void {
      if (!widthOf(group(side))) throw new Error(`This row has no ${side} actions.`);
      because('imperative', undefined, () => swipe.show(ROW, side));
    }
  },
  slots: (slot) => ({
    root: slot<object, SwipeActionsState>({
      role: 'group',
      state: ({ open, disabled }) => ({ open, disabled }),
      attrs: (state) => ({
        tabindex: state.disabled ? '-1' : '0',
        'data-open': state.open ? '' : undefined,
        'data-disabled': state.disabled ? '' : undefined,
      }),
      live: live((state) => ({ 'data-running': state.running ? '' : undefined })),
      on: {
        pointerdown: (event, { el, api }) => api.pointerdown(event, el!),
        keydown: (event, { el, api }) => api.keydown(event, el!),
        // The browser's own drag of a link or an image would take the pointer.
        dragstart: (event) => {
          if (!(event.target as Element).closest?.('[draggable="true"]')) event.preventDefault();
        },
      },
      bind: (el, part) => part.api.bindRow(el, part),
    }),
    content: slot({
      live: live((state, { api }) => {
        const attrs = api.contentAttrs(state);
        const held = state.swiping ? '' : undefined;
        return { ...attrs, 'data-swiping': held, 'data-dragging': held, 'data-settling': state.glide === null ? undefined : '' };
      }),
      bind: (_el, { api }) => api.place(),
    }),
    group: slot<{ value: SwipeActionsSide }, { open: boolean }>({
      props: { value: 'string' },
      state: (state, { props }) => ({ open: state.open === props.value }),
      attrs: (state, { props, api }) => ({ ...api.groupAttrs(state, props.value), ...(state.disabled && { inert: '' }) }),
      live: live((state, { props, api }) => {
        const style = api.shareOf(state, props.value);
        const here = !state.facing || state.facing === props.value;
        return {
          style,
          'data-sharing': style ? '' : undefined,
          'data-full': here && (state.swiping?.full || state.through) ? '' : undefined,
          'data-through': here && state.through ? '' : undefined,
          'data-away': here ? undefined : '',
        };
      }),
      bind: (el, { props, api }) => api.bindGroup(el, props.value),
    }),
  }),
  agent: { actions: ['openStart', 'openEnd', 'close'], shown: (state) => !state.disabled },
});

@Directive({
  selector: '[t0SwipeActions]',
  exportAs: 't0SwipeActions',
  host: { '[class]': 'classes()' },
})
export class SwipeActions {
  readonly open = input<SwipeActionsSide | null>();
  readonly defaultOpen = input<SwipeActionsSide | null>();
  readonly disabled = input(false, { transform: booleanAttribute });
  /** A short vibration when a swipe by touch comes far enough to run its action, on a device that can. */
  readonly haptics = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly #zone = inject(NgZone);

  readonly openChange = output<SwipeActionsSide | null>();
  readonly beforeOpenChange = output<SwipeActionsOpenChange>();

  readonly handle = usePrimitive(swipeActions, () => ({
    open: this.open(),
    defaultOpen: this.defaultOpen(),
    disabled: this.disabled(),
    haptics: this.haptics(),
    onOpenChange: (open, details) => {
      this.beforeOpenChange.emit({ ...details, open });
      if (!details.canceled) this.openChange.emit(open);
    },
  }));
  readonly state = usePart(this.handle, 'root').state;

  protected readonly classes = computed(() =>
    override(
      'cn-swipe-actions relative isolate w-full touch-pan-y touch-pinch-zoom overflow-clip outline-none focus-visible:z-10',
      this.userClass(),
    ),
  );

  /** Shows the actions of a side and closes any other open row. Returns whether the side has actions to show. */
  show(side: SwipeActionsSide, options?: { focus?: boolean }): boolean {
    return this.#zone.runOutsideAngular(() => this.handle.api.show(side, options));
  }

  /** Returns whether the row was open. With `focus`, the row takes focus, as after Escape. */
  close(options?: { focus?: boolean }): boolean {
    return this.#zone.runOutsideAngular(() => this.handle.api.close(options));
  }
}

// The row writes `--swipe-x` on each frame, under the pointer and on the spring after it, so there is
// no transition here. The spring is the morph one, which never passes the closed place: one that did
// would show the actions of the other side for a moment.
@Directive({
  selector: '[t0SwipeActionsContent]',
  host: { '[class]': 'classes()' },
})
export class SwipeActionsContent {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = usePart(inject(SwipeActions).handle, 'content').state;

  protected readonly classes = computed(() =>
    override(
      'relative z-10 rounded-[inherit] bg-background select-none [translate:var(--swipe-x)]',
      this.userClass(),
    ),
  );
}

// While the content moves, the actions share the width it uncovers. A `--swipe-basis` is the width of
// an action at rest, and the margin is what the group is wider than its share. An icon grows in and a
// text fades in as its action gets room for it. Until then the icon keeps to the start, or a text that
// nobody sees yet would push it over the edge.
const SHARE = cn(
  'data-[side=end]:justify-end data-sharing:*:min-w-0 data-sharing:*:shrink data-sharing:*:grow data-sharing:*:justify-center-safe data-sharing:*:basis-(--swipe-basis)',
  'data-sharing:data-[side=end]:*:first:ms-(--swipe-inset) data-sharing:data-[side=start]:*:last:me-(--swipe-inset)',
  'data-sharing:*:[-webkit-text-fill-color:color-mix(in_oklab,currentcolor_calc(var(--swipe-label)*100%),transparent)]',
  'data-sharing:[&_svg]:opacity-(--swipe-icon) data-sharing:[&_svg]:[scale:calc(1-0.4*(1-var(--swipe-icon))*var(--motion-intensity)*var(--motion-movement))]',
);

@Directive({
  selector: '[t0SwipeActionsGroup]',
  host: { '[class]': 'classes()' },
})
export class SwipeActionsGroup {
  readonly side = input.required<SwipeActionsSide>();
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = usePart(inject(SwipeActions).handle, 'group', () => ({ value: this.side() })).state;

  protected readonly classes = computed(() =>
    override(
      cn('group/swipe-actions-group absolute inset-y-0 flex items-stretch gap-1 p-1 data-away:invisible data-[side=end]:end-0 data-[side=start]:start-0', SHARE),
      this.userClass(),
    ),
  );
}

// Once letting go would run the action, the band beside its text carries its color on under the
// content, its inner corners go square to meet the band, and the other actions fade out. Once it was
// let go there, the other actions are gone at once: one that still fades would show on the band.
const FULL_LOOK =
  'group-data-full/swipe-actions-group:group-data-[side=end]/swipe-actions-group:rounded-s-none group-data-full/swipe-actions-group:group-data-[side=start]/swipe-actions-group:rounded-e-none';

// The button of each style. Only the primary one has a name of its own here.
export const swipeActionVariants = cva(
  'cn-button group/button motion-press relative inline-flex shrink-0 items-center justify-center whitespace-nowrap outline-none select-none group-data-full/swipe-actions-group:not-data-full-swipe:opacity-0 group-data-through/swipe-actions-group:not-data-full-swipe:invisible data-disabled:pointer-events-none data-disabled:opacity-50 data-pending:cursor-progress data-pending:**:data-[show=idle]:hidden not-data-pending:**:data-[show=pending]:hidden [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'cn-swipe-action-variant-default',
        secondary: 'cn-button-variant-secondary',
        outline: 'cn-button-variant-outline',
        ghost: 'cn-button-variant-ghost',
        destructive: 'cn-button-variant-destructive',
      },
      size: {
        default: 'cn-button-size-default',
        sm: 'cn-button-size-sm',
        lg: 'cn-button-size-lg',
        icon: 'cn-button-size-icon',
      },
    },
    defaultVariants: { variant: 'secondary', size: 'default' },
  },
);
export type SwipeActionVariants = VariantProps<typeof swipeActionVariants>;
export type SwipeActionVariant = NonNullable<SwipeActionVariants['variant']>;
export type SwipeActionSize = NonNullable<SwipeActionVariants['size']>;

@Component({
  selector: 'button[t0SwipeAction], a[t0SwipeAction]',
  exportAs: 't0SwipeAction',
  hostDirectives: [
    {
      directive: ButtonPrimitive,
      inputs: ['disabled', 'focusableWhenDisabled', 'type', 'pendingAnnouncement', 'debug'],
      outputs: ['action'],
    },
  ],
  host: {
    '[attr.data-variant]': 'variant()',
    '[attr.data-size]': 'size()',
    '[attr.data-full-swipe]': "fullSwipe() ? '' : null",
    '[class]': 'classes()',
  },
  template: `
    @if (fullSwipe()) {
      <span aria-hidden="true" [class]="bandClasses"></span>
    }
    <ng-content />
  `,
})
export class SwipeAction {
  readonly variant = input<SwipeActionVariant>('secondary');
  readonly size = input<SwipeActionSize>('default');
  /** A swipe most of the way across the row presses this action. One action of a side takes it. */
  readonly fullSwipe = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ButtonPrimitive).state;

  protected readonly bandClasses =
    'pointer-events-none absolute inset-y-0 w-screen [background-color:inherit] opacity-0 motion-effects group-data-full/swipe-actions-group:opacity-100 group-data-[side=end]/swipe-actions-group:end-full group-data-[side=start]/swipe-actions-group:start-full';

  protected readonly classes = computed(() =>
    override(
      cn(
        swipeActionVariants({ variant: this.variant(), size: this.size() }),
        // As tall as the row, and wide enough for a finger. After the size, which is that of a button.
        'h-auto min-w-12',
        this.fullSwipe() && FULL_LOOK,
      ),
      this.userClass(),
    ),
  );
}
