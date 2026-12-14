import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  Directive,
  TemplateRef,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { LucidePause, LucidePlay } from '@lucide/angular';
import { usePart, usePrimitive } from '@ui-sdk/angular/primitive';
import { createChange, definePrimitive, isRTL, type ChangeDetails } from '@ui-sdk/core';
import { toggle } from '@ui-sdk/core/toggle';
import type { ClassValue } from 'clsx';
import { buttonVariants, type ButtonSize, type ButtonVariant } from '@/components/ui/button/button';
import { injectMotion } from '@/lib/motion-policy';
import { cn, override } from '@/lib/utils';

/** Where the content moves to. `start` is the left in left to right text, and the right in right to left text. */
export type MarqueeDirection = 'start' | 'end' | 'up' | 'down';
export type MarqueeOrientation = 'horizontal' | 'vertical';
export type MarqueePausedChangeReason = 'press' | 'imperative';
export type MarqueePausedChange = ChangeDetails<MarqueePausedChangeReason> & { value: boolean };

interface MarqueeOptions {
  paused?: boolean;
  defaultPaused?: boolean;
  moving?: boolean;
  orientation?: MarqueeOrientation;
  fade?: boolean;
  onPausedChange?: (paused: boolean, details: ChangeDetails<MarqueePausedChangeReason>) => void;
}

const optionalBoolean = (value: unknown) => (value === undefined ? undefined : booleanAttribute(value));
/** How much of the viewport each end fades, as `mask-x-from-92%` and `mask-y-from-92%` do. */
const FADE = 0.08;

const holds = (box: DOMRect, x: number, y: number) => x >= box.left && x < box.right && y >= box.top && y < box.bottom;

// The track holds the content and a copy of it, and moves by the length of one. The copy is inert,
// so a link in it takes no press and no focus. Both look the same, so the two can change places
// without a person seeing it: the content goes to where the pointer or the focus is.
export const marquee = definePrimitive({
  name: 'marquee',
  options: {
    paused: 'boolean',
    defaultPaused: 'boolean',
    moving: 'boolean',
    orientation: 'string',
    fade: 'boolean',
    onPausedChange: 'callback',
  },
  controlled: ['paused'],
  state: (options: MarqueeOptions) => ({
    paused: options.paused ?? options.defaultPaused ?? false,
    /** False under reduced motion and at level none. The content is then a strip that scrolls. */
    moving: options.moving ?? true,
    orientation: options.orientation ?? 'horizontal',
    fade: options.fade ?? false,
  }),
  sync: (options) => ({
    ...(options.paused === undefined ? {} : { paused: options.paused }),
    moving: options.moving ?? true,
    orientation: options.orientation ?? 'horizontal',
    fade: options.fade ?? false,
  }),
  api: (context) => {
    const change = createChange(context);
    const track = () => context.element('viewport')?.firstElementChild as HTMLElement | null | undefined;
    const trade = (on?: boolean) => track()?.toggleAttribute('data-swapped', on);

    return {
      setPaused(paused: boolean, details?: Partial<Pick<ChangeDetails<MarqueePausedChangeReason>, 'reason' | 'event' | 'source'>>) {
        if (typeof paused !== 'boolean') throw new Error(`setPaused takes true or false, not ${JSON.stringify(paused)}.`);
        return change('paused', paused, { reason: details?.reason ?? 'imperative', event: details?.event, source: details?.source });
      },
      /** Puts the content under the pointer, so a press reaches its links. */
      meet(event: PointerEvent) {
        const [content, copy] = track()?.children ?? [];
        if (!copy || content!.contains(event.target as Node)) return;
        if (holds(copy.getBoundingClientRect(), event.clientX, event.clientY)) trade();
      },
      /**
       * Brings the element with focus into view. The browser can not: it scrolls, and the animation is
       * not a scroll. One that a pointer presses stays where it is, or the press ends beside it.
       */
      reveal(el: Element) {
        const view = context.element('viewport');
        const row = track();
        const animation = row?.getAnimations?.()[0];
        const content = row?.firstElementChild;
        if (!view || !animation?.effect || !content?.contains(el) || el.matches(':active')) return;
        const { orientation, fade } = context.store.get();
        const vertical = orientation === 'vertical';
        // A link in the part that fades is as hard to see as one that is cut off.
        const shown = () => {
          const [a, b] = [el.getBoundingClientRect(), view.getBoundingClientRect()];
          const [x, y] = fade ? (vertical ? [0, b.height * FADE] : [b.width * FADE, 0]) : [0, 0];
          return a.left >= b.left + x && a.right <= b.right - x && a.top >= b.top + y && a.bottom <= b.bottom - y;
        };
        if (shown()) return;
        trade();
        if (shown()) return;
        trade(false);

        const [item, whole, room] = [el, content, view].map((part) => part.getBoundingClientRect()) as [DOMRect, DOMRect, DOMRect];
        const size = vertical ? 'height' : 'width';
        const from = vertical ? item.top - whole.top : isRTL(view) ? whole.right - item.right : item.left - whole.left;
        const place = (from - Math.max((room[size] - item[size]) / 2, 0)) / whole[size];
        // The first items have nothing in front of them but the end of the copy, so the copy goes first.
        if (place < 0) trade(true);
        const at = Math.min(place < 0 ? place + 1 : place, 1);
        const { duration, direction } = animation.effect.getComputedTiming();
        // 1ms before the end of the round, as at the end the copy has taken the place of the content.
        animation.currentTime = Math.min(Number(duration) * (direction === 'reverse' ? 1 - at : at), Number(duration) - 1);
      },
    };
  },
  slots: (slot) => ({
    root: slot<object, { paused: boolean; moving: boolean; orientation: MarqueeOrientation }>({
      state: ({ paused, moving, orientation }) => ({ paused, moving, orientation }),
      attrs: (state) => ({
        'data-orientation': state.orientation,
        'data-paused': state.moving && state.paused ? '' : undefined,
        'data-still': state.moving ? undefined : '',
      }),
    }),
    viewport: slot({
      role: 'group',
      attrs: (state) => ({ 'data-orientation': state.orientation, tabindex: state.moving ? undefined : '0' }),
      on: {
        pointerdown: (event, { api }) => api.meet(event),
        pointermove: (event, { api }) => api.meet(event),
        focusin: (event, { api }) => api.reveal(event.target as Element),
      },
    }),
  }),
  agent: { actions: ['setPaused'], shown: (state) => state.moving },
});

