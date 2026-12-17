import {
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  Injector,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  signal,
  untracked,
  viewChild,
  type OnChanges,
} from '@angular/core';
import { LucideX } from '@lucide/angular';
import {
  Dialog as DialogPrimitive,
  DialogBackdrop as DialogBackdropPrimitive,
  DialogClose as DialogClosePrimitive,
  DialogContent as DialogContentPrimitive,
  DialogDescription as DialogDescriptionPrimitive,
  DialogTitle as DialogTitlePrimitive,
  DialogTrigger as DialogTriggerPrimitive,
} from '@ui-sdk/angular/dialog';
import { createVelocityTracker, projectDistance } from '@ui-sdk/angular/gesture';
import { bindDrag, dragThreshold, isRTL } from '@ui-sdk/core';
import type { ClassValue } from 'clsx';
import { ButtonStyle, buttonVariants } from '@/components/ui/button/button';
import type { CardSize } from '@/components/ui/card/card';
import { motionOf } from '@/lib/motion-policy';
import { POPUP_CONTENT } from '@/lib/popup';
import { animateSpring, sampleSpring, springOf, type SampledSpring, type SpringAnimation } from '@/lib/spring';
import { cn, override } from '@/lib/utils';

// The panel is a ui-sdk dialog that lies at its final size from the start. A flight moves it between
// the box of the card and that size, and one number says how far it is: 0 is the card and 1 the panel.
// Everything that moves or fades is a function of that number, so a close halfway through the opening
// takes the number and its speed, and goes back with no jump.
//
// No text is scaled on the way. The box gets its real width and height in each frame, and what is in
// it keeps the layout it has at rest: that of the panel, and that of the card in a copy of the card.

// Flight -------------------------------------------------------------------------------------------

/** What one element looks like at a place of the flight. */
type Look = (at: number) => Keyframe;

interface Flight {
  readonly to: 0 | 1;
  readonly from: number;
  readonly spring: SampledSpring;
  /** Where a finger had pulled the panel when the flight began. It is gone when the flight ends. */
  readonly pull: Pull;
  readonly animations: Map<Element, Animation>;
}

interface Pull {
  readonly y: number;
  readonly scale: number;
}

interface Box {
  /** From the edge of the surface where a line starts, which is the right one in right to left. */
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

const NO_PULL: Pull = Object.freeze({ y: 0, scale: 1 });
const PIECE = 'data-quick-look';

const mix = (from: number, to: number, at: number) => from + (to - from) * at;
const px = (value: number) => `${value.toFixed(2)}px`;
const within = (value: number) => Math.min(1, Math.max(0, value));
/** The content of the panel comes in once the surface is under way, and that of the card is gone halfway. */
const fadeIn = (at: number) => within((at - 0.25) * 2);
const fadeOut = (at: number) => within(1 - at * 2);

const piecesOf = (root: Element) =>
  new Map([...root.querySelectorAll<HTMLElement>(`[${PIECE}]`)].map((element) => [element.getAttribute(PIECE)!, element]));
const holdsText = (element: Element) => !!element.textContent?.trim();

/** The box of a piece on its surface. For text it is that of the lines, and not of the block around them. */
function boxOf(piece: HTMLElement, surface: DOMRect, scale: number, rtl: boolean): Box {
  let rect = piece.getBoundingClientRect();
  if (holdsText(piece)) {
    const lines = piece.ownerDocument.createRange();
    lines.selectNodeContents(piece);
    rect = lines.getBoundingClientRect();
  }
  return {
    x: (rtl ? surface.right - rect.right : rect.left - surface.left) / scale,
    y: (rect.top - surface.top) / scale,
    width: rect.width / scale,
    height: rect.height / scale,
  };
}

/** The outermost elements that hold no piece. They fade, and the pieces do not fade with them. */
function othersOf(root: Element): Element[] {
  return [...root.children].flatMap((child) => {
    if (child.hasAttribute(PIECE)) return [];
    return child.querySelector(`[${PIECE}]`) ? othersOf(child) : [child];
  });
}

/** A copy of the card for the surface to carry. Nobody can reach it, and it takes no id or name from the page. */
function copyOf(card: HTMLElement): HTMLElement {
  const copy = card.cloneNode(true) as HTMLElement;
  for (const element of [copy, ...copy.querySelectorAll('*')]) {
    for (const name of ['id', 'name', 'for', 'autofocus', 'data-away']) element.removeAttribute(name);
  }
  copy.inert = true;
  copy.setAttribute('aria-hidden', 'true');
  copy.setAttribute('data-quick-look-copy', '');
  Object.assign(copy.style, {
    position: 'absolute',
    insetBlockStart: '0',
    insetInlineStart: '0',
    width: px(card.offsetWidth),
    height: px(card.offsetHeight),
    maxWidth: 'none',
    margin: '0',
    transform: 'none',
    translate: 'none',
    scale: 'none',
    transition: 'none',
    // The surface draws these.
    background: 'none',
    borderColor: 'transparent',
    boxShadow: 'none',
    outline: 'none',
  });
  return copy;
}

// Pull ---------------------------------------------------------------------------------------------

/** How far a release has to carry the panel, in px, to close it. */
const FAR = 120;
/** How fast a thrown panel would slow down, for each millisecond. */
const SLOWS = 0.99;
/** The most a pull shrinks the panel, and the distance in px at which it has shrunk by half of that. */
const SHRINK = 0.24;
const HALF = 400;
/** A press on one of these edits or chooses something, so it pulls nothing. */
const EDITS = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])';

