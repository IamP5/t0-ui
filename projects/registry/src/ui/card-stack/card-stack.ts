import {
  DestroyRef,
  Directive,
  ElementRef,
  Injector,
  afterNextRender,
  afterRenderEffect,
  computed,
  contentChildren,
  forwardRef,
  inject,
  input,
  output,
  signal,
  untracked,
  type OnInit,
  type Signal,
} from '@angular/core';
import { usePart, usePrimitive } from '@ui-sdk/angular/primitive';
import {
  animateIn,
  announce,
  createChange,
  css,
  definePrimitive,
  isComposing,
  live,
  prepareAnnouncements,
  type ChangeDetails,
} from '@ui-sdk/core';
import type { ClassValue } from 'clsx';
import { Drag, provideDrag, type DragEnd, type DragPoint, type DragState } from '@/lib/gesture';
import { motionOf } from '@/lib/motion-policy';
import { override } from '@/lib/utils';

/** Where a card leaves to. It is the side of the screen, also in right to left. */
export type CardStackDirection = 'left' | 'right';

/** A card that was dismissed. `value` is the one of its `t0CardStackItem`. */
export interface CardStackDismissal {
  readonly value: string;
  readonly direction: CardStackDirection;
}

export type CardStackDismissReason =
  | 'swipe'
  /** An arrow key on the card. */
  | 'list-navigation'
  /** A call of `swipe()`. */
  | 'imperative';
/** What `(dismiss)` emits before a card leaves. `cancel()` keeps the card. */
export type CardStackDismiss = ChangeDetails<CardStackDismissReason> & CardStackDismissal;

interface CardStackOptions {
  items?: readonly string[];
  dismissed?: readonly CardStackDismissal[];
  defaultDismissed?: readonly CardStackDismissal[];
  onDismissedChange?: (dismissed: readonly CardStackDismissal[], details: ChangeDetails<CardStackDismissReason | 'undo'>) => void;
}

const NONE: readonly CardStackDismissal[] = [];

/** How far a release has to carry a card before it leaves, as a part of its width, and at most in px. */
const THRESHOLD = 0.4;
const FARTHEST = 160;
/** Where a card that left comes to rest, in widths of the card. It has faded out before it is there. */
const AWAY = 1.6;

const sideOf = (x: number): CardStackDirection => (x < 0 ? 'left' : 'right');
const remainingOf = (items: readonly string[], dismissed: readonly CardStackDismissal[]) =>
  items.filter((item) => !dismissed.some(({ value }) => value === item));
/** The ones whose card is in the list. An app that owns the list may keep the others, as its record. */
const presentOf = (items: readonly string[], dismissed: readonly CardStackDismissal[]) =>
  dismissed.every(({ value }) => items.includes(value)) ? dismissed : dismissed.filter(({ value }) => items.includes(value));
const isEmpty = ({ items, dismissed }: { items: readonly string[]; dismissed: readonly CardStackDismissal[] }) =>
  items.length > 0 && !remainingOf(items, dismissed).length;

