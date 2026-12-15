import {
  Component,
  Directive,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  contentChildren,
  inject,
  input,
  numberAttribute,
  output,
  signal,
} from '@angular/core';
import { LucidePause, LucidePlay, LucideX } from '@lucide/angular';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { usePart, usePrimitive } from '@ui-sdk/angular/primitive';
import { createChange, definePrimitive, openAttrs, sourceOf, type ChangeDetails } from '@ui-sdk/core';
import { toggle } from '@ui-sdk/core/toggle';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'clsx';
import { buttonVariants, type ButtonSize } from '@/components/ui/button/button';
import { injectMotion } from '@/lib/motion-policy';
import { cn, override } from '@/lib/utils';

export type AnnouncementBarOpenChangeReason = 'close-press' | 'imperative';
export type AnnouncementBarItemChangeReason = 'timeout' | 'imperative';
export type AnnouncementBarPausedChangeReason = 'press' | 'imperative';
export type AnnouncementBarOpenChange = ChangeDetails<AnnouncementBarOpenChangeReason> & { value: boolean };
export type AnnouncementBarItemChange = ChangeDetails<AnnouncementBarItemChangeReason> & { value: string };
export type AnnouncementBarPausedChange = ChangeDetails<AnnouncementBarPausedChangeReason> & { value: boolean };
/** Where the messages are: in the middle of the bar, or at its start. */
export type AnnouncementBarAlign = 'center' | 'start';

interface AnnouncementBarOptions {
  open?: boolean;
  defaultOpen?: boolean;
  item?: string;
  defaultItem?: string;
  paused?: boolean;
  defaultPaused?: boolean;
  items?: string[];
  interval?: number;
  moving?: boolean;
  onOpenChange?: (open: boolean, details: ChangeDetails<AnnouncementBarOpenChangeReason>) => void;
  onItemChange?: (item: string, details: ChangeDetails<AnnouncementBarItemChangeReason>) => void;
  onPausedChange?: (paused: boolean, details: ChangeDetails<AnnouncementBarPausedChangeReason>) => void;
}

interface AnnouncementBarStore {
  open: boolean;
  item: string | null;
  paused: boolean;
  items: string[];
  interval: number;
  /** False under reduced motion and at level none. */
  moving: boolean;
  /** Whether the item on show came from a person or the app, and not from the timer. */
  byHand: boolean;
  /** Whether the messages wait: the pointer or focus is on them, or the tab is hidden. */
  resting: boolean;
}

type From<Reason extends string> = Partial<Pick<ChangeDetails<Reason>, 'reason' | 'event' | 'source'>>;

const TABBABLE = 'a[href], button, input:not([type="hidden"]), select, textarea, summary, [contenteditable], [tabindex]';

const optionalBoolean = (value: unknown) => (value === undefined ? undefined : booleanAttribute(value));
const shownItem = ({ item, items }: AnnouncementBarStore) => (item !== null && items.includes(item) ? item : (items[0] ?? null));
/** Whether the messages take turns on their own, also while they are paused. */
const rotates = ({ items, interval, moving }: AnnouncementBarStore) => items.length > 1 && interval > 0 && moving;
/** Whether they would take turns and may not move. They are then all on show, one below the other. */
const stacked = ({ items, interval, moving }: AnnouncementBarStore) => items.length > 1 && interval > 0 && !moving;

/** The control Tab would reach after `el`, or the one before it when it is the last. */
function tabbableBeside(el: HTMLElement): HTMLElement | undefined {
  const all = [...(el.getRootNode() as Document | ShadowRoot).querySelectorAll<HTMLElement>(TABBABLE)].filter(
    (other) =>
      !el.contains(other) &&
      other.tabIndex >= 0 &&
      !other.matches(':disabled') &&
      !other.closest('[inert], [hidden]') &&
      other.checkVisibility?.({ visibilityProperty: true }) !== false,
  );
  return all.find((other) => el.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING) ?? all.at(-1);
}

/** Puts focus on an element that is no control, and leaves it as it was when focus goes on. */
function focusText(el: HTMLElement | null | undefined): void {
  if (!el) return;
  el.setAttribute('tabindex', '-1');
  el.focus({ preventScroll: true });
  el.addEventListener('blur', () => el.removeAttribute('tabindex'), { once: true });
}

/**
 * A message that comes in is hidden until the first frame of its transition, and a hidden element
 * refuses focus. It is the one that is not inert by then, so Tab would pass its links and a script
 * that focuses one would lose the focus, and the messages would go on. The end of that transition is
 * `visible`, as every moment of it after the first is, so nothing that is drawn changes.
 */