// Parts --------------------------------------------------------------------------------------------

@Directive({
  selector: '[t0QuickLook]',
  exportAs: 't0QuickLook',
  hostDirectives: [
    {
      directive: DialogPrimitive,
      inputs: [
        'open',
        'defaultOpen',
        'modal',
        'closeOnOutsidePress',
        'dismissible',
        'persistentElements',
        'pendingAnnouncement',
        'presentation',
        'controller',
        'container',
        'debug',
      ],
      outputs: [
        'openChange',
        'beforeOpenChange',
        'openChangeComplete',
        'payloadChange',
        'beforePayloadChange',
        'dismissAttempt',
      ],
    },
  ],
})
export class QuickLook implements OnChanges {
  /** The one of the dialog. */
  readonly open = input<boolean>();

  /** The card adds itself, and so does the content. */
  card: HTMLElement | undefined;
  content: QuickLookContent | undefined;
  /** Whether the panel is out, so the place of the card is empty. */
  away = false;

  constructor() {
    const dialog = inject(DialogPrimitive);
    // ui-sdk waits for the animations of a close that start no later than the close.
    dialog.openChange.subscribe((open) => open || this.content?.leave());
    dialog.openChangeComplete.subscribe((open) => open || this.content?.landed());
  }

  // `openChange` is silent about a close that the app makes with `[open]`, and an effect is too late.
  ngOnChanges(): void {
    if (this.open() === false) this.content?.leave();
  }

  addCard(card: HTMLElement): () => void {
    this.card = card;
    card.toggleAttribute('data-away', this.away);
    return () => {
      if (this.card === card) this.card = undefined;
    };
  }

  /** Empties the place of the card, or fills it. It is written at once, so it is never a frame late. */
  setAway(away: boolean): void {
    this.away = away;
    this.card?.toggleAttribute('data-away', away);
  }
}

// The button in the title covers the card. `:where()` lifts every other control over it and leaves the
// position that a class of the control sets.
@Directive({
  selector: '[t0QuickLookCard]',
  host: { '[class]': 'classes()' },
})
export class QuickLookCard {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'motion-press relative isolate has-[>[data-quick-look]:first-child]:pt-0 data-away:opacity-0 [--motion-press-scale:1] has-[[data-slot=dialog-trigger]:active]:[--motion-press-scale:var(--motion-scale-press)] has-[[data-slot=dialog-trigger]:focus-visible]:outline-2 has-[[data-slot=dialog-trigger]:focus-visible]:outline-offset-2 has-[[data-slot=dialog-trigger]:focus-visible]:outline-ring [:where(&_:is(a,button,input,select,textarea,label):not([data-slot=dialog-trigger]))]:relative [:where(&_:is(a,button,input,select,textarea,label):not([data-slot=dialog-trigger]))]:z-1',
      this.userClass(),
    ),
  );

  constructor() {
    inject(DestroyRef).onDestroy(inject(QuickLook).addCard(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement));
  }
}