/** The content of a `t0Marquee`, on an `ng-template`, because the marquee draws it twice. */
@Directive({ selector: 'ng-template[t0MarqueeContent]' })
export class MarqueeContent {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

// The name stays the same when it is pressed, because a screen reader says that it is pressed.
@Component({
  selector: 'button[t0MarqueeToggle]',
  exportAs: 't0MarqueeToggle',
  imports: [LucidePause, LucidePlay],
  host: {
    '[hidden]': '!marquee.state().moving',
    '[attr.aria-label]': 'ariaLabel()',
    '[attr.data-variant]': 'variant()',
    '[attr.data-size]': 'size()',
    '[class]': 'classes()',
  },
  template: `
    <span class="motion-swap">
      <svg lucidePause [attr.data-swap]="marquee.state().paused ? 'out' : null" />
      <svg lucidePlay [attr.data-swap]="marquee.state().paused ? null : 'out'" />
    </span>
  `,
})
export class MarqueeToggle {
  readonly variant = input<ButtonVariant>('ghost');
  readonly size = input<ButtonSize>('icon-sm');
  readonly ariaLabel = input('Pause animation', { alias: 'aria-label' });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly marquee = inject(Marquee);

  readonly handle = usePrimitive(toggle, () => ({
    pressed: this.marquee.state().paused,
    onPressedChange: (pressed, { reason, event, source, cancel }) => {
      if (!this.marquee.handle.api.setPaused(pressed, { reason, event, source })) cancel();
    },
  }));
  readonly state = usePart(this.handle, 'root').state;