export const cardStack = definePrimitive({
  name: 'card-stack',
  options: { items: 'list', dismissed: 'value', defaultDismissed: 'value', onDismissedChange: 'callback' },
  controlled: ['dismissed'],
  state: (options: CardStackOptions) => ({
    items: options.items ?? [],
    dismissed: options.dismissed ?? options.defaultDismissed ?? NONE,
    /** How far the top card is on its way out, from 0 to 1, or null while nobody holds it. */
    pull: null as number | null,
  }),
  live: ['pull'],
  sync: (options) => ({ items: options.items ?? [], ...(options.dismissed && { dismissed: options.dismissed }) }),
  api: (context) => {
    const { store } = context;
    const change = createChange(context);
    const top = () => remainingOf(store.get().items, store.get().dismissed)[0];

    // A card that the app takes out of the list is forgotten. One that comes back starts on the stack.
    let known = store.get().items;
    context.onOptions(({ items = [], dismissed }) => {
      const gone = known.filter((item) => !items.includes(item));
      known = items;
      if (dismissed || !gone.length) return;
      const kept = store.get().dismissed.filter(({ value }) => !gone.includes(value));
      if (kept.length < store.get().dismissed.length) store.set({ dismissed: kept });
    });

    // ui-sdk reads the kind of pointer from the event of a change. It takes the release of a mouse, which
    // has no pressure, for a press that no person made. So a swipe passes on the press it began with.
    let press: PointerEvent | undefined;
    const dismiss = (direction: CardStackDirection, reason: CardStackDismissReason, event?: Event): boolean => {
      const value = top();
      if (value === undefined) return false;
      return change('dismissed', [...store.get().dismissed, { value, direction }], { reason, event } as never);
    };
    const last = () => presentOf(store.get().items, store.get().dismissed).at(-1);
    const undo = (reason: 'undo' | 'imperative', event?: Event): boolean => {
      const back = last();
      return !!back && change('dismissed', store.get().dismissed.filter((one) => one !== back), { reason, event } as never);
    };

    return {
      release: (direction: CardStackDirection) => dismiss(direction, 'swipe', press),
      pressed: (event: PointerEvent) => void (press = event),
      swipe(direction: CardStackDirection): boolean {
        if (direction !== 'left' && direction !== 'right') throw new Error(`A card leaves to "left" or "right", not to ${JSON.stringify(direction)}.`);
        return dismiss(direction, 'imperative');
      },
      undo: () => undo('imperative'),
      reset: (): boolean => !!last() && change('dismissed', NONE, { reason: 'imperative' }),
      pull: (pull: number | null) => store.set({ pull }),
      keydown(event: KeyboardEvent, el: HTMLElement): void {
        const on = event.target as HTMLElement;
        const card = on.hasAttribute('data-card-stack-item') && on.closest('[data-slot="card-stack"]') === el;
        if (on !== el && !(card && on.getAttribute('data-value') === top())) return;
        if (event.ctrlKey || event.metaKey || event.altKey || isComposing(event)) return;
        const direction = event.key === 'ArrowLeft' ? 'left' : event.key === 'ArrowRight' ? 'right' : undefined;
        if (direction ? top() === undefined : event.key !== 'Backspace' || !last()) return;
        event.preventDefault();
        event.stopPropagation();
        // A key that stays down takes one card, and not the whole stack.
        if (event.repeat) return;
        if (direction) dismiss(direction, 'list-navigation', event);
        else undo('undo', event);
      },
    };
  },
  slots: (slot) => ({
    root: slot<object, { dismissed: readonly CardStackDismissal[]; empty: boolean }>({
      role: 'group',
      state: (state) => ({ dismissed: presentOf(state.items, state.dismissed), empty: isEmpty(state) }),
      attrs: (state) => ({
        // It takes the focus of the last card.
        tabindex: '-1',
        'data-empty': isEmpty(state) ? '' : undefined,
      }),
      live: live((state) => ({
        'data-dragging': state.pull === null ? undefined : '',
        style: css({ '--card-stack-pull': String(state.pull ?? 0) }),
      })),
      on: { pointerdown: (event, { api }) => api.pressed(event) },
      bind: (el, { api }) => {
        prepareAnnouncements(el.ownerDocument);
        // `Drag` takes the arrow keys of a card, so the stack hears them before it does.
        const keydown = (event: KeyboardEvent) => api.keydown(event, el);
        el.addEventListener('keydown', keydown, true);
        return () => el.removeEventListener('keydown', keydown, true);
      },
    }),
  }),
  agent: { actions: ['swipe', 'undo', 'reset'] },
});

const CONTROLS = 'a[href], button:not(:disabled), input:not(:disabled, [type="hidden"]), [tabindex]:not([tabindex="-1"])';

