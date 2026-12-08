import {
  Component,
  Directive,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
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
import { POPUP_CONTENT } from '@/lib/popup';
import { override } from '@/lib/utils';

// ui-sdk names the edge a drawer comes from. shadcn's classes name the way it swipes out.
const SWIPE_DIRECTIONS = { bottom: 'down', top: 'up', left: 'left', right: 'right' } as const;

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

  readonly #snapPoints = inject(DrawerPrimitive).snapPoints;

  readonly hasSnapPoints = computed(() => (this.#snapPoints()?.length ?? 0) > 0);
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
    override(
      'fixed inset-0 bg-black/10 select-none supports-backdrop-filter:backdrop-blur-xs',
      this.userClass(),
    ),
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
      'relative z-10 flex shrink-0 cursor-grab group-data-[swipe-axis=x]/drawer-popup:h-full group-data-[swipe-axis=x]/drawer-popup:w-3 group-data-[swipe-axis=x]/drawer-popup:items-center group-data-[swipe-axis=y]/drawer-popup:h-3 group-data-[swipe-axis=y]/drawer-popup:w-full group-data-[swipe-axis=y]/drawer-popup:justify-center group-data-[swipe-direction=down]/drawer-popup:items-end group-data-[swipe-direction=left]/drawer-popup:order-last group-data-[swipe-direction=left]/drawer-popup:justify-start group-data-[swipe-direction=right]/drawer-popup:justify-end group-data-[swipe-direction=up]/drawer-popup:order-last group-data-[swipe-direction=up]/drawer-popup:items-start after:block after:shrink-0 after:rounded-full after:bg-muted group-data-[swipe-axis=x]/drawer-popup:after:h-24 group-data-[swipe-axis=x]/drawer-popup:after:w-1 group-data-[swipe-axis=y]/drawer-popup:after:h-1 group-data-[swipe-axis=y]/drawer-popup:after:w-24 active:cursor-grabbing',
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

  protected readonly drawer = inject(Drawer);
  protected readonly swipeDirection = computed(() => SWIPE_DIRECTIONS[this.state().side]);
  protected readonly swipeAxis = computed(() =>
    this.swipeDirection() === 'down' || this.swipeDirection() === 'up' ? 'y' : 'x',
  );
  // ui-sdk renders a nested drawer inside its parent, so the fade names this wrapper's own popup.
  protected readonly innerClasses =
    'flex min-h-0 flex-1 flex-col overflow-hidden overscroll-contain rounded-[inherit] transition-opacity duration-motion-slow ease-motion-decelerate select-text group-data-dragging/drawer-popup:select-none [[data-nested-open]>&]:opacity-0';
  protected readonly classes = computed(() =>
    override(
      'group/drawer-popup flex min-h-0 flex-col bg-popover text-sm text-popover-foreground outline-none data-nested-open:overflow-hidden data-nested-open:brightness-95 data-[swipe-axis=x]:h-full data-[swipe-axis=x]:w-3/4 data-[swipe-axis=x]:flex-row data-[swipe-axis=x]:sm:max-w-sm data-[swipe-axis=y]:max-h-[calc(100dvh-6rem)] data-[swipe-axis=y]:w-full data-[swipe-direction=down]:rounded-t-xl data-[swipe-direction=down]:border-t data-[swipe-direction=left]:rounded-e-xl data-[swipe-direction=left]:border-e data-[swipe-direction=right]:rounded-s-xl data-[swipe-direction=right]:border-s data-[swipe-direction=up]:rounded-b-xl data-[swipe-direction=up]:border-b',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0DrawerHeader]',
  host: { 'data-slot': 'drawer-header', '[class]': 'classes()' },
})
export class DrawerHeader {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'flex shrink-0 flex-col gap-0.5 p-4 pb-0 group-data-[swipe-axis=y]/drawer-popup:text-center md:gap-0.5 md:text-start',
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
    override('mt-auto flex shrink-0 flex-col gap-2 p-4 pt-0', this.userClass()),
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
    override('font-heading text-base font-medium text-foreground', this.userClass()),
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
    override('text-sm text-balance text-muted-foreground', this.userClass()),
  );
}