@Directive({
  selector: 'button[t0QuickLookTrigger]',
  hostDirectives: [
    {
      directive: DialogTriggerPrimitive,
      inputs: ['disabled', 'focusableWhenDisabled', 'payload', 'shortcut', 'controller'],
    },
  ],
  host: { 'data-quick-look': 'title', '[class]': 'classes()' },
})
export class QuickLookTrigger {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(DialogTriggerPrimitive).state;

  protected readonly classes = computed(() =>
    override('text-start outline-none after:absolute after:inset-0 after:touch-manipulation', this.userClass()),
  );
}

/** Pairs an element of the card with one of the content that has the same name. It moves from one place to the other. */
@Directive({
  selector: '[t0QuickLookShared]',
  host: { '[attr.data-quick-look]': 'name()' },
})
export class QuickLookShared {
  readonly name = input.required<string>({ alias: 't0QuickLookShared' });
}

@Directive({
  selector: '[t0QuickLookBackdrop]',
  hostDirectives: [DialogBackdropPrimitive],
  host: { '[class]': 'classes()' },
})
export class QuickLookBackdrop {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('cn-dialog-overlay fixed inset-0 data-nested:opacity-0', this.userClass()),
  );
}

// The panel is drawn as a card, so the two are one surface in every style. The element inside it is a
// card too, without the surface: it has the spacing of a card, and it scrolls. The close button comes
// first, so focus starts at the top and not at a link far down.
@Component({
  selector: '[t0QuickLookContent]',
  exportAs: 't0QuickLookContent',
  providers: [{ provide: POPUP_CONTENT, useExisting: forwardRef(() => QuickLookContent) }],
  imports: [DialogClosePrimitive, LucideX],
  hostDirectives: [
    {
      directive: DialogContentPrimitive,
      inputs: ['initialFocus', 'finalFocus', 'keepMounted', 'inline', 'container'],
    },
  ],
  host: { '[class]': 'classes()' },
  template: `
    @if (showCloseButton()) {
      <button uiDialogClose [class]="closeClasses">
        <svg lucideX />
        <span class="sr-only">{{ closeLabel() }}</span>
      </button>
    }
    <div
      #scroller
      data-slot="quick-look-scroller"
      [class]="scrollerClasses"
      [attr.data-size]="size()"
      [attr.tabindex]="scrolls() ? 0 : null"
    >
      <ng-content />
    </div>
  `,
})
export class QuickLookContent {
  /** The size of the card, for the same spacing. */
  readonly size = input<CardSize>('default');
  readonly showCloseButton = input(true, { transform: booleanAttribute });
  readonly closeLabel = input('Close');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(DialogContentPrimitive).state;

  protected readonly closeClasses = cn(
    buttonVariants({ variant: 'secondary', size: 'icon-sm' }),
    'cn-dialog-close z-1 after:absolute after:-inset-2',
  );
  protected readonly scrollerClasses = cn(
    'cn-card group/card flex flex-col min-h-0 grow overflow-x-hidden overflow-y-auto overscroll-contain has-[>[data-quick-look]:first-child]:pt-0 bg-transparent shadow-none ring-0 outline-none focus-visible:inset-ring-2 focus-visible:inset-ring-ring *:shrink-0',
  );
  // It fades only where nothing may move: the opacity it starts from is that of the movement, 0 or 1.
  protected readonly classes = computed(() =>
    override(
      'cn-card fixed top-[env(safe-area-inset-top)] bottom-[env(safe-area-inset-bottom)] start-0 end-0 m-auto flex h-fit flex-col gap-0 py-0 outline-none [--quick-look-width:30rem] w-[min(var(--quick-look-width),100%-1.5rem-env(safe-area-inset-left)-env(safe-area-inset-right))] max-h-[calc(100dvh-1.5rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] transition-opacity duration-motion-effects ease-motion-effects data-starting-style:opacity-[var(--motion-movement)] data-ending-style:opacity-[var(--motion-movement)]',
      this.userClass(),
    ),
  );