// The cards lie in one grid cell, so the stack is as high as its tallest card, and keeps that height
// while they go. It clips at its sides, as a card that leaves would make the page scroll sideways.
// `--card-stack-bleed` is how far past the cards that is.
@Directive({
  selector: '[t0CardStack]',
  exportAs: 't0CardStack',
  host: { '[class]': 'classes()' },
})
export class CardStack {
  /** The cards that left, the first one first. Bind it to own them. */
  readonly dismissed = input<readonly CardStackDismissal[]>();
  readonly defaultDismissed = input<readonly CardStackDismissal[]>();
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  /** A card is about to leave. */
  readonly dismiss = output<CardStackDismiss>();
  readonly dismissedChange = output<readonly CardStackDismissal[]>();

  private readonly found: Signal<readonly CardStackItem[]> = contentChildren(forwardRef(() => CardStackItem), { descendants: true });
  /** A template that reads the stack above its cards asks before they have their `value`. */
  private readonly cards = computed(() => this.found().filter((card) => card.named()));
  private readonly values = computed(() => this.cards().map((card) => card.value()));

  readonly handle = usePrimitive(cardStack, () => ({
    items: this.values(),
    dismissed: this.dismissed(),
    defaultDismissed: this.defaultDismissed(),
    onDismissedChange: (dismissed, details) => {
      const focused = this.#host.contains(this.#host.ownerDocument.activeElement);
      const last = dismissed.at(-1);
      if (last && this.remaining().includes(last.value)) {
        this.dismiss.emit({ ...(details as ChangeDetails<CardStackDismissReason>), ...last });
      }
      if (details.canceled) return;
      this.#change = { focused };
      this.dismissedChange.emit(dismissed);
    },
  }));
  readonly state = usePart(this.handle, 'root').state;

  /** The cards that left, the first one first. */
  readonly history = computed(() => this.state().dismissed);
  /** The values of the cards on the stack, the top one first. */
  readonly remaining = computed(() => remainingOf(this.values(), this.history()));

  /** Whether the stack has cards and all of them left. */
  readonly empty = computed(() => this.state().empty);

  /** Whether the stack is on the page, so that a card which comes now fades in. */
  ready = false;

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** The change that is not on the page yet, and whether focus was in the stack before it. */
  #change: { readonly focused: boolean } | undefined;

  // `--card-stack-duration` is the time the cards under the top one take to rise. While a pointer
  // holds the top card they follow it, with the short timing that takes the steps out of it.
  protected readonly classes = computed(() =>
    override(
      'group/card-stack relative isolate mx-[calc(var(--card-stack-bleed)*-1)] grid w-[calc(100%+var(--card-stack-bleed)*2)] grid-cols-1 justify-items-center overflow-x-clip px-(--card-stack-bleed) pb-[calc(var(--card-stack-peek)*2)] *:col-start-1 *:row-start-1 [--card-stack-bleed:--spacing(4)] [--card-stack-duration:var(--motion-duration-spatial)] [--card-stack-ease:var(--motion-ease-spatial)] [--card-stack-peek:--spacing(3)] [--card-stack-shrink:0.05] data-dragging:[--card-stack-duration:var(--motion-duration-effects)] data-dragging:[--card-stack-ease:var(--motion-ease-effects)]',
      this.userClass(),
    ),
  );

