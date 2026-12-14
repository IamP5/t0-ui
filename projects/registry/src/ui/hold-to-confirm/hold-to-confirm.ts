import {
  Component,
  ElementRef,
  afterRenderEffect,
  booleanAttribute,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  untracked,
  viewChild,
} from '@angular/core';
import { bindLayer } from '@ui-sdk/core';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'clsx';
import { Button, buttonVariants } from '@/components/ui/button/button';
import { AutoSize } from '@/lib/auto-size';
import { Hold } from '@/lib/gesture';
import { cn, override } from '@/lib/utils';

export type HoldToConfirmVariant = 'destructive' | 'secondary' | 'outline';
export type HoldToConfirmSize = 'xs' | 'sm' | 'default' | 'lg';

/** The second click of a double click comes within this time, in ms. It must not confirm what the first one asked. */
const DOUBLE_CLICK = 400;

/**
 * A key that stays down goes on to press whatever has focus, and an answer moves the focus: to the
 * other button, or to a dialog that `(confirm)` opened. So one press of a key is one press, until the
 * key goes up. It outlives the button, which an answer may take off the page.
 */
function pressOnce(doc: Document, key: string): void {
  const down = new AbortController();
  const options = { capture: true, signal: down.signal };
  const repeat = (event: KeyboardEvent): void => {
    if (event.key !== key) return;
    if (!event.repeat) return down.abort();
    event.preventDefault();
    event.stopPropagation();
  };
  doc.addEventListener('keydown', repeat, options);
  doc.addEventListener('keyup', (event) => event.key === key && down.abort(), options);
  doc.defaultView?.addEventListener('blur', (event) => event.target === doc.defaultView && down.abort(), options);
}

// Both states lie in one grid cell. The one that is out leaves the flow, so the width is that of the
// state on show, and `t0AutoSize` moves it from one to the other on the timing of the fade. Any other
// change of the width, such as a window that is resized, is not animated: `data-instant` is off only
// while the states change places. The wrapper clips what is wider than it on the way, 4px outside the
// buttons, so their focus ring stays.
@Component({
  selector: '[t0HoldToConfirm]',
  exportAs: 't0HoldToConfirm',
  imports: [AutoSize, Button, Hold],
  host: {
    'data-slot': 'hold-to-confirm',
    '[attr.data-variant]': 'variant()',
    '[attr.data-size]': 'size()',
    '[attr.data-armed]': "armed() ? '' : null",
    '[class]': 'classes()',
  },
  template: `
    <span
      t0AutoSize
      axis="inline"
      class="motion-morph -m-1 grid grid-cols-1 overflow-clip p-1 [--motion-duration:var(--motion-duration-effects)] [--motion-ease:var(--motion-ease-effects)]"
      [attr.data-instant]="swapping() ? null : ''"
      (transitionend)="$event.propertyName === 'opacity' && swapping.set(false)"
    >
      <span class="motion-swap relative grid-cols-1 [&>[inert]]:absolute [&>[inert]]:inset-x-0">
        <span #rest class="flex w-full" [attr.inert]="armed() ? '' : null" [attr.aria-hidden]="armed() ? 'true' : null">
          <button
            #trigger
            t0Hold
            [duration]="duration()"
            [holdDisabled]="disabled()"
            [class]="triggerClasses()"
            [attr.data-variant]="variant()"
            [attr.data-size]="size()"
            [attr.data-agent-hidden]="disabled() ? '' : null"
            (holdComplete)="accept()"
            (mousedown)="keepPress($event)"
            (click)="ask()"
          >
            <ng-content />
          </button>
        </span>
        <fieldset
          #choice
          class="flex w-full min-w-0 gap-2"
          [attr.aria-label]="question()"
          [attr.inert]="armed() ? null : ''"
          [attr.aria-hidden]="armed() ? null : 'true'"
          (focusout)="leave($event)"
        >
          <button #safe t0Button variant="outline" class="min-w-0 shrink grow overflow-hidden" [size]="size()" (click)="isSecondClick($event) || back()"><span class="min-w-0 truncate">{{ cancelLabel() }}</span></button>
          <button t0Button class="min-w-0 shrink grow overflow-hidden" [variant]="variant()" [size]="size()" (click)="isSecondClick($event) || accept()"><span class="min-w-0 truncate">{{ confirmLabel() }}</span></button>
        </fieldset>
      </span>
    </span>
  `,
})
export class HoldToConfirm {
  readonly variant = input<HoldToConfirmVariant>('destructive');
  readonly size = input<HoldToConfirmSize>('default');
  /** How long the hold takes, in milliseconds at speed 1. It never takes less than 400ms. `null` takes `--motion-hold-duration`. */
  readonly duration = input<number | null>(null);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly confirmLabel = input('Confirm');
  readonly cancelLabel = input('Cancel');
  /** Names the two buttons for a screen reader, which reads it when they take the place of the first one. */
  readonly question = input('Are you sure?');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  /** The button was held to the end, or a person chose to confirm after a short press. */
  readonly confirm = output<void>();
  /** A person backed out after a short press: with the cancel button, Escape, a press elsewhere, or by moving focus on. */
  readonly cancel = output<void>();

  readonly #armed = linkedSignal<boolean, boolean>({ source: this.disabled, computation: () => false });
  /** Whether the two buttons are on show. */
  readonly armed = this.#armed.asReadonly();

