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
import { announce } from '@ui-sdk/core';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'clsx';
import { Button, buttonVariants } from '@/components/ui/button/button';
import { AutoSize } from '@/lib/auto-size';
import { Hold } from '@/lib/gesture';
import { pressOnce } from '@/lib/press';
import { cn, override } from '@/lib/utils';

export type HoldToConfirmVariant = 'destructive' | 'secondary' | 'outline';
export type HoldToConfirmSize = 'xs' | 'sm' | 'default' | 'lg';

type HoldToConfirmView = 'rest' | 'done';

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
    '[attr.data-confirmed]': "done() ? '' : null",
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
        <span #rest class="flex w-full" [attr.inert]="view() === 'rest' ? null : ''" [attr.aria-hidden]="view() === 'rest' ? null : 'true'">
          <button
            #trigger
            t0Hold
            [duration]="duration()"
            [holdDisabled]="disabled()"
            [haptics]="haptics()"
            [class]="triggerClasses()"
            [attr.data-variant]="variant()"
            [attr.data-size]="size()"
            [attr.data-agent-hidden]="disabled() || done() ? '' : null"
            (holdComplete)="accept()"
            (mousedown)="keepPress($event)"
          >
            <ng-content />
          </button>
        </span>
        @if (confirmedLabel()) {
          <span #finished class="flex w-full" [attr.inert]="done() ? null : ''" [attr.aria-hidden]="done() ? null : 'true'">
            <button #told t0Button disabled focusableWhenDisabled class="min-w-0 shrink grow overflow-hidden data-disabled:opacity-100" [variant]="variant()" [size]="size()">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-icon="inline-start">
                <path d="M20 6 9 17l-5-5" pathLength="1" class="motion-draw [--motion-delay:var(--motion-duration-instant)]" [attr.data-unchecked]="done() ? null : ''" />
              </svg>
              <span class="min-w-0 truncate">{{ confirmedLabel() }}</span>
            </button>
          </span>
        }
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
  /** What the button says once it is confirmed, beside a check. It stays so until `confirmed` is false. Without it the button goes back to rest. */
  readonly confirmedLabel = input<string>();
  /** Whether it shows that it is confirmed, which takes a `confirmedLabel`. Bind `[(confirmed)]`, and set it to false to use the button again. Without it the button stays confirmed. */
  readonly confirmed = input<boolean>();
  /** A short vibration when a hold by touch is complete, on a device that can. */
  readonly haptics = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  /** The button was held to the end. A press that is let go early does nothing. */
  readonly confirm = output<void>();

  /** It was confirmed and has a `confirmedLabel` to show. It comes before `(confirm)`. */
  readonly confirmedChange = output<boolean>();

  readonly #confirmed = linkedSignal(() => this.confirmed() ?? false);
  /** Whether the `confirmedLabel` is on show. */
  readonly done = computed(() => this.#confirmed() && !!this.confirmedLabel());

  protected readonly view = computed<HoldToConfirmView>(() => (this.done() ? 'done' : 'rest'));
  protected readonly swapping = linkedSignal<HoldToConfirmView, boolean>({ source: this.view, computation: (_, before) => before !== undefined });

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly rest = viewChild.required<ElementRef<HTMLElement>>('rest');
  private readonly trigger = viewChild.required<ElementRef<HTMLElement>>('trigger');
  private readonly finished = viewChild<ElementRef<HTMLElement>>('finished');
  private readonly told = viewChild<string, ElementRef<HTMLElement>>('told', { read: ElementRef });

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
      // `motion-press` draws a press of the pointer. A key that is held down looks the same.
      'data-holding:[scale:calc(1-(1-var(--motion-scale-press))*var(--motion-intensity)*var(--motion-movement))]',
    ),
  );

  constructor() {
    this.#host.addEventListener('keydown', pressOnce);
    afterRenderEffect(() => {
      this.view();
      untracked(() => this.#keepFocus());
    });
    let before: boolean | undefined;
    afterRenderEffect(() => {
      const done = this.done();
      // A page that opens with it confirmed has nothing to say.
      if (done && before === false) announce(untracked(this.confirmedLabel)!);
      before = done;
    });
  }

  /** Safari takes focus off a button that is pressed, and a hold ends with the focus. */
  protected keepPress(event: MouseEvent): void {
    if (this.#hasFocus(this.trigger().nativeElement)) event.preventDefault();
  }

  protected accept(): void {
    if (this.confirmedLabel()) {
      // An app that owns the state answers with it.
      if (this.confirmed() === undefined) this.#confirmed.set(true);
      this.confirmedChange.emit(true);
    }
    this.confirm.emit();
  }

  #hasFocus(element: HTMLElement): boolean {
    return element.contains((element.getRootNode() as Document | ShadowRoot).activeElement);
  }

  /** The state that goes out is `inert`, and the browser drops the focus it holds. The one that comes in gets it. */
  #keepFocus(): void {
    const views: readonly (readonly [HoldToConfirmView, HTMLElement | undefined, HTMLElement | undefined])[] = [
      ['rest', this.rest().nativeElement, this.trigger().nativeElement],
      ['done', this.finished()?.nativeElement, this.told()?.nativeElement],
    ];
    const [, shown, next] = views.find(([view]) => view === this.view())!;
    if (!shown || !next || !views.some(([, out]) => out && out !== shown && this.#hasFocus(out))) return;
    // It cannot take focus while it is hidden, which it still is on the first frame of its transition.
    for (const animation of shown.getAnimations?.() ?? []) {
      if ((animation as Partial<CSSTransition>).transitionProperty === 'visibility') animation.finish();
    }
    next.focus({ preventScroll: true });
  }
}

// The fill has its color only while the button is held, which is when the label on it is in the
// foreground color: the red label of a destructive button cannot be read on a stronger red. It grows
// by its end edge and not by a scale, so `motion-effects` fades the color and leaves the size alone.
// The color goes as slowly as the fill runs back, so both are seen.
export const holdToConfirmProgressVariants = cva('', {
  variants: {
    variant: {
      fill: 'absolute inset-y-0 start-0 end-[calc((1-var(--motion-progress,0))*100%)] -z-10 motion-effects [--motion-duration:var(--motion-duration-morph)] group-data-holding/button:[--motion-duration:var(--motion-duration-effects)]',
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
