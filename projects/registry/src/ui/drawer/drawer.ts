import {
  Component,
  Directive,
  ElementRef,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  signal,
} from '@angular/core';
import {
  Drawer as DrawerPrimitive,
  DrawerBackdrop as DrawerBackdropPrimitive,
  DrawerClose as DrawerClosePrimitive,
  DrawerContent as DrawerContentPrimitive,
  DrawerDescription as DrawerDescriptionPrimitive,
  DrawerHandle as DrawerHandlePrimitive,
  DrawerTitle as DrawerTitlePrimitive,
  DrawerTrigger as DrawerTriggerPrimitive,
} from '@ui-sdk/angular/drawer';
import type { ClassValue } from 'clsx';
import { ButtonStyle } from '@/components/ui/button/button';
import { injectMotion } from '@/lib/motion-policy';
import { POPUP_CONTENT } from '@/lib/popup';
import { springOf } from '@/lib/spring';
import { override } from '@/lib/utils';

// ui-sdk names the edge a drawer comes from. shadcn's classes name the way it swipes out.
const SWIPE_DIRECTIONS = { bottom: 'down', top: 'up', left: 'left', right: 'right' } as const;

// The response of a sheet that jumps, in seconds. ui-sdk divides by it, so a 0 never comes to rest.
const JUMP = 0.0001;

@Directive({
  selector: '[t0Drawer]',
  hostDirectives: [
    {
      directive: DrawerPrimitive,
      inputs: [
        'open',
        'defaultOpen',
        'modal',
        'modalAbove',
        'side',
        'snapPoints',
        'snapPoint',
        'defaultSnapPoint',
        'closeOnOutsidePress',
        'dismissible',
        'driver',
        'expandOnScroll',
        'physics',
        'themeColor',
        'preventEdgeSwipe',
        'persistentElements',
        'pendingAnnouncement',
        'controller',
        'container',
        'debug',
      ],
      outputs: [
        'openChange',
        'beforeOpenChange',
        'openChangeComplete',
        'snapPointChange',
        'beforeSnapPointChange',
        'payloadChange',
        'beforePayloadChange',
        'dismissAttempt',
      ],
    },
  ],
})
export class Drawer {
  readonly showSwipeHandle = input(false, { transform: booleanAttribute });

  readonly #drawer = inject(DrawerPrimitive);

  readonly hasSnapPoints = computed(() => (this.#drawer.snapPoints()?.length ?? 0) > 0);

  /** The content adds itself. This directive often sits on an `ng-container`, which has no style to read. */
  readonly content = signal<DrawerContent | undefined>(undefined);

  readonly #given = this.#drawer.physics;
  // The spring of the motion level, under what the user passes. Where nothing may move, the sheet
  // jumps whatever the user passes.
  readonly #physics = computed(() => {
    const given = this.#given();
    const spring = this.content()?.spring();
    if (!spring) return given;
    return spring.response > 0
      ? { response: spring.response, dampingRatio: spring.damping, ...given }
      : { ...given, response: JUMP };
  });

  constructor() {
    // Trade-off: a directive cannot set an input of its host directive. ui-sdk calls `physics()` for
    // its options, so that call gets the computed value. Angular still writes the input itself.
    Object.assign(this.#drawer, {
      physics: new Proxy(this.#given, { apply: () => this.#physics() }),
    });
  }
}

@Directive({
  selector: '[t0DrawerTrigger]',
  hostDirectives: [
    {
      directive: DrawerTriggerPrimitive,
      inputs: ['disabled', 'focusableWhenDisabled', 'payload', 'shortcut', 'controller'],
    },
    { directive: ButtonStyle, inputs: ['variant', 'size', 'class'] },
  ],
})
export class DrawerTrigger {}

@Directive({
  selector: '[t0DrawerClose]',
  hostDirectives: [
    { directive: DrawerClosePrimitive, inputs: ['value'], outputs: ['action'] },
    { directive: ButtonStyle, inputs: ['variant', 'size', 'class'] },
  ],
})
export class DrawerClose {}

@Directive({
  selector: '[t0DrawerBackdrop]',
  hostDirectives: [DrawerBackdropPrimitive],
  host: { '[class]': 'classes()' },
})
export class DrawerBackdrop {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('cn-drawer-overlay fixed inset-0 select-none', this.userClass()),
  );
}

@Directive({
  selector: 'button[t0DrawerHandle]',
  hostDirectives: [DrawerHandlePrimitive],
  host: { '[class]': 'classes()', '[attr.aria-label]': 'ariaLabel()' },
})
export class DrawerHandle {
  readonly ariaLabel = input('Resize', { alias: 'aria-label' });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(DrawerHandlePrimitive).state;