  constructor() {
    afterRenderEffect(() => {
      this.remaining();
      this.history();
      untracked(() => this.#follow());
    });
  }

  /** Sends the top card away. Returns whether there was one and `(dismiss)` let it go. */
  swipe(direction: CardStackDirection): boolean {
    return this.handle.api.swipe(direction);
  }

  /** Brings the last card back. Returns whether one came back. */
  undo(): boolean {
    return this.handle.api.undo();
  }

  /** Brings every card back. Returns whether one came back. */
  reset(): boolean {
    return this.handle.api.reset();
  }

  /**
   * A card that left is `inert`, and the browser drops the focus it holds. The next card takes it, and
   * a screen reader reads its name. With the focus elsewhere, such as on a button, the name is announced.
   */
  #follow(): void {
    this.ready = true;
    const change = this.#change;
    this.#change = undefined;
    const doc = this.#host.ownerDocument;
    const active = doc.activeElement;
    const top = this.cards().find((card) => card.index() === 0)?.element;
    const lost =
      (change?.focused && (!active || active === doc.body || active === this.#host)) ||
      this.cards().some(({ element }) => element !== top && element.contains(active));
    if (lost) {
      const control = [...this.#host.querySelectorAll<HTMLElement>(CONTROLS)].find((element) => !element.closest('[inert]'));
      (top ?? control ?? this.#host).focus({ preventScroll: true });
    } else if (change && top && !top.contains(active)) {
      const label = top.getAttribute('aria-label') ?? doc.getElementById(top.getAttribute('aria-labelledby') ?? '')?.textContent?.trim();
      if (label) announce(label, { doc });
    }
  }
}

// `Drag` writes `--motion-x` and `motion-follow` draws it. The place in the stack is in `--motion-y`
// and in the scale, so a card that goes and the ones that rise share no property. The angle is the
// one of a line from the card to a point 900px away, which CSS reads from the distance on each frame.
// The time is times `--motion-movement`, so that the scale jumps too under reduced motion.
//
// A card on its way out or back covers the next one, so it stays opaque until it is half off and is
// gone at its whole width. The distance says how much of it shows, and not the time. `data-settling`
// is there while the spring of `Drag` runs. Under reduced motion it never is, and the card fades by time.
@Directive({
  selector: '[t0CardStackItem]',
  exportAs: 't0CardStackItem',
  hostDirectives: [Drag],
  providers: [provideDrag({ snapPoints: [0] })],
  host: {
    'data-card-stack-item': '',
    '[attr.data-value]': 'value()',
    '[attr.data-direction]': 'dismissal() ?? pulled()',
    '[attr.data-dismissed]': "dismissal() ? '' : null",
    '[attr.inert]': "index() === 0 ? null : ''",
    '[attr.aria-hidden]': "index() === 0 ? null : 'true'",
    '[style.--card-stack-index]': 'index()',
    '[class]': 'classes()',
  },
})
export class CardStackItem implements OnInit {
  /** Tells this card from the others. */
  readonly value = input.required<string>();
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  /** Whether `value` is there. */
  readonly named = signal(false);
  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #stack = inject(CardStack);
  readonly #drag = inject(Drag);
  readonly #injector = inject(Injector);

  /** Where the card left to, or null while it is on the stack. */
  readonly dismissal = computed(() => this.#stack.history().find(({ value }) => value === this.value())?.direction ?? null);
  /** The place on the stack: 0 on top, and below 0 for a card that left. */
  readonly index = computed(() => {
    const at = this.#stack.remaining().indexOf(this.value());
    return at >= 0 ? at : this.#stack.history().findIndex(({ value }) => value === this.value()) - this.#stack.history().length;
  });
  /** Where a slow release would send the card that a pointer holds now. */
  protected readonly pulled = signal<CardStackDirection | null>(null);

  /** Where the card was last sent. */
  #sent: CardStackDirection | null | undefined;
  #placing = false;
  #pulling = false;

  protected readonly classes = computed(() =>
    override(
      'motion-presence motion-fade motion-follow relative z-[calc(var(--card-stack-index)*-1)] grid w-full origin-bottom scale-[calc(1-var(--card-stack-depth)*var(--card-stack-shrink))] cursor-grab opacity-[min(3-var(--card-stack-depth),var(--card-stack-fade))] outline-none focus-visible:*:ring-2 focus-visible:*:ring-ring dark:focus-visible:*:ring-ring data-dismissed:not-data-settling:opacity-0 data-dragging:cursor-grabbing [--card-stack-depth:max(0,min(var(--card-stack-index),3)-var(--card-stack-pull,0)*var(--motion-movement)*0.4)] [--motion-duration:calc(var(--card-stack-duration)*var(--motion-movement))] data-dismissed:[--motion-duration:var(--motion-duration-moderate)] data-settling:[--motion-duration:0s] [--card-stack-fade:calc(2-tan(atan2(max(var(--motion-x,0px),var(--motion-x,0px)*-1),var(--card-stack-width,100vw)))*2)] [--motion-ease:var(--card-stack-ease)] [--motion-rotate:atan2(var(--motion-x,0px)*var(--motion-movement),900px)] [--motion-y:calc(var(--card-stack-depth)*var(--card-stack-peek))]',
      this.userClass(),
    ),
  );

  constructor() {
    this.#drag.dragStart.subscribe(() => this.#measure());
    this.#drag.dragMove.subscribe((state) => this.#pull(state));
    this.#drag.dragEnd.subscribe((end) => this.#release(end));
    this.#drag.settle.subscribe((point) => this.#rest(point));
    afterRenderEffect(() => {
      const to = this.dismissal();
      untracked(() => this.#send(to));
    });
    // The app put this card on a stack that is on the page already.
    if (this.#stack.ready) afterNextRender(() => motionOf(this.element).mode !== 'instant' && animateIn(this.element));
    // The app may take the card out while a pointer holds it, and then the drag never ends.
    inject(DestroyRef).onDestroy(() => this.#pulling && this.#stack.handle.api.pull(null));
  }

  ngOnInit(): void {
    this.named.set(true);
  }

  /** The width that the opacity of the card is measured against. */
  #measure(): void {
    this.element.style.setProperty('--card-stack-width', `${this.element.offsetWidth}px`);
  }

  #away(to: CardStackDirection): number {
    return (to === 'left' ? -AWAY : AWAY) * this.element.offsetWidth;
  }

  #threshold(): number {
    return Math.min(this.element.offsetWidth * THRESHOLD, FARTHEST);
  }

  #pull({ x }: DragState): void {
    const part = Math.min(Math.abs(x) / (this.#threshold() || 1), 1);
    this.#pulling = true;
    this.#stack.handle.api.pull(part);
    this.pulled.set(part === 1 ? sideOf(x) : null);
  }

  #release({ canceled, x, projected }: DragEnd): void {
    this.#pulling = false;
    this.#stack.handle.api.pull(null);
    this.pulled.set(null);
    if (canceled || this.index() !== 0) return;
    const to = sideOf(x);
    // A throw back over the stack brings the card home, however far it would go on the other side.
    if (sideOf(projected.x) !== to || Math.abs(projected.x) < this.#threshold()) return;
    if (!this.#stack.handle.api.release(to)) return;
    this.#send(to);
    // An app that owns `[dismissed]` has answered by then. Where it keeps the card, the card comes home.
    afterNextRender(() => this.#send(this.dismissal()), { injector: this.#injector });
  }

  #send(to: CardStackDirection | null): void {
    const before = this.#sent;
    if (to === before) return;
    this.#sent = to;
    if (before === undefined) return;
    this.#measure();
    const full = motionOf(this.element).mode === 'full';
    const { x } = this.#drag.state();
    // Under reduced motion the card fades where it is.
    if (to) this.#drag.moveTo(full ? this.#away(to) : x, { instant: !full });
    else {
      // A card that was gone when the page opened has never moved.
      if (full && !x) this.#place(this.#away(before!));
      this.#drag.moveTo(0);
    }
  }

  #place(x: number): void {
    this.#placing = true;
    this.#drag.moveTo(x, { instant: true });
    this.#placing = false;
  }

  /** An agent moves a card with `moveTo()`. The same distance as that of a pointer decides. */
  #rest(point: DragPoint): void {
    const x = Number(point);
    if (this.#placing || this.#sent || !x) return;
    if (Math.abs(x) < this.#threshold() || !this.#stack.swipe(sideOf(x))) this.#drag.moveTo(0);
  }
}