  protected readonly classes = computed(() =>
    override(buttonVariants({ variant: this.variant(), size: this.size() }), this.userClass()),
  );
}

/** The element that clips the content. `t0Marquee` draws it, so a template never writes it. */
@Directive({ selector: '[t0MarqueeViewport]' })
export class MarqueeViewport {
  readonly state = usePart(inject(Marquee).handle, 'viewport').state;
}

@Component({
  selector: '[t0Marquee]',
  exportAs: 't0Marquee',
  imports: [MarqueeToggle, MarqueeViewport, NgTemplateOutlet],
  host: {
    '[attr.aria-label]': 'null',
    '[attr.aria-labelledby]': 'null',
    '[style.--marquee-gap]': 'gap()',
    '[class]': 'classes()',
  },
  template: `
    <div t0MarqueeViewport [attr.aria-label]="ariaLabel()" [attr.aria-labelledby]="ariaLabelledby()" [class]="viewportClasses()">
      <div
        data-slot="marquee-track"
        [attr.data-orientation]="state().orientation"
        [attr.data-paused]="state().paused ? '' : null"
        [style.--motion-duration]="duration()"
        [class]="trackClasses()"
      >
        <div data-slot="marquee-content" [class]="contentClasses()"><ng-container [ngTemplateOutlet]="template()" /></div>
        @if (state().moving) {
          <div data-slot="marquee-copy" aria-hidden="true" inert [class]="contentClasses()">
            <ng-container [ngTemplateOutlet]="template()" />
          </div>
        }
      </div>
    </div>
    <ng-content />
    @if (!hideToggle() && !ownToggle()) {
      <button t0MarqueeToggle></button>
    }
  `,
})
export class Marquee {
  /** Names the content for a screen reader. It goes to the element that scrolls under reduced motion. */
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });
  readonly ariaLabelledby = input<string | undefined>(undefined, { alias: 'aria-labelledby' });
  readonly direction = input<MarqueeDirection>('start');
  /** How long one round of the content takes, as a CSS time. */
  readonly duration = input<string>();
  /** The space between two items, as a CSS length. */
  readonly gap = input<string>();
  /** Fades the content at the two ends. */
  readonly fade = input(true, { transform: booleanAttribute });
  readonly paused = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
  readonly defaultPaused = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
  /** Leaves out the pause button. The page then has to offer a control of its own. */
  readonly hideToggle = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  readonly pausedChange = output<boolean>();
  readonly beforePausedChange = output<MarqueePausedChange>();

  readonly #motion = injectMotion();
  // The server draws the copy, so the first render in the browser does too.
  readonly #ready = signal(false);
  readonly #orientation = computed<MarqueeOrientation>(() =>
    this.direction() === 'up' || this.direction() === 'down' ? 'vertical' : 'horizontal',
  );

  readonly handle = usePrimitive(marquee, () => ({
    paused: this.paused(),
    defaultPaused: this.defaultPaused(),
    moving: !this.#ready() || this.#motion().mode === 'full',
    orientation: this.#orientation(),
    fade: this.fade(),
    onPausedChange: (value, details) => {
      this.beforePausedChange.emit({ ...details, value });
      if (!details.canceled) this.pausedChange.emit(value);
    },
  }));
  readonly state = usePart(this.handle, 'root').state;

  private readonly content = contentChild(MarqueeContent);
  protected readonly template = computed(() => this.content()?.template ?? null);
  protected readonly ownToggle = contentChild(MarqueeToggle);

  // While the content moves the viewport clips and does not scroll, so the browser can not scroll it
  // to a link with focus on top of where the animation has it. As a container it takes no width from
  // its content, so a long row does not widen the page, and the content can be at least as long as
  // what is on the screen. The 4px at the sides are for the focus ring of a control in the content.
  protected readonly viewportClasses = computed(() => {
    const [moving, vertical, fade] = [this.state().moving, this.#orientation() === 'vertical', this.fade()];
    return cn(
      'group/marquee-viewport flex-1 outline-none',
      vertical ? '[container-type:size] -mx-1 min-h-0 self-stretch px-1' : '@container -my-1 min-w-0 py-1',
      moving ? 'overflow-clip' : vertical ? 'overflow-y-auto' : 'overflow-x-auto',
      fade && (moving ? (vertical ? 'mask-y-from-92%' : 'mask-x-from-92%') : vertical ? 'scroll-fade-y' : 'scroll-fade-x'),
    );
  });

  protected readonly trackClasses = computed(() =>
    cn(
      'flex [&[data-swapped]>:first-child]:order-last',
      this.#orientation() === 'vertical' ? 'h-max flex-col' : 'w-max',
      this.state().moving &&
        'motion-marquee group-focus-within/marquee-viewport:[animation-play-state:paused] group-hover/marquee-viewport:[animation-play-state:paused]',
      (this.direction() === 'end' || this.direction() === 'down') && '[animation-direction:reverse]',
    ),
  );

  // At least as long as what is on the screen, with the rest shared out between the items. So a few
  // short items leave no hole, and the space where the two copies meet is that between two items.
  protected readonly contentClasses = computed(() =>
    cn(
      'flex shrink-0 justify-around gap-(--marquee-gap)',
      this.#orientation() === 'vertical' ? 'min-h-[100cqh] flex-col pb-(--marquee-gap) only:pb-0' : 'min-w-[100cqw] items-center pe-(--marquee-gap) only:pe-0',
    ),
  );

  protected readonly classes = computed(() =>
    override(
      'cn-marquee flex w-full min-w-0 items-center gap-2 [--marquee-gap:--spacing(8)] data-[orientation=vertical]:h-64 data-[orientation=vertical]:flex-col',
      this.userClass(),
    ),
  );

  constructor() {
    afterNextRender(() => this.#ready.set(true));
  }
}