function showAtOnce(el: HTMLElement | null | undefined): void {
  for (const animation of el?.getAnimations?.() ?? []) {
    if ((animation as Partial<CSSTransition>).transitionProperty === 'visibility') animation.finish();
  }
}

export const announcementBar = definePrimitive({
  name: 'announcement-bar',
  options: {
    open: 'boolean',
    defaultOpen: 'boolean',
    item: 'string',
    defaultItem: 'string',
    paused: 'boolean',
    defaultPaused: 'boolean',
    items: 'list',
    interval: 'number',
    moving: 'boolean',
    onOpenChange: 'callback',
    onItemChange: 'callback',
    onPausedChange: 'callback',
  },
  controlled: ['open', 'item', 'paused'],
  state: (options: AnnouncementBarOptions): AnnouncementBarStore => ({
    open: options.open ?? options.defaultOpen ?? true,
    item: options.item ?? options.defaultItem ?? null,
    paused: options.paused ?? options.defaultPaused ?? false,
    items: options.items ?? [],
    interval: options.interval ?? 0,
    moving: options.moving ?? true,
    byHand: false,
    resting: false,
  }),
  sync: (options) => ({
    ...(options.open === undefined ? {} : { open: options.open }),
    ...(options.item === undefined ? {} : { item: options.item }),
    ...(options.paused === undefined ? {} : { paused: options.paused }),
    items: options.items ?? [],
    interval: options.interval ?? 0,
    moving: options.moving ?? true,
  }),
  api: (context) => {
    const change = createChange(context);
    const { store } = context;
    const held = { hover: false, focus: false, hidden: false };
    // The item the timer asked for, so that one a person or the app asked for is told from it.
    let timed: string | null = null;

    const hold = (why: Partial<typeof held>) => {
      Object.assign(held, why);
      const resting = held.hover || held.focus || held.hidden;
      if (resting !== store.get().resting) store.set({ resting });
    };
    const go = (by: 1 | -1, reason: AnnouncementBarItemChangeReason) => {
      const state = store.get();
      const { items } = state;
      const at = items.indexOf(shownItem(state) ?? '');
      const to = items[(at + by + items.length) % items.length];
      if (to === undefined || items.length < 2) return false;
      timed = reason === 'timeout' ? to : null;
      const changed = change('item', to, { reason });
      if (!changed) timed = null;
      return changed;
    };

    return {
      next: () => go(1, 'imperative'),
      previous: () => go(-1, 'imperative'),
      setPaused(paused: boolean, details?: From<AnnouncementBarPausedChangeReason>) {
        if (typeof paused !== 'boolean') throw new Error(`setPaused takes true or false, not ${JSON.stringify(paused)}.`);
        return change('paused', paused, { reason: details?.reason ?? 'imperative', event: details?.event, source: details?.source });
      },
      close: (details?: From<AnnouncementBarOpenChangeReason>) =>
        change('open', false, { reason: details?.reason ?? 'imperative', event: details?.event, source: details?.source }),
      internal: {
        /** The messages wait while the pointer or focus is in the bar, and not while it is on a button of it. */
        rest(what: 'hover' | 'focus', target: EventTarget | null) {
          hold({ [what]: target instanceof Element && !target.closest('[data-slot="announcement-bar-controls"]') });
        },
        bind(root: HTMLElement) {
          const { ownerDocument: document } = root;
          const focused = () => (root.getRootNode() as Document | ShadowRoot).activeElement;
          let last = store.get();
          let running = false;
          let timer: ReturnType<typeof setTimeout> | undefined;

          const tick = () => {
            go(1, 'timeout');
            // A listener may have canceled the change, and the next one is still due.
            wind();
          };
          const wind = () => {
            clearTimeout(timer);
            timer = running ? setTimeout(tick, store.get().interval) : undefined;
          };
          // It runs before the page shows the new state, so focus moves while its element can still lose it.
          const follow = () => {
            // WebKit sends no `focusout` from an element that is removed, such as a message with focus in it.
            if (held.focus && !root.contains(focused())) hold({ focus: false });
            const state = store.get();
            const [from, to] = [shownItem(last), shownItem(state)];
            const [closes, moves] = [last.open && !state.open, from !== to];
            const runs = state.open && rotates(state) && !state.paused && !state.resting;
            const rewind = moves || runs !== running || state.interval !== last.interval;
            last = state;
            running = runs;
            if (rewind) wind();

            if (closes && root.contains(focused())) {
              const source = sourceOf();
              // A press with a pointer leaves no one behind, and a field that took focus would open a keyboard.
              if (source !== 'mouse' && source !== 'touch' && source !== 'pen') tabbableBeside(root)?.focus();
            } else if (moves && from !== null && !stacked(state) && context.element('item', from)?.contains(focused())) {
              focusText(context.element('content'));
            }
            // After this task, when the page has the new state and before anything else can ask for focus.
            if (moves && to !== null) queueMicrotask(() => showAtOnce(context.element('item', to)));
            if (moves && from !== null) {
              const byHand = to !== timed;
              timed = null;
              if (byHand !== state.byHand) store.set({ byHand });
            }
          };

          const seen = () => hold({ hidden: document.visibilityState === 'hidden' });
          seen();
          follow();
          const stop = store.subscribe(follow);
          document.addEventListener('visibilitychange', seen);
          return () => {
            stop();
            document.removeEventListener('visibilitychange', seen);
            running = false;
            wind();
          };
        },
      },
    };
  },
  slots: (slot) => ({
    root: slot<object, { open: boolean; item: string | null; paused: boolean; rotates: boolean; stacked: boolean }>({
      role: (state) => (state.open ? 'region' : undefined),
      roles: ['region'],
      state: (state) => ({
        open: state.open,
        item: shownItem(state),
        paused: state.paused,
        rotates: rotates(state),
        stacked: stacked(state),
      }),
      attrs: (state) => ({
        ...openAttrs(state.open),
        'data-paused': rotates(state) && state.paused ? '' : undefined,
        'data-stacked': stacked(state) ? '' : undefined,
      }),
      on: {
        pointerover: (event, { api }) => {
          if (event.pointerType !== 'touch') api.internal.rest('hover', event.target);
        },
        pointerleave: (_event, { api }) => api.internal.rest('hover', null),
        focusin: (event, { api }) => api.internal.rest('focus', event.target),
        focusout: (_event, { api }) => api.internal.rest('focus', null),
      },
      bind: (el, { api }) => api.internal.bind(el),
    }),
    // A message that comes on its own is not read out, or a screen reader would talk every few seconds.
    content: slot({
      attrs: (state) => ({ 'aria-live': rotates(state) && !state.paused && !state.byHand ? 'off' : 'polite' }),
    }),
    item: slot<{ value: string }>({
      props: { value: 'string' },
      attrs: (state, { key }) => {
        const out = !stacked(state) && shownItem(state) !== key;
        return { inert: out ? '' : undefined, 'aria-hidden': out ? 'true' : undefined };
      },
    }),
  }),
  agent: { actions: ['next', 'previous', 'setPaused', 'close'], shown: (state) => state.open },
});