  protected readonly classes = computed(() =>
    override(
      'cn-drawer-swipe-handle relative z-10 flex shrink-0 cursor-grab group-data-[swipe-direction=left]/drawer-popup:order-last group-data-[swipe-direction=up]/drawer-popup:order-last active:cursor-grabbing',
      this.userClass(),
    ),
  );
}

// Trade-off: this is ui-sdk's non-`*` form, so closed content stays in the page, hidden, like
// `keepMounted`. On the `*` form the host is an <ng-template>, which a class binding can't style.
@Component({
  selector: '[t0DrawerContent]',
  exportAs: 't0DrawerContent',
  providers: [{ provide: POPUP_CONTENT, useExisting: forwardRef(() => DrawerContent) }],
  imports: [DrawerHandle],
  hostDirectives: [
    {
      directive: DrawerContentPrimitive,
      inputs: ['initialFocus', 'finalFocus', 'keepMounted', 'container'],
    },
  ],
  host: {
    '[class]': 'classes()',
    '[attr.data-swipe-direction]': 'swipeDirection()',
    '[attr.data-swipe-axis]': 'swipeAxis()',
    '[attr.data-snap-points]': 'drawer.hasSnapPoints() ? "" : null',
  },
  template: `
    @if (drawer.showSwipeHandle()) {
      <button t0DrawerHandle></button>
    }
    <div data-slot="drawer-content" [class]="innerClasses">
      <ng-content />
    </div>
  `,
})
export class DrawerContent {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(DrawerContentPrimitive).state;

  readonly #element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #motion = injectMotion();
  // The morph role never bounces, as ui-sdk's own spring: a sheet that passes its place shows a gap
  // at the edge it came from.
  readonly spring = computed(() => {
    this.#motion();
    return springOf(this.#element, 'morph');
  });

  protected readonly drawer = inject(Drawer);
  protected readonly swipeDirection = computed(() => SWIPE_DIRECTIONS[this.state().side]);
  protected readonly swipeAxis = computed(() =>
    this.swipeDirection() === 'down' || this.swipeDirection() === 'up' ? 'y' : 'x',
  );
  // ui-sdk renders a nested drawer inside its parent, so the fade names this wrapper's own popup.
  // No `overscroll-contain` here: on a touch screen the sheet moves with the scroll of the viewport
  // around it, and a box that keeps the scroll to itself leaves the sheet where it is.
  protected readonly innerClasses =
    'flex min-h-0 flex-1 flex-col overflow-hidden rounded-[inherit] transition-opacity duration-motion-slow ease-motion-decelerate select-text group-data-dragging/drawer-popup:select-none [[data-nested-open]>&]:opacity-0';
  protected readonly classes = computed(() =>
    override(
      'cn-drawer-popup group/drawer-popup flex max-h-(--drawer-content-max-height,none) min-h-0 flex-col outline-none data-nested-open:overflow-hidden data-nested-open:brightness-95 data-[swipe-axis=x]:h-full data-[swipe-axis=x]:w-3/4 data-[swipe-axis=x]:flex-row data-[swipe-axis=x]:sm:max-w-sm data-[swipe-axis=y]:w-full data-[swipe-axis=y]:[--drawer-content-max-height:calc(100dvh-6rem)]',
      this.userClass(),
    ),
  );

  constructor() {
    this.drawer.content.set(this);
  }
}

@Directive({
  selector: '[t0DrawerHeader]',
  host: { 'data-slot': 'drawer-header', '[class]': 'classes()' },
})
export class DrawerHeader {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'cn-drawer-header-base flex shrink-0 flex-col group-data-[swipe-axis=y]/drawer-popup:text-center',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0DrawerFooter]',
  host: { 'data-slot': 'drawer-footer', '[class]': 'classes()' },
})
export class DrawerFooter {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('cn-drawer-footer-base mt-auto flex shrink-0 flex-col', this.userClass()),
  );
}

@Directive({
  selector: '[t0DrawerTitle]',
  hostDirectives: [DrawerTitlePrimitive],
  host: { '[class]': 'classes()' },
})
export class DrawerTitle {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('cn-drawer-title font-heading', this.userClass()),
  );
}

@Directive({
  selector: '[t0DrawerDescription]',
  hostDirectives: [DrawerDescriptionPrimitive],
  host: { '[class]': 'classes()' },
})
export class DrawerDescription {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('cn-drawer-description text-balance', this.userClass()),
  );
}