  /** Content that is taller than the panel. A key has to reach it, also where the browser gives a scroller no focus. */
  protected readonly scrolls = signal(false);

  readonly #root = inject(QuickLook);
  readonly #dialog = inject(DialogPrimitive);
  readonly #injector = inject(Injector);
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly scroller = viewChild.required<ElementRef<HTMLElement>>('scroller');

  #flight: Flight | undefined;
  #copy: HTMLElement | undefined;
  /** How far a finger has pulled the panel, and where on it the finger is, from its middle. */
  #pulled = 0;
  #grip = 0;
  #settle: SpringAnimation | undefined;
  /** The speed of a release that closes, in px per millisecond. */
  #thrown = 0;

  constructor() {
    let was: boolean | undefined;
    afterRenderEffect(() => {
      const { open } = this.state();
      untracked(() => {
        if (open === was) return;
        const first = was === undefined;
        was = open;
        if (open) this.scrolls.set(this.scroller().nativeElement.scrollHeight > this.scroller().nativeElement.clientHeight);
        // One that is open when the page loads has not come from its card.
        if (first) return open && this.#root.setAway(true);
        if (open) this.#fly(1);
      });
    });

    const root = this.#root;
    root.content = this;
    const listeners = new AbortController();
    const { signal: ended } = listeners;
    afterNextRender(() => {
      const view = this.#host.ownerDocument.defaultView!;
      const follow = () => this.#flight && this.#draw(this.#flight);
      view.addEventListener('resize', follow, { signal: ended });
      view.addEventListener('scroll', follow, { signal: ended, capture: true, passive: true });
      this.#bindPull(ended);
    });
    inject(DestroyRef).onDestroy(() => {
      listeners.abort();
      this.#rest();
      if (root.content === this) root.content = undefined;
      root.setAway(false);
    });
  }