export const announcementBarVariants = cva(
  'cn-announcement-bar group/announcement-bar flex items-center gap-3',
  {
    variants: {
      variant: {
        default: 'cn-announcement-bar-variant-default',
        primary: 'cn-announcement-bar-variant-primary',
      },
      // The empty box before the messages is as wide as the buttons after them, as long as there is
      // room, so the messages are in the middle of the bar and not of what the buttons leave.
      align: {
        center: 'before:flex-1',
        start: '',
      },
    },
    defaultVariants: { variant: 'default', align: 'center' },
  },
);

export type AnnouncementBarVariants = VariantProps<typeof announcementBarVariants>;
export type AnnouncementBarVariant = NonNullable<AnnouncementBarVariants['variant']>;

// What a button of the bar adds to the ghost look, so its hover and its focus ring show on the primary
// color too. The color under the icon is solid, because half of it over the primary color is hard to read on.
const ON_THE_BAR =
  'dark:hover:bg-muted group-data-[variant=primary]/announcement-bar:focus-visible:border-primary-foreground group-data-[variant=primary]/announcement-bar:focus-visible:ring-primary-foreground/50';

// The name stays the same when it is pressed, because a screen reader says that it is pressed.
@Component({
  selector: 'button[t0AnnouncementBarPause]',
  exportAs: 't0AnnouncementBarPause',
  imports: [LucidePause, LucidePlay],
  host: {
    '[hidden]': '!bar.state().rotates',
    '[attr.aria-label]': 'ariaLabel()',
    'data-variant': 'ghost',
    '[attr.data-size]': 'size()',
    '[class]': 'classes()',
  },
  template: `
    <span class="motion-swap">
      <svg lucidePause [attr.data-swap]="bar.state().paused ? 'out' : null" />
      <svg lucidePlay [attr.data-swap]="bar.state().paused ? null : 'out'" />
    </span>
  `,
})
export class AnnouncementBarPause {
  readonly size = input<ButtonSize>('icon-xs');
  readonly ariaLabel = input('Pause announcements', { alias: 'aria-label' });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly bar = inject(AnnouncementBar);

