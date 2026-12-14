import { Component, Directive, booleanAttribute, computed, inject, input, output } from '@angular/core';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { rubberBand } from '@ui-sdk/angular/gesture';
import { usePart, usePrimitive } from '@ui-sdk/angular/primitive';
import {
  createChange,
  createFocusRecovery,
  createSwipeActions,
  definePrimitive,
  isRTL,
  live,
  type ChangeDetails,
  type SwipeDraft,
  type SwipeOpen,
} from '@ui-sdk/core';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'clsx';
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
  onOpenChange?: (open: SwipeActionsSide | null, details: ChangeDetails<SwipeActionsOpenChangeReason>) => void;
}

interface SwipeActionsStore {
  open: SwipeActionsSide | null;
  swiping: SwipeDraft | null;
  /** The side the row moved to last. The actions of the other one are hidden, as a long swipe would uncover them too. */
  facing: SwipeActionsSide | null;
  disabled: boolean;
  /** The row goes to its place at once: when it starts open, and when its actions change size. */
  placing: boolean;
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
const FULL_ACTION = '[data-full-swipe]:not(:disabled, [data-disabled])';
/** A press on one of these inside the row edits text, opens a list or is in a popup, so it starts no swipe. */
const NO_SWIPE = 'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [popover]';

/** Closes the row that is open on a page. ui-sdk closes it on a press elsewhere. Keys, calls and agents do not press. */
const openRows = new WeakMap<Document, () => void>();

export const swipeActions = definePrimitive({
  name: 'swipe-actions',
  options: { open: 'string', defaultOpen: 'string', disabled: 'boolean', onOpenChange: 'callback' },
  controlled: ['open'],
  state: (options: SwipeActionsOptions): SwipeActionsStore => {
    const open = options.open ?? (options.disabled ? null : options.defaultOpen) ?? null;
    return { open, swiping: null, facing: open, disabled: options.disabled ?? false, placing: !!open, through: false };
  },
  live: ['swiping', 'facing', 'placing', 'through'],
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
    const rowState = ({ open, swiping }: SwipeActionsStore): RowState => ({ open: open && { key: ROW, side: open }, swiping });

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

    /** The side whose action was pressed. The row stays as it is until the page has drawn what that did. */
    let running: SwipeActionsSide | undefined;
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
      if (open && !swiping && !running) swipe.show(ROW, open);
    };

    const closeThis = () => void because('imperative', undefined, () => swipe.close());
    const settle = (side: SwipeActionsSide | null): void => {
      if (running) return;
      const { open, swiping } = store.get();
      if (side !== open) {
        // Without a cause it is the pointer: one that was let go on this row, or one that went down
        // elsewhere. ui-sdk does not hand its event on, and an app reads the kind of pointer from it.
        const now = root()?.ownerDocument.defaultView?.event;
        const event = now?.type === 'pointerdown' ? now : down;
        // A tap on a button of the content closes the row after the click, so a button that shows or
        // hides the actions finds the row as it was.
        if (!cause && !swiping && event === down && (down?.target as Element | undefined)?.closest('button, a[href]')) {
          root()?.addEventListener('click', () => setTimeout(() => leave('outside-press', down)), { once: true });
          return;
        }
        const details = cause ?? { reason: swiping ? ('swipe' as const) : ('outside-press' as const), event };
        refused = !change('open', side, details);
      }
      // Last, so the content goes straight from where it was let go to where it belongs now.
      store.set({ swiping: null });
    };

    /** A side with no action for a full swipe resists past its actions. `createSwipeActions` knows one answer for both sides. */
    const limit = (draft: SwipeDraft, el: HTMLElement, side: SwipeActionsSide): SwipeDraft => {
      const past = Math.abs(draft.x) - widthOf(group(side));
      if (fullAction(side) || past <= 0) return draft;
      const pulled = widthOf(group(side)) + rubberBand(past, widthOf(el) || 1);
      return { ...draft, x: Math.sign(draft.x) * pulled, full: false };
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
          const el = root()!;
          const facing = patch.swiping.x > 0 !== isRTL(el) ? 'start' : 'end';
          store.set({ swiping: limit(patch.swiping, el, facing), facing });
        }
      },
    };
    const swipe = createSwipeActions<RowState>(
      { store: rows as never, onDestroy: context.onDestroy },
      {
        key: 'open',
        draft: 'swiping',
        disabled: () => store.get().disabled,
        fullSwipe: () => {
          const widest = Math.max(...SIDES.map((side) => (fullAction(side) ? widthOf(group(side)) : 0)));
          return Math.max(FULL, (widest + PAST) / (widthOf(root()) || 1));
        },
        onFullSwipe: (_key, side) => {
          const action = fullAction(side);
          if (!action) return false;
          running = side;
          // The swipe ends as it was going: the content leaves the row, and only the action and its band
          // are left to see. Where it was let go, a strip of it would stay until the row is gone.
          const { swiping } = store.get();
          if (swiping) store.set({ swiping: { ...swiping, x: Math.sign(swiping.x) * widthOf(root()) }, through: true });
          // ui-sdk swallows the click that follows a drag, until the next task. This click is meant.
          wait(0, () => {
            action.click();
            // No click arrives from an action that was disabled or left the page since.
            if (!stop) drawn(finish);
          });
          return true;
        },
      },
    );

    /** Closes the row. Where an action has focus the row takes it, before the next render makes the side `inert`. */
    const leave = (reason: SwipeActionsOpenChangeReason, event?: Event): void => {
      const { open } = store.get();
      const focused = !!open && !!group(open)?.contains(root()?.ownerDocument.activeElement ?? null);
      because(reason, event, () => swipe.close());
      if (focused && !store.get().open) root()?.focus({ preventScroll: true });
    };

    const finish = (event?: Event): void => {
      // The action took the row off the list and it is on its way out, or opened a modal dialog.
      // The row stays swiped as long as that takes.
      if (root()?.closest('[inert]')) {
        wait(100, () => finish(event));
        return;
      }
      running = undefined;
      leave('item-press', event);
      store.set({ swiping: null, through: false });
    };

    /** Closes the row after one of its actions, once the page has drawn what the action did. */
    const press = (side: SwipeActionsSide, event: Event): void => {
      const action = (event.target as Element).closest('button, a[href]');
      if (!action || action.matches('[data-disabled]')) return;
      running = side;
      drawn(() => finish(event));
    };

    context.onDestroy(() => stop?.());

    /** Puts an open row in place at once, and has ui-sdk listen for a press elsewhere. */
    const place = (): void => {
      const { open, swiping } = store.get();
      // With no content or no actions yet there is nothing to measure. The part that comes last places it.
      if (!open || swiping || running || !context.element('content') || !widthOf(group(open))) return;
      swipe.show(ROW, open);
      store.set({ placing: true });
      // The place has to be in the computed style before the transition is back, or it would run one.
      void root()?.offsetWidth;
      store.set({ placing: false });
    };

    /** The rows around this one, the next ones first, as they were when focus last came in. */
    let around: HTMLElement[] = [];
    const recovery = createFocusRecovery({ fallback: () => around.find((row) => row.isConnected && !row.closest('[inert]')) });

    return {
      swipe,
      place,
      contentAttrs: (state: SwipeActionsStore) => swipe.contentAttrs(rowState(state), ROW),
      groupAttrs: (state: SwipeActionsStore, side: SwipeActionsSide) => swipe.actionsAttrs(rowState(state), ROW, side),
      show: (side: SwipeActionsSide, options?: { focus?: boolean }) =>
        reach(() => because('imperative', undefined, () => swipe.show(ROW, side, options))),
      close: (options?: { focus?: boolean }) => because('imperative', undefined, () => swipe.close(options)),
      openStart: () => openFor('start'),
      openEnd: () => openFor('end'),

      pointerdown(event: PointerEvent, el: HTMLElement) {
        if (running || (event.target as Element).closest(NO_SWIPE)) return;
        down = event;
        opener = (event.target as Element).closest('[aria-haspopup]');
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
          const { open } = store.get();
          if (open === shown) return;
          shown = open;
          const other = openRows.get(doc);
          if (!open) {
            if (other === closeThis) openRows.delete(doc);
            store.set({ placing: false });
            return;
          }
          if (other !== closeThis) other?.();
          openRows.set(doc, closeThis);
          store.set({ facing: open });
          // Where the app opened the row through its input, ui-sdk has not heard of it yet.
          swipe.show(ROW, open);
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
        const pressed = (event: Event) => press(side, event);
        el.addEventListener('click', pressed);
        place();
        return () => {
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
        // No pointer holds the content on its way to the edge, so it glides there.
        const held = state.through ? undefined : attrs['data-swiping'];
        return {
          ...attrs,
          'data-swiping': held,
          'data-dragging': held,
          'data-through': state.through ? '' : undefined,
          'data-instant': state.placing ? '' : undefined,
        };
      }),
      bind: (_el, { api }) => api.place(),
    }),
    group: slot<{ value: SwipeActionsSide }, { open: boolean }>({
      props: { value: 'string' },
      state: (state, { props }) => ({ open: state.open === props.value }),
      attrs: (state, { props, api }) => ({ ...api.groupAttrs(state, props.value), ...(state.disabled && { inert: '' }) }),
      live: live((state, { props }) => {
        const here = !state.facing || state.facing === props.value;
        return {
          'data-full': here && state.swiping?.full ? '' : undefined,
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
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly openChange = output<SwipeActionsSide | null>();
  readonly beforeOpenChange = output<SwipeActionsOpenChange>();

  readonly handle = usePrimitive(swipeActions, () => ({
    open: this.open(),
    defaultOpen: this.defaultOpen(),
    disabled: this.disabled(),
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
    return this.handle.api.show(side, options);
  }

  /** Returns whether the row was open. With `focus`, the row takes focus, as after Escape. */
  close(options?: { focus?: boolean }): boolean {
    return this.handle.api.close(options);
  }
}

// `motion-follow` draws the offset ui-sdk writes. It takes the morph timing, which never passes its
// target: a spring that did would show the actions of the other side for a moment. After a full swipe
// the content leaves the row with the timing of an exit, which a row that closes has too.
@Directive({
  selector: '[t0SwipeActionsContent]',
  host: { '[class]': 'classes()' },
})
export class SwipeActionsContent {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = usePart(inject(SwipeActions).handle, 'content').state;

  protected readonly classes = computed(() =>
    override(
      'motion-follow relative z-10 rounded-[inherit] bg-background select-none [--motion-duration:var(--motion-duration-morph)] [--motion-ease:var(--motion-ease-morph)] [--motion-x:var(--swipe-x)] data-through:[--motion-duration:var(--motion-duration-exit)] data-through:[--motion-ease:var(--motion-ease-exit)]',
      this.userClass(),
    ),
  );
}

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
      'group/swipe-actions-group absolute inset-y-0 flex items-stretch gap-1 p-1 data-away:invisible data-[side=end]:end-0 data-[side=start]:start-0',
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
