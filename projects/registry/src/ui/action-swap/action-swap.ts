import {
  Component,
  Directive,
  ElementRef,
  afterRenderEffect,
  booleanAttribute,
  computed,
  inject,
  input,
  untracked,
  viewChild,
} from '@angular/core';
import type { ClassValue } from 'clsx';
import { AutoSize } from '@/lib/auto-size';
import { override } from '@/lib/utils';

const CONTROLS = 'a[href], button, input:not([type="hidden"]), select, textarea, summary, [contenteditable], [tabindex]';

// `gap` is inherited from the host down to the item, where it is the space between an icon and the
// text. In a button the host inherits it too, so the space is the one of the button's size and style.
//
// An element that cross-fades and one that changes its size each need an element of their own, so
// there are two inside the host: `t0AutoSize` follows the width of `motion-swap`. The size takes the
// timing of the fade, so the new item is never clearer than the part of its room that is open. On the
// slower morph timing a long text was readable for a moment with both ends cut off. The sides are cut
// to the pixel. Above and below the cut leaves 4px, for the focus ring of a control in an item.
@Component({
  selector: '[t0ActionSwap]',
  imports: [AutoSize],
  host: {
    'data-slot': 'action-swap',
    '[attr.data-value]': 'value()',
    '[class]': 'classes()',
  },
  template: `
    <span
      t0AutoSize
      axis="both"
      class="motion-morph grid w-fit max-w-full grid-cols-1 items-center gap-[inherit] overflow-x-clip [--motion-duration:var(--motion-duration-effects)] [--motion-ease:var(--motion-ease-effects)] [clip-path:inset(-4px_0)] [justify-items:inherit]"
    >
      <span #stack [class]="stackClasses()"><ng-content /></span>
    </span>
  `,
})
export class ActionSwap {
  /** The `value` of the item to show. With a value no item has, it shows nothing. */
  readonly value = input.required<string>();
  /** Keeps the width of the widest item in place of following the one it shows. */
  readonly stable = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  private readonly stack = viewChild.required<ElementRef<HTMLElement>>('stack');

  protected readonly classes = computed(() =>
    override('inline-grid items-center justify-items-center gap-1.5 group-data-variant/button:gap-[inherit]', this.userClass()),
  );
  // A hidden item is out of the flow, so the item on show alone gives the width.
  protected readonly stackClasses = computed(() =>
    override(
      'motion-swap relative gap-[inherit] [justify-items:inherit]',
      this.stable() ? 'max-w-full' : 'w-max [&>[inert]]:absolute [&>[inert]]:w-max',
    ),
  );

  constructor() {
    afterRenderEffect(() => {
      this.value();
      untracked(() => this.#keepFocus());
    });
  }

  /**
   * An item that goes out is `inert`, and the browser drops the focus it holds. So focus goes to the
   * item that came in when it is a control, else to its first control, else to the item as a text.
   */
  #keepFocus(): void {
    const stack = this.stack().nativeElement;
    const root = stack.getRootNode() as Document | ShadowRoot;
    const items = [...stack.children] as HTMLElement[];
    if (!items.some((item) => item.hasAttribute('inert') && item.contains(root.activeElement))) return;
    const shown = items.find((item) => !item.hasAttribute('inert'));
    if (!shown) return;
    // It cannot take focus while it is hidden, which it still is on the first frame of its transition.
    for (const animation of shown.getAnimations?.() ?? []) {
      if ((animation as Partial<CSSTransition>).transitionProperty === 'visibility') animation.finish();
    }
    const takes = (element: HTMLElement) => {
      element.focus({ preventScroll: true });
      return root.activeElement === element;
    };
    const controls = [...(shown.matches(CONTROLS) ? [shown] : []), ...shown.querySelectorAll<HTMLElement>(CONTROLS)];
    if (controls.some((control) => !control.closest('[inert]') && takes(control))) return;
    // A `tabindex` the app wrote stays as it is. Such an item is in the list above.
    if (shown.hasAttribute('tabindex')) return;
    shown.setAttribute('tabindex', '-1');
    if (takes(shown)) shown.addEventListener('blur', () => shown.removeAttribute('tabindex'), { once: true });
    else shown.removeAttribute('tabindex');
  }
}

@Directive({
  selector: '[t0ActionSwapItem]',
  host: {
    'data-slot': 'action-swap-item',
    '[attr.data-value]': 'value()',
    '[attr.inert]': "active() ? null : ''",
    '[attr.aria-hidden]': "active() ? null : 'true'",
    '[class]': 'classes()',
  },
})
export class ActionSwapItem {
  readonly value = input.required<string>();
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly #swap = inject(ActionSwap);

  protected readonly active = computed(() => this.#swap.value() === this.value());

  protected readonly classes = computed(() => override('inline-flex items-center gap-[inherit]', this.userClass()));
}