  readonly handle = usePrimitive(toggle, () => ({
    pressed: this.bar.state().paused,
    onPressedChange: (pressed, { reason, event, source, cancel }) => {
      if (!this.bar.handle.api.setPaused(pressed, { reason, event, source })) cancel();
    },
  }));
  readonly state = usePart(this.handle, 'root').state;

  protected readonly classes = computed(() =>
    override(cn(buttonVariants({ variant: 'ghost', size: this.size() }), ON_THE_BAR), this.userClass()),
  );
}

@Component({
  selector: 'button[t0AnnouncementBarClose]',
  exportAs: 't0AnnouncementBarClose',
  imports: [LucideX],
  hostDirectives: [
    {
      directive: ButtonPrimitive,
      inputs: ['disabled', 'focusableWhenDisabled', 'type', 'pendingAnnouncement', 'debug'],
      outputs: ['action'],
    },
  ],
  host: {
    '[attr.aria-label]': 'ariaLabel()',
    'data-variant': 'ghost',
    '[attr.data-size]': 'size()',
    '[class]': 'classes()',
  },
  template: `<svg lucideX />`,
})
export class AnnouncementBarClose {
  readonly size = input<ButtonSize>('icon-xs');
  readonly ariaLabel = input('Close announcements', { alias: 'aria-label' });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ButtonPrimitive).state;

  private readonly bar = inject(AnnouncementBar);

  protected readonly classes = computed(() =>
    override(cn(buttonVariants({ variant: 'ghost', size: this.size() }), ON_THE_BAR), this.userClass()),
  );

  constructor() {
    inject(ButtonPrimitive).action.subscribe(({ event, source }) =>
      this.bar.handle.api.close({ reason: 'close-press', event: event as MouseEvent, source }),
    );
  }
}

/** The messages. While they take turns they share one place, which is as high as the highest of them. */
@Directive({
  selector: '[t0AnnouncementBarContent]',
  host: { '[class]': 'classes()' },
})
export class AnnouncementBarContent {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  private readonly bar = inject(AnnouncementBar);

  readonly state = usePart(this.bar.handle, 'content').state;

  protected readonly classes = computed(() => {
    const start = this.bar.align() === 'start';
    return override(
      cn(
        'min-w-0 outline-none',
        this.bar.state().stacked ? 'grid gap-1' : 'motion-swap grid-cols-1',
        start ? 'flex-1 justify-items-start text-start' : 'justify-items-center text-center',
      ),
      this.userClass(),
    );
  });
}