  protected readonly swapping = linkedSignal<boolean, boolean>({ source: this.armed, computation: (_, before) => before !== undefined });

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly rest = viewChild.required<ElementRef<HTMLElement>>('rest');
  private readonly trigger = viewChild.required<ElementRef<HTMLElement>>('trigger');
  private readonly choice = viewChild.required<ElementRef<HTMLElement>>('choice');
  private readonly safe = viewChild.required<string, ElementRef<HTMLElement>>('safe', { read: ElementRef });
  #askedAt = 0;

  protected readonly classes = computed(() => override('inline-grid max-w-full shrink-0 grid-cols-1', this.userClass()));
  protected readonly triggerClasses = computed(() =>
    cn(
      this.variant() === 'destructive'
        ? buttonVariants({ variant: 'destructive', size: this.size() })
        : this.variant() === 'secondary'
          ? buttonVariants({ variant: 'secondary', size: this.size() })
          : buttonVariants({ variant: 'outline', size: this.size() }),
      // A text that is too long loses its end, and not both ends.
      'relative isolate shrink grow justify-center-safe overflow-hidden data-holding:text-foreground',
    ),
  );

  constructor() {
    this.#host.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      // One that was down before the focus came here presses nothing here either.
      if (event.repeat) event.preventDefault();
      else pressOnce(this.#host.ownerDocument, event.key);
    });
    afterRenderEffect((onCleanup) => {
      // As a layer, the question takes Escape before a dialog around the button does.
      if (this.armed()) onCleanup(bindLayer(this.choice().nativeElement, { onDismiss: () => this.back() }));
      untracked(() => this.#keepFocus());
    });
  }

  /** Safari takes focus off a button that is pressed, and a hold ends with the focus. */
  protected keepPress(event: MouseEvent): void {
    if (this.#hasFocus(this.trigger().nativeElement)) event.preventDefault();
  }

  /** A short press, and every press of a person who cannot hold a button down. */
  protected ask(): void {
    if (this.disabled()) return;
    // Safari gives a button no focus when it is clicked, and the focus here goes on to the new buttons.
    this.trigger().nativeElement.focus({ preventScroll: true });
    this.#askedAt = performance.now();
    this.#armed.set(true);
  }

  protected accept(): void {
    this.#armed.set(false);
    this.confirm.emit();
  }

  protected back(): void {
    this.#armed.set(false);
    this.cancel.emit();
  }

  /** A click from a key has no `detail`, and a key is never pressed twice by a double click. */
  protected isSecondClick(event: MouseEvent): boolean {
    return event.detail > 0 && performance.now() - this.#askedAt < DOUBLE_CLICK;
  }

  /** Safari names no element when a press on a button takes focus away, so only a known one counts. */
  protected leave({ relatedTarget }: FocusEvent): void {
    if (this.armed() && relatedTarget instanceof Node && !this.#host.contains(relatedTarget)) this.back();
  }

  #hasFocus(element: HTMLElement): boolean {
    return element.contains((element.getRootNode() as Document | ShadowRoot).activeElement);
  }

  /** The state that goes out is `inert`, and the browser drops the focus it holds. The safe choice gets it. */
  #keepFocus(): void {
    const [rest, choice] = [this.rest().nativeElement, this.choice().nativeElement];
    const [out, shown, next] = this.armed() ? [rest, choice, this.safe()] : [choice, rest, this.trigger()];
    if (!this.#hasFocus(out)) return;
    // It cannot take focus while it is hidden, which it still is on the first frame of its transition.
    for (const animation of shown.getAnimations?.() ?? []) {
      if ((animation as Partial<CSSTransition>).transitionProperty === 'visibility') animation.finish();
    }
    next.nativeElement.focus({ preventScroll: true });
  }
}

// The fill has its color only while the button is held, which is when the label on it is in the
// foreground color: the red label of a destructive button cannot be read on a stronger red. It grows
// by its end edge and not by a scale, so `motion-effects` fades the color and leaves the size alone.
export const holdToConfirmProgressVariants = cva('', {
  variants: {
    variant: {
      fill: 'absolute inset-y-0 start-0 end-[calc((1-var(--motion-progress,0))*100%)] -z-10 motion-effects',
      ring: 'inline-grid shrink-0',
    },
  },
  defaultVariants: { variant: 'fill' },
});

export type HoldToConfirmProgressVariant = NonNullable<VariantProps<typeof holdToConfirmProgressVariants>['variant']>;

@Component({
  selector: '[t0HoldToConfirmProgress]',
  host: {
    'data-slot': 'hold-to-confirm-progress',
    'aria-hidden': 'true',
    '[attr.data-variant]': 'variant()',
    '[class]': 'classes()',
  },
  template: `
    @if (variant() === 'ring') {
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
        <circle cx="12" cy="12" r="9" class="opacity-25" />
        <circle
          cx="12"
          cy="12"
          r="9"
          pathLength="1"
          transform="rotate(-90 12 12)"
          class="motion-draw [--motion-draw-amount:var(--motion-progress,0)]"
          data-instant
        />
      </svg>
    }
  `,
})
export class HoldToConfirmProgress {
  readonly variant = input<HoldToConfirmProgressVariant>('fill');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly #button = inject(HoldToConfirm);

  protected readonly classes = computed(() =>
    override(
      cn(
        holdToConfirmProgressVariants({ variant: this.variant() }),
        this.variant() === 'fill' &&
          (this.#button.variant() === 'destructive' ? 'group-data-holding/button:bg-destructive/35' : 'group-data-holding/button:bg-foreground/15'),
      ),
      this.userClass(),
    ),
  );
}
