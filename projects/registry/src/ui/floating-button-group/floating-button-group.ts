import { isPlatformServer } from '@angular/common';
import { Directive, ElementRef, PLATFORM_ID, afterRenderEffect, computed, inject, input, linkedSignal, output } from '@angular/core';
import {
  Toolbar as ToolbarPrimitive,
  ToolbarButton as ToolbarButtonPrimitive,
  ToolbarSeparator as ToolbarSeparatorPrimitive,
} from '@ui-sdk/angular/toolbar';
import type { ClassValue } from 'clsx';
import { buttonVariants, type ButtonSize, type ButtonVariant } from '@/components/ui/button/button';
import { Presence } from '@/lib/presence';
import { cn, override } from '@/lib/utils';

/** The side the bar comes in from and leaves to. */
export type FloatingButtonGroupSide = 'top' | 'bottom' | 'start' | 'end';

// The default button fades its fill under the mouse, and its label is then below 4.5:1 in some
// palettes. Here the fill stays.
const HOVER = 'data-[variant=default]:hover:bg-primary';

// The bar sets no position. Where it floats, and over what, is up to the page. It is never wider than
// its place: the buttons keep their size and their text in one line, and the bar scrolls.
@Directive({
  selector: '[t0FloatingButtonGroup]',
  exportAs: 't0FloatingButtonGroup',
  hostDirectives: [
    { directive: ToolbarPrimitive, inputs: ['orientation', 'loop', 'disabled', 'controller', 'debug'] },
    { directive: Presence, inputs: ['t0Presence: open', 'presenceEnter'] },
  ],
  host: {
    '[class]': 'classes()',
    '[attr.data-side]': 'side()',
    '[hidden]': '!shown()',
    '(focusin)': 'keepOrigin($event)',
  },
})
export class FloatingButtonGroup {
  /** The side the bar comes in from and leaves to. */
  readonly side = input<FloatingButtonGroupSide>('bottom');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  /** The exit is over and the bar is hidden. A bar that is closed when the page loads had no exit. */
  readonly exited = output<void>();

  readonly state = inject(ToolbarPrimitive).state;
  readonly #presence = inject(Presence);
  readonly #element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** The element that had focus before it came into the bar. */
  #origin: HTMLElement | null = null;

  /** Open, or still on its way out. */
  protected readonly shown = linkedSignal<boolean, boolean>({
    source: this.#presence.present,
    computation: (open, previous) => open || (previous?.value ?? false),
  });

  protected readonly classes = computed(() =>
    override(
      'cn-floating-button-group flex w-fit max-w-full items-center gap-1 overflow-x-auto scrollbar-none whitespace-nowrap motion-presence motion-fade motion-slide data-[orientation=vertical]:flex-col data-[side=bottom]:motion-slide-from-bottom data-[side=end]:motion-slide-from-end data-[side=start]:motion-slide-from-start data-[side=top]:motion-slide-from-top',
      this.userClass(),
    ),
  );

  constructor() {
    this.#presence.exited.subscribe(() => {
      if (!this.shown()) return;
      this.shown.set(false);
      this.exited.emit();
    });
    if (isPlatformServer(inject(PLATFORM_ID))) return;
    // `Presence` moves focus out of a leaving bar in a later phase of the same render. It knows only
    // the places around the bar, so focus goes back to where it came from first.
    afterRenderEffect({
      write: () => {
        if (this.#presence.present()) return;
        if (this.#element.contains(this.#element.ownerDocument.activeElement)) this.#origin?.focus({ preventScroll: true });
        this.#origin = null;
      },
    });
  }

  protected keepOrigin({ relatedTarget }: FocusEvent) {
    if (relatedTarget instanceof HTMLElement && !this.#element.contains(relatedTarget)) this.#origin = relatedTarget;
  }
}

@Directive({
  selector: 'button[t0FloatingButtonGroupItem]',
  exportAs: 't0FloatingButtonGroupItem',
  hostDirectives: [{ directive: ToolbarButtonPrimitive, inputs: ['disabled', 'focusableWhenDisabled'] }],
  host: { '[class]': 'classes()', '[attr.data-variant]': 'variant()', '[attr.data-size]': 'size()' },
})
export class FloatingButtonGroupItem {
  readonly variant = input<ButtonVariant>('ghost');
  readonly size = input<ButtonSize>('sm');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ToolbarButtonPrimitive).state;

  protected readonly classes = computed(() =>
    override(cn(buttonVariants({ variant: this.variant(), size: this.size() }), HOVER), this.userClass()),
  );
}

@Directive({
  selector: '[t0FloatingButtonGroupSeparator]',
  exportAs: 't0FloatingButtonGroupSeparator',
  hostDirectives: [ToolbarSeparatorPrimitive],
  host: { '[class]': 'classes()' },
})
export class FloatingButtonGroupSeparator {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ToolbarSeparatorPrimitive).state;

  // ui-sdk sets the way the line runs, which is across the bar.
  protected readonly classes = computed(() =>
    override(
      'shrink-0 self-stretch bg-border data-[orientation=horizontal]:mx-1 data-[orientation=horizontal]:h-px data-[orientation=vertical]:my-1 data-[orientation=vertical]:w-px',
      this.userClass(),
    ),
  );
}