  /** For `QuickLook`: the dialog closes now. */
  leave(): void {
    if (!this.#root.away || this.#flight?.to === 0) return;
    this.#fly(0);
    // An app that controls `open` may keep it open.
    afterNextRender(() => this.state().open && this.#flight?.to === 0 && this.#fly(1), { injector: this.#injector });
  }

  /** For `QuickLook`: the close is over. */
  landed(): void {
    if (this.state().open) return;
    this.#setAway(false);
    // The panel lies on the card until the page is drawn without it.
    afterNextRender(() => this.state().open || this.#rest(), { injector: this.#injector });
  }

  #fly(to: 0 | 1): void {
    // A sheet has a motion and a drag of its own.
    if (this.#isSheet()) return this.#setAway(to === 1);
    const { mode } = motionOf(this.#host);
    if (mode !== 'full') {
      this.#rest(to === 0);
      // It fades against the panel, which the stylesheet fades.
      const duration = mode === 'still' ? parseFloat(getComputedStyle(this.#host).transitionDuration) * 1000 : 0;
      this.#setAway(to === 1);
      if (duration > 0) this.#root.card?.animate?.({ opacity: to === 1 ? [1, 0] : [0, 1] }, { duration });
      return;
    }
    if (typeof this.#host.animate !== 'function') return this.#setAway(to === 1);

    const pull = this.#pullNow();
    const { value: from, velocity } = this.#now() ?? { value: 1 - to, velocity: this.#throwTo(pull) };
    // A turn keeps the animations. To ui-sdk one that is canceled has ended, so it would say that the
    // panel is open in the middle of the close.
    const animations = this.#flight?.animations ?? new Map<Element, Animation>();
    this.#drop();
    const spring = sampleSpring({ from, to, velocity, spring: springOf(this.#host, 'morph') });
    const flight: Flight = { to, from, spring, pull, animations };
    this.#flight = flight;
    this.#draw(flight);
    for (const animation of animations.values()) {
      // ui-sdk waits for what starts no earlier than the close. Set back while it runs, an animation has
      // a start time that Chromium rounds, often to just before that. Paused first, it has none yet.
      animation.pause();
      animation.effect!.updateTiming({ duration: spring.duration });
      animation.currentTime = 0;
      animation.play();
    }
    this.#setAway(true);
    if (to === 0) return;
    const { finished } = flight.animations.get(this.#host)!;
    finished.then(
      () => this.#flight === flight && this.#rest(),
      () => {},
    );
  }

  #isSheet(): boolean {
    return this.#host.getAttribute('data-presentation') === 'sheet';
  }

  /** Where the flight is now, and its speed. */
  #now() {
    const flight = this.#flight;
    const animation = flight?.animations.get(this.#host);
    return flight && animation && flight.spring.at(Number(animation.currentTime ?? 0));
  }

  /** The part of the speed of a release that goes toward the card, short of what would carry it past. */
  #throwTo(pull: Pull): number {
    const thrown = this.#thrown;
    this.#thrown = 0;
    const card = this.#root.card?.getBoundingClientRect();
    if (!thrown || !card) return 0;
    const panel = this.#host.getBoundingClientRect();
    const away = card.top + card.height / 2 - (panel.top + panel.height / 2);
    const { response } = springOf(this.#host, 'morph');
    return away > pull.y ? Math.max(-thrown / away, (-2 * Math.PI) / (response * 1000)) : 0;
  }

  /** Writes the flight from the places as they are now. It goes on at the time it has. */
  #draw(flight: Flight): void {
    const { animations, spring } = flight;
    // The places are read without the flight on them.
    for (const animation of animations.values()) (animation.effect as KeyframeEffect).setKeyframes([]);
    for (const [element, look] of this.#looks(flight)) {
      const frames = spring.values.map(look);
      const animation = animations.get(element);
      if (animation) (animation.effect as KeyframeEffect).setKeyframes(frames);
      // The end holds until ui-sdk has taken the panel off the page.
      else animations.set(element, element.animate(frames, { duration: spring.duration, fill: 'both', id: 't0-quick-look' }));
    }
  }

  #looks({ from, to, pull }: Flight): Map<Element, Look> {
    const host = this.#host;
    const scroller = this.scroller().nativeElement;
    const { card } = this.#root;
    const looks = new Map<Element, Look>();
    const left = (at: number) => (from === to ? 0 : (to - at) / (to - from));
    const place = card?.getBoundingClientRect();
    // The card has gone from the page, or is not displayed.
    if (!card || !place?.width) {
      return looks.set(host, (at) => ({ opacity: within(at), translate: `0px ${px(pull.y * left(at))}`, scale: mix(1, pull.scale, left(at)) }));
    }

    const rtl = isRTL(host);
    const start = rtl ? -1 : 1;
    const panel = host.getBoundingClientRect();
    // A pressed card is a little smaller than its layout.
    const pressed = place.width / card.offsetWidth;
    const [x, y] = [place.left + place.width / 2 - panel.left - panel.width / 2, place.top + place.height / 2 - panel.top - panel.height / 2];
    const radius = [card, host].map((element) => parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0) as [number, number];
    const [width, height] = [card.offsetWidth, card.offsetHeight];
    looks.set(host, (at) => ({
      translate: `${px(mix(x, 0, at))} ${px(mix(y, 0, at) + pull.y * left(at))}`,
      scale: mix(pressed, 1, at) * mix(1, pull.scale, left(at)),
      width: px(mix(width, panel.width, at)),
      height: px(mix(height, panel.height, at)),
      maxHeight: 'none',
      borderRadius: px(mix(...radius, at)),
    }));
    const inside = { width: px(scroller.offsetWidth), height: px(scroller.offsetHeight), flex: 'none' };
    looks.set(scroller, () => inside);

    if (!this.#copy) {
      this.#copy = copyOf(card);
      // Under the content, so a picture that grows covers what is beside it on the card.
      scroller.before(this.#copy);
    }
    const copy = this.#copy;
    looks.set(copy, (at) => ({ opacity: fadeOut(at) }));
    const [onCard, onCopy] = [piecesOf(card), piecesOf(copy)];
    const others = [...othersOf(scroller), ...[...host.children].filter((child) => child !== scroller && child !== copy)];
    /** How far the end of each piece is from where it rests in the panel, in the order of the page. */
    const ends: [piece: Element, distance: number][] = [];
    for (const [name, piece] of piecesOf(scroller)) {
      const twin = onCard.get(name);
      const ghost = onCopy.get(name);
      if (!twin?.getClientRects().length || !ghost) {
        others.push(piece);
        continue;
      }
      const a = boxOf(twin, place, pressed, rtl);
      const b = boxOf(piece, panel, 1, rtl);
      ends.push([piece, a.y + a.height - b.y - b.height]);
      const text = holdsText(piece);
      // The same lines in both, or a picture, stay solid. Text that breaks in other places changes over on the way.
      const same = !text || (Math.abs(a.width - b.width) < 1 && Math.abs(a.height - b.height) < 1);
      ghost.style.visibility = same ? 'hidden' : '';
      const moved = (at: number) => `${px((a.x - b.x) * start * at)} ${px((a.y - b.y) * at)}`;
      looks.set(ghost, (at) => ({ translate: moved(-at) }));
      if (text) {
        looks.set(piece, (at) => ({ translate: moved(1 - at), ...(same ? {} : { opacity: fadeIn(at) }) }));
        continue;
      }
      // The margins take up what the picture gives, so nothing beside it moves.
      const style = getComputedStyle(piece);
      const [end, bottom] = [parseFloat(style.marginInlineEnd) || 0, parseFloat(style.marginBlockEnd) || 0];
      looks.set(piece, (at) => {
        const [width, height] = [mix(a.width, b.width, at), mix(a.height, b.height, at)];
        return {
          translate: moved(1 - at),
          width: px(width),
          height: px(height),
          marginInlineEnd: px(end + b.width - width),
          marginBlockEnd: px(bottom + b.height - height),
        };
      });
    }
    for (const other of others) {
      const opacity = Number(getComputedStyle(other).opacity);
      // What follows a piece keeps its distance to it.
      const [, y] = ends.filter(([piece]) => piece.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING).at(-1) ?? [other, 0];
      looks.set(other, (at) => ({ opacity: opacity * fadeIn(at), translate: `0px ${px(y * (1 - at))}` }));
    }
    return looks;
  }

  #setAway(away: boolean): void {
    this.#root.setAway(away);
    // A transition of the card would show it on the way, beside the panel.
    for (const animation of this.#root.card?.getAnimations?.() ?? []) {
      if ((animation as Partial<CSSTransition>).transitionProperty === 'opacity') animation.cancel();
    }
  }

  /** Takes the flight off the page. */
  #rest(keepPull = false): void {
    const flight = this.#flight;
    this.#flight = undefined;
    flight?.animations.forEach((animation) => animation.cancel());
    this.#copy?.remove();
    this.#copy = undefined;
    if (!keepPull) this.#drop();
  }

  // The pull of a finger.

  #pullNow(): Pull {
    const flight = this.#flight;
    if (flight) {
      const left = flight.from === flight.to ? 0 : (flight.to - this.#now()!.value) / (flight.to - flight.from);
      return { y: flight.pull.y * left, scale: mix(1, flight.pull.scale, left) };
    }
    if (!this.#pulled) return NO_PULL;
    const scale = motionOf(this.#host).mode === 'full' ? 1 - (SHRINK * this.#pulled) / (this.#pulled + HALF) : 1;
    // What is under the finger stays under it.
    return { y: this.#pulled + this.#grip * (1 - scale), scale };
  }

  #pull(distance: number): void {
    this.#pulled = Math.max(0, distance);
    const { y, scale } = this.#pullNow();
    this.#host.style.translate = `0 ${px(y)}`;
    this.#host.style.scale = `${scale}`;
  }

  #drop(): void {
    this.#settle?.stop();
    this.#settle = undefined;
    this.#pulled = 0;
    this.#host.style.translate = this.#host.style.scale = '';
  }

  /** A finger that starts at the top of the content and moves down pulls the panel. Any other one scrolls. */
  #bindPull(signal: AbortSignal): void {
    const host = this.#host;
    let press: PointerEvent | undefined;
    let pulling = false;
    let stop = () => {};
    const down = (x: number, y: number) => y > 0 && y > Math.abs(x);

    // A browser gives a finger to the element it went down on. Given back, only a control that takes
    // the pointer for itself, such as a slider, holds it.
    const pathOf = (target: EventTarget | null) => {
      const path: Element[] = [];
      for (let element = target as Element | null; element && element !== host; element = element.parentElement) path.push(element);
      return path;
    };
    host.addEventListener(
      'pointerdown',
      (event) => {
        const target = event.target as Element;
        if (event.pointerType === 'touch' && target.hasPointerCapture?.(event.pointerId)) target.releasePointerCapture(event.pointerId);
      },
      { capture: true, signal },
    );
    host.addEventListener(
      'pointerdown',
      (event) => {
        if (event.pointerType !== 'touch' || this.#isSheet() || !event.isPrimary || !this.state().open || this.#flight) return;
        const path = pathOf(event.target);
        if ((event.target as Element).closest(EDITS) || path.some((element) => element.scrollTop > 0)) return;
        stop();
        press = event;
        pulling = false;
        const speed = createVelocityTracker();
        let before = 0;
        stop = bindDrag(host, event, {
          threshold: dragThreshold,
          cancelOnEscape: true,
          onStart: (move) => {
            if (!down(move.clientX - event.clientX, move.clientY - event.clientY) || path.some((element) => element.hasPointerCapture(event.pointerId))) {
              press = undefined;
              return false;
            }
            pulling = true;
            // Caught on its way back, it stays where it is.
            this.#settle?.stop();
            before = this.#pulled - dragThreshold;
            if (!this.#pulled) {
              const { top, height } = host.getBoundingClientRect();
              this.#grip = event.clientY - top - height / 2;
            }
            speed.reset();
            return true;
          },
          onMove: ({ y, event: move }) => {
            this.#pull(before + y - event.clientY);
            speed.add(move.timeStamp, this.#pulled);
          },
          onEnd: (up, canceled) => {
            press = undefined;
            if (!pulling) return;
            pulling = false;
            this.#release(canceled ? 0 : speed.velocity(up.timeStamp), canceled, up);
          },
        });
      },
      { signal },
    );
    // Without this the browser takes the finger for a scroll that has nowhere to go.
    host.addEventListener(
      'touchmove',
      (event) => {
        const touch = event.touches[0];
        if (!press || !touch || event.touches.length > 1 || !event.cancelable) return;
        if (pulling || down(touch.clientX - press.clientX, touch.clientY - press.clientY)) event.preventDefault();
      },
      { passive: false, signal },
    );
    signal.addEventListener('abort', () => stop());
  }

  #release(velocity: number, canceled: boolean, event: PointerEvent): void {
    if (!this.state().open) return;
    if (!canceled && velocity >= 0 && this.#pulled + projectDistance(velocity, SLOWS) > FAR) {
      if (this.#dialog.dismissible() === false) {
        this.#dialog.dismissAttempt.emit({ reason: 'swipe', event });
      } else {
        this.#thrown = velocity;
        const closed = this.#dialog.handle.api.close({ reason: 'swipe', event });
        this.#thrown = 0;
        if (closed) return;
      }
    }
    this.#settle = animateSpring({
      from: this.#pulled,
      to: 0,
      velocity,
      spring: springOf(this.#host),
      onUpdate: (value) => this.#pull(value),
      onRest: () => this.#drop(),
    });
  }
}

@Directive({
  selector: '[t0QuickLookTitle]',
  hostDirectives: [DialogTitlePrimitive],
  host: { 'data-quick-look': 'title', '[class]': 'classes()' },
})
export class QuickLookTitle {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('cn-card-title font-heading', this.userClass()));
}

@Directive({
  selector: '[t0QuickLookDescription]',
  hostDirectives: [DialogDescriptionPrimitive],
  host: { 'data-quick-look': 'description', '[class]': 'classes()' },
})
export class QuickLookDescription {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('cn-card-description', this.userClass()));
}

@Directive({
  selector: '[t0QuickLookClose]',
  hostDirectives: [
    { directive: DialogClosePrimitive, inputs: ['value'], outputs: ['action'] },
    { directive: ButtonStyle, inputs: ['variant', 'size', 'class'] },
  ],
})
export class QuickLookClose {}
