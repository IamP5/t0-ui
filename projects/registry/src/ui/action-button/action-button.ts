import {
  Component,
  DestroyRef,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  numberAttribute,
  output,
  signal,
  untracked,
} from '@angular/core';
import { LucideArrowRight } from '@lucide/angular';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { announce } from '@ui-sdk/core';
import { ActionSwap, ActionSwapItem } from '@/components/ui/action-swap/action-swap';
import { BUTTON_DEFAULT_VARIANT, ButtonStyle } from '@/components/ui/button/button';
import { Spinner } from '@/components/ui/spinner/spinner';
import { cn } from '@/lib/utils';

/** What the button shows: its label, the work while the promise runs, or that the work is done. */
export type ActionButtonStatus = 'idle' | 'pending' | 'success';

// The arrow leaves forward with its face and comes back from behind. One property cannot hold both
// places, so `translate` carries the way out, and `transform` moves it behind once it is hidden. On
// the way back both return to 0 together, so the arrow comes from behind. A press that turns back
// halfway catches `translate` where it is, before `transform` has moved at all. `transform` applies
// after the mirror of right to left, so it turns with the arrow and needs no sign of its own. The way
// out eases as a move does and not as an exit: an exit starts slow, and the face is gone by then.
const arrowClasses = cn(
  '[--action-button-ahead:1] rtl:[--action-button-ahead:-1] rtl:rotate-180 transition-[translate,transform] duration-motion-spatial ease-motion-spatial',
  'in-[[inert]]:[translate:calc(var(--motion-distance-md)*var(--action-button-ahead)*var(--motion-intensity)*var(--motion-movement))_0]',
  'in-[[inert]]:[transform:translateX(calc((var(--motion-distance-md)+var(--motion-distance-sm))*-1*var(--motion-intensity)*var(--motion-movement)))]',
  'in-[[inert]]:[transition:translate_calc(var(--motion-duration-exit)*var(--motion-speed))_var(--motion-ease-spatial),transform_0s_linear_calc(var(--motion-duration-exit)*var(--motion-speed))]',
);

@Component({
  selector: 'button[t0ActionButton]',
  exportAs: 't0ActionButton',
  imports: [ActionSwap, ActionSwapItem, LucideArrowRight, Spinner],
  providers: [{ provide: BUTTON_DEFAULT_VARIANT, useValue: 'default' }],
  hostDirectives: [
    {
      directive: ButtonPrimitive,
      inputs: ['disabled', 'focusableWhenDisabled', 'type', 'pendingAnnouncement', 'debug'],
      outputs: ['action'],
    },
    { directive: ButtonStyle, inputs: ['variant', 'size', 'class'] },
  ],
  host: {
    '[attr.data-status]': 'status()',
    '[attr.aria-label]': 'label() ?? null',
  },
  template: `
    <span t0ActionSwap [value]="status()" [stable]="stable()">
      <span t0ActionSwapItem value="idle">
        <ng-content />
        @if (arrow()) {
          <svg lucideArrowRight data-icon="inline-end" [class]="arrowClasses" />
        }
      </span>
      <span t0ActionSwapItem value="pending">
        @if (!iconOnly()) {
          {{ pendingLabel() }}
        }
        <svg t0Spinner data-icon="inline-end" aria-hidden="true" [attr.data-paused]="status() === 'pending' ? null : ''" />
      </span>
      <span t0ActionSwapItem value="success">
        @if (!iconOnly()) {
          {{ successLabel() }}
        }
        <svg
          data-icon="inline-end"
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M20 6 9 17l-5-5" pathLength="1" class="motion-draw" [attr.data-closed]="status() === 'success' ? null : ''" />
        </svg>
      </span>
    </span>
  `,
})
export class ActionButton {
  /** What it shows, in place of the label, while the promise runs. */
  readonly pendingLabel = input('Saving');
  /** What it shows, and what a screen reader hears, once the promise resolved. */
  readonly successLabel = input('Saved');
  /** Goes back to the label this many milliseconds after the promise resolved. 0 keeps the success. */
  readonly resetAfter = input(2400, { transform: numberAttribute });
  /** Draws an arrow after the label, which leaves forward as the work starts. */
  readonly arrow = input(false, { transform: booleanAttribute });
  /** Keeps the width of the widest of its three faces, so that nothing beside it moves. */
  readonly stable = input(false, { transform: booleanAttribute });
  /** Names a button with an icon alone. A button with text takes its name from the face on show. */
  readonly label = input<string>(undefined, { alias: 'aria-label' });

  /** The promise rejected, or the press threw. It emits the error, and the button shows its label again. */
  readonly actionError = output<unknown>();

  readonly state = inject(ButtonPrimitive).state;

  /** A press whose result is not in yet. */
  readonly #ran = signal(false);
  readonly #succeeded = signal(false);
  /** `idle`, `pending` or `success`. The host has it as `data-status`. */
  readonly status = computed<ActionButtonStatus>(() =>
    this.state().pending ? 'pending' : this.#succeeded() ? 'success' : 'idle',
  );

  readonly #style = inject(ButtonStyle);
  /** A square button has no room for a text. */
  protected readonly iconOnly = computed(() => this.#style.size()?.startsWith('icon') ?? false);
  protected readonly arrowClasses = arrowClasses;

  #timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(ButtonPrimitive).action.subscribe(() => {
      clearTimeout(this.#timer);
      this.#succeeded.set(false);
      this.#ran.set(true);
    });
    // The result is read from the state once the press is over. A promise that is already settled can
    // be pending and done between two reads of the state, so the press itself is what is waited for.
    effect(() => {
      const { pending, error } = this.state();
      if (pending || !this.#ran()) return;
      untracked(() => this.#settle(error));
    });
    inject(DestroyRef).onDestroy(() => clearTimeout(this.#timer));
  }

  #settle(error: unknown): void {
    this.#ran.set(false);
    if (error !== undefined) {
      this.actionError.emit(error);
      return;
    }
    this.#succeeded.set(true);
    announce(this.successLabel());
    const after = this.resetAfter();
    if (after > 0) this.#timer = setTimeout(() => this.#succeeded.set(false), after);
  }
}