@Directive({
  selector: '[t0AnnouncementBarItem]',
  host: { '[attr.data-value]': 'value() ?? null', '[class]': 'classes()' },
})
export class AnnouncementBarItem {
  /** Names the message for `item` and `itemChange` of the bar. */
  readonly value = input<string>();
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly #bar = inject(AnnouncementBar);
  readonly #place = `message-${this.#bar.made++}`;
  readonly key = computed(() => this.value() ?? this.#place);

  readonly state = usePart(this.#bar.handle, 'item', () => ({ value: this.key() })).state;

  protected readonly classes = computed(() =>
    override(
      cn(
        'min-w-0 text-balance [&_a]:font-medium [&_a]:underline [&_a]:underline-offset-3',
        // At the start the text keeps to the side of its icon on every line, as that of an alert does.
        this.#bar.align() === 'start'
          ? 'relative has-[>svg:first-child]:ps-5.5 [&>svg]:absolute [&>svg]:start-0 [&>svg]:top-[0.5lh] [&>svg]:-translate-y-1/2'
          : '[&>svg]:me-1.5 [&>svg]:inline [&>svg]:align-text-bottom',
      ),
      this.userClass(),
    ),
  );

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    // The bar does not see a message in the template of another component, and `motion-swap` hides no
    // element inside another one. Such a message would be drawn and never be in reach, so say it.
    afterNextRender(() => {
      if (this.#bar.items().includes(this) && host.parentElement?.dataset['slot'] === 'announcement-bar-content') return;
      throw new Error(
        't0AnnouncementBarItem must be a direct child of t0AnnouncementBarContent, in the same template as the bar. ' +
          'For a message in a component of yours, put it on the element of that component: <my-message t0AnnouncementBarItem>.',
      );
    });
  }
}

// `motion-fold` needs an element of its own, and the one in it, which is cut off as it closes, may
// have no border and no padding, or they would stay. So the bar that a person sees is inside both.
// `unsafe end` holds its lower edge in view as it closes, so it slides up and is not cut from below.
@Component({
  selector: '[t0AnnouncementBar]',
  exportAs: 't0AnnouncementBar',
  imports: [AnnouncementBarPause],
  host: {
    '[class]': '"motion-fold w-full"',
    // ui-sdk writes it too, a moment later. `injectMotion` reads the styles of this element, so without
    // it here a bar that starts open would fold open as the page loads.
    '[attr.data-open]': 'state().open ? "" : null',
    '[attr.align]': 'null',
    '[attr.aria-label]': 'state().open ? ariaLabel() : null',
  },
  template: `
    <div data-slot="announcement-bar-fold" class="[align-content:unsafe_end]" [attr.inert]="state().open ? null : ''">
      <div data-slot="announcement-bar-panel" [attr.data-variant]="variant()" [attr.data-align]="align()" [class]="classes()">
        <ng-content select="[t0AnnouncementBarContent]" />
        <div data-slot="announcement-bar-controls" [class]="endClasses()">
          @if (state().rotates && !ownPause()) {
            <button t0AnnouncementBarPause></button>
          }
          <ng-content />
        </div>
      </div>
    </div>
  `,
})
export class AnnouncementBar {
  readonly variant = input<AnnouncementBarVariant>('default');
  readonly align = input<AnnouncementBarAlign>('center');
  readonly ariaLabel = input('Announcement bar', { alias: 'aria-label' });
  /** How long each message stays, in milliseconds. With 0 they change only when you change them. */
  readonly interval = input(6000, { transform: numberAttribute });
  readonly open = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
  readonly defaultOpen = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
  readonly item = input<string>();
  readonly defaultItem = input<string>();
  readonly paused = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
  readonly defaultPaused = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
  /** Classes for the bar a person sees, which is inside the element that folds. */
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  readonly openChange = output<boolean>();
  readonly beforeOpenChange = output<AnnouncementBarOpenChange>();
  readonly itemChange = output<string>();
  readonly beforeItemChange = output<AnnouncementBarItemChange>();
  readonly pausedChange = output<boolean>();
  readonly beforePausedChange = output<AnnouncementBarPausedChange>();

  /** How many items were made so far. It gives an item without a `value` a key. */
  made = 0;

  // Angular writes the classes of `class="..."` on this element too, and they belong on the panel.
  readonly #motion = (() => {
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.className = '';
    return injectMotion();
  })();
  // The server does not know the motion settings, so the first render in the browser draws what it drew.
  readonly #ready = signal(false);
  /** @internal The messages the bar knows, in the order of the page. */
  readonly items = contentChildren(AnnouncementBarItem, { descendants: true });

  readonly handle = usePrimitive(announcementBar, () => ({
    open: this.open(),
    defaultOpen: this.defaultOpen(),
    item: this.item(),
    defaultItem: this.defaultItem(),
    paused: this.paused(),
    defaultPaused: this.defaultPaused(),
    items: this.items().map((item) => item.key()),
    interval: this.interval(),
    moving: !this.#ready() || this.#motion().mode === 'full',
    onOpenChange: (value, details) => {
      this.beforeOpenChange.emit({ ...details, value });
      if (!details.canceled) this.openChange.emit(value);
    },
    onItemChange: (value, details) => {
      this.beforeItemChange.emit({ ...details, value });
      if (!details.canceled) this.itemChange.emit(value);
    },
    onPausedChange: (value, details) => {
      this.beforePausedChange.emit({ ...details, value });
      if (!details.canceled) this.pausedChange.emit(value);
    },
  }));
  /** `open`, `item`, `paused`, `rotates` and `stacked`. */
  readonly state = usePart(this.handle, 'root').state;

  protected readonly ownPause = contentChild(AnnouncementBarPause);

  protected readonly classes = computed(() =>
    override(announcementBarVariants({ variant: this.variant(), align: this.align() }), this.userClass()),
  );
  protected readonly endClasses = computed(() => cn('flex items-center justify-end gap-1', this.align() === 'center' && 'flex-1'));

  constructor() {
    afterNextRender(() => this.#ready.set(true));
  }

  /** Shows the message after the one on show, and the first after the last. */
  next(): void {
    this.handle.api.next();
  }

  /** Shows the message before the one on show, and the last before the first. */
  previous(): void {
    this.handle.api.previous();
  }

  close(): void {
    this.handle.api.close();
  }
}
