import {
  Component,
  Directive,
  ElementRef,
  afterRenderEffect,
  booleanAttribute,
  computed,
  contentChild,
  forwardRef,
  inject,
  input,
  linkedSignal,
  numberAttribute,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { usePart, usePrimitive } from '@ui-sdk/angular/primitive';
import { bindLayer, createChange, definePrimitive, type ChangeDetails } from '@ui-sdk/core';
import type { ClassValue } from 'clsx';
import { BUTTON_DEFAULT_VARIANT, ButtonStyle } from '@/components/ui/button/button';
import { buttonGroupVariants } from '@/components/ui/button-group/button-group';
import { AutoSize } from '@/lib/auto-size';
import { motionOf } from '@/lib/motion-policy';
import { afterPress, isSecondClick, pressOnce } from '@/lib/press';
import { cn, override } from '@/lib/utils';

export type ConfirmMorphChangeReason =
  | 'trigger-press'
  | 'confirm-press'
  | 'cancel-press'
  | 'escape-key'
  | 'outside-press'
  | 'focus-out'
  | 'timeout'
  | 'imperative';
/** What `(beforeConfirmingChange)` emits: whether it is about to ask, why, and `cancel()` to leave it as it is. */
export type ConfirmMorphChange = ChangeDetails<ConfirmMorphChangeReason> & { value: boolean };

interface ConfirmMorphState {
  confirming: boolean;
}

interface ConfirmMorphOptions {
  confirming?: boolean;
  defaultConfirming?: boolean;
  onConfirmingChange?: (confirming: boolean, details: ChangeDetails<ConfirmMorphChangeReason>) => void;
  onConfirm?: () => void;
}

// ui-sdk ships no part for a question that takes the place of a button. This primitive holds whether it
// asks, and every way to answer. The buttons are ui-sdk's, so an agent presses them by name, and it
// hides itself from the agent, which would find the same actions twice.
export const confirmMorph = definePrimitive({
  name: 'confirm-morph',
  options: {
    confirming: 'boolean',
    defaultConfirming: 'boolean',
    onConfirmingChange: 'callback',
    onConfirm: 'callback',
  },
  controlled: ['confirming'],
  state: (options: ConfirmMorphOptions): ConfirmMorphState => ({ confirming: options.confirming ?? options.defaultConfirming ?? false }),
  sync: (options) => (options.confirming === undefined ? {} : { confirming: options.confirming }),
  api: (context) => {
    const change = createChange(context);
    let changedAt = -Infinity;
    /** A press elsewhere is not over yet. The question goes away after it. */
    let leaving = false;

    const set = (confirming: boolean, reason: ConfirmMorphChangeReason, event?: Event) => {
      if (context.store.get().confirming === confirming || !change('confirming', confirming, { reason, event })) return;
      changedAt = performance.now();
    };

    const leave = (reason: 'outside-press' | 'focus-out', event: Event) => {
      if (leaving) return;
      if (event.type !== 'pointerdown') return set(false, reason, event);
      leaving = true;
      const root = context.element('root')!;
      afterPress(root.ownerDocument, () => {
        if (leaving && root.isConnected) set(false, reason, event);
        leaving = false;
      });
    };

    return {
      leave,
      ask(event?: Event) {
        leaving = false;
        if (!isSecondClick(event, changedAt)) set(true, event ? 'trigger-press' : 'imperative', event);
      },
      cancel: (reason: ConfirmMorphChangeReason = 'imperative', event?: Event) =>
        (reason === 'cancel-press' && isSecondClick(event, changedAt)) || set(false, reason, event),
      confirm(event?: Event) {
        if (!context.store.get().confirming || isSecondClick(event, changedAt)) return;
        // Also where the app keeps the question, so a double click confirms once.
        changedAt = performance.now();
        set(false, 'confirm-press', event);
        context.options().onConfirm?.();
      },
      focusout(event: FocusEvent) {
        const { relatedTarget, currentTarget } = event;
        // Safari names no element when a press on a button takes focus away, so only a known one counts.
        if (relatedTarget instanceof Node && !(currentTarget as Element).contains(relatedTarget)) leave('focus-out', event);
      },
    };
  },
  slots: (slot) => ({
    root: slot({
      state: (state) => state,
      attrs: (state) => ({ 'data-confirming': state.confirming ? '' : undefined }),
      on: {
        keydown: (event) => pressOnce(event),
        focusout: (event, { api }) => api.focusout(event),
      },
    }),
  }),
  agent: { shown: () => false },
});

// Both states lie in one grid cell. The one that is out leaves the flow, so the width is that of the
// state on show, and `t0AutoSize` moves it from one to the other on the timing of the fade. Any other
// change of the width, such as a window that is resized, is not animated: `data-instant` is off only
// while the states change places. The wrapper clips what is wider than it on the way, 4px outside the
// buttons, so their focus ring stays.
@Component({
  selector: '[t0ConfirmMorph]',
  exportAs: 't0ConfirmMorph',
  imports: [AutoSize],
  host: {
    '[class]': 'classes()',
    '(pointerenter)': 'resting.set(true)',
    '(pointerleave)': 'resting.set(false)',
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
        <span
          #rest
          class="grid w-full grid-cols-1 [--motion-blur-from:0px] [--motion-swap-scale:1]"
          [attr.inert]="state().confirming ? '' : null"
          [attr.aria-hidden]="state().confirming ? 'true' : null"
        >
          <ng-content select="[t0ConfirmMorphTrigger]" />
        </span>
        <span
          #choice
          class="grid w-full grid-cols-1 [--motion-blur-from:0px] [--motion-swap-scale:1]"
          [attr.inert]="state().confirming ? null : ''"
          [attr.aria-hidden]="state().confirming ? null : 'true'"
        >
          <ng-content select="[t0ConfirmMorphActions]" />
        </span>
      </span>
    </span>
  `,
})
export class ConfirmMorph {
  readonly confirming = input<boolean>();
  /** Starts with the question. It takes focus only when it is asked later. */
  readonly defaultConfirming = input(false, { transform: booleanAttribute });
  /** Goes back by itself after this many milliseconds. The time stands still while the pointer is on it, and a key starts it again. 0 waits for an answer. */
  readonly timeout = input(0, { transform: numberAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  /** A person pressed the button that confirms. */
  readonly confirm = output<void>();
  readonly confirmingChange = output<boolean>();
  readonly beforeConfirmingChange = output<ConfirmMorphChange>();

  readonly handle = usePrimitive(confirmMorph, () => ({
    confirming: this.confirming(),
    defaultConfirming: this.defaultConfirming() || undefined,
    onConfirmingChange: (confirming, details) => {
      this.beforeConfirmingChange.emit({ ...details, value: confirming });
      if (!details.canceled) this.confirmingChange.emit(confirming);
    },
    onConfirm: () => this.confirm.emit(),
  }));
  /** `confirming` tells whether it asks. */
  readonly state = usePart(this.handle, 'root').state;

  readonly #confirming = computed(() => this.state().confirming);
  protected readonly swapping = linkedSignal<boolean, boolean>({ source: this.#confirming, computation: (_, before) => before !== undefined });
  protected readonly resting = signal(false);
  /** Grows with each key, which shows that somebody is there. */
  readonly #keys = signal(0);

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly rest = viewChild.required<ElementRef<HTMLElement>>('rest');
  private readonly choice = viewChild.required<ElementRef<HTMLElement>>('choice');
  private readonly triggerPart = contentChild<unknown, ElementRef<HTMLElement>>(forwardRef(() => ConfirmMorphTrigger), { read: ElementRef, descendants: true });
  private readonly cancelPart = contentChild<unknown, ElementRef<HTMLElement>>(forwardRef(() => ConfirmMorphCancel), { read: ElementRef, descendants: true });

  protected readonly classes = computed(() => override('inline-grid max-w-full shrink-0 grid-cols-1', this.userClass()));

  constructor() {
    this.#host.addEventListener('keydown', () => this.#keys.update((keys) => keys + 1));
    afterRenderEffect((onCleanup) => {
      // As a layer, the question takes Escape before a dialog around it does.
      if (this.#confirming()) {
        onCleanup(
          bindLayer(this.choice().nativeElement, {
            onDismiss: (reason, event) =>
              reason === 'escape-key' ? this.handle.api.cancel('escape-key', event) : this.handle.api.leave('outside-press', event),
          }),
        );
      }
      untracked(() => {
        this.#keepFocus();
        // Nothing fades at level none, so no transition ends either.
        if (this.swapping() && motionOf(this.#host).mode === 'instant') this.swapping.set(false);
      });
    });
    afterRenderEffect((onCleanup) => {
      const timeout = this.timeout();
      this.#keys();
      if (!this.#confirming() || this.resting() || !(timeout > 0)) return;
      const timer = setTimeout(() => this.handle.api.cancel('timeout'), timeout);
      onCleanup(() => clearTimeout(timer));
    });
  }

  /** Asks, as a press of the trigger does. */
  ask(): void {
    this.handle.api.ask();
  }

  /** Goes back to the trigger and confirms nothing. */
  cancel(): void {
    this.handle.api.cancel();
  }

  /** The state that goes out is `inert`, and the browser drops the focus it holds. No gets it, and then the trigger. */
  #keepFocus(): void {
    const [rest, choice] = [this.rest().nativeElement, this.choice().nativeElement];
    const [out, shown, next] = this.#confirming() ? [rest, choice, this.cancelPart()] : [choice, rest, this.triggerPart()];
    if (!out.contains((out.getRootNode() as Document | ShadowRoot).activeElement)) return;
    // It cannot take focus while it is hidden, which it still is on the first frame of its transition.
    for (const animation of shown.getAnimations?.() ?? []) {
      if ((animation as Partial<CSSTransition>).transitionProperty === 'visibility') animation.finish();
    }
    next?.nativeElement.focus({ preventScroll: true });
  }
}

@Directive({
  selector: 'button[t0ConfirmMorphTrigger]',
  providers: [{ provide: BUTTON_DEFAULT_VARIANT, useValue: 'outline' }],
  hostDirectives: [
    {
      directive: ButtonPrimitive,
      inputs: ['disabled', 'focusableWhenDisabled', 'type', 'pendingAnnouncement', 'debug'],
      outputs: ['action'],
    },
    { directive: ButtonStyle, inputs: ['variant', 'size', 'class'] },
  ],
})
export class ConfirmMorphTrigger {
  readonly state = inject(ButtonPrimitive).state;

  constructor() {
    const root = inject(ConfirmMorph);
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    inject(ButtonPrimitive).action.subscribe(({ event }) => {
      // Safari gives a button no focus when it is clicked, and the focus here goes on to the new buttons.
      host.focus({ preventScroll: true });
      root.handle.api.ask(event);
    });
  }
}

// A button group, so the question and its answers are one shape, as the trigger is. Where there is no
// room for all of it, the question gets shorter and the buttons stay whole.
@Directive({
  selector: '[t0ConfirmMorphActions]',
  host: {
    role: 'group',
    'data-slot': 'confirm-morph-actions',
    '[attr.aria-labelledby]': 'question()?.id()',
    '[class]': 'classes()',
  },
})
export class ConfirmMorphActions {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly question = contentChild(forwardRef(() => ConfirmMorphQuestion));
  protected readonly classes = computed(() => override(cn(buttonGroupVariants(), 'max-w-full min-w-full'), this.userClass()));
}

let questions = 0;

// A text that does not fit ends with an ellipsis. While the box still grows there is none, or it would
// run through the text. `data-instant` is on the box once the two states have changed places.
@Component({
  selector: '[t0ConfirmMorphQuestion]',
  host: {
    'data-slot': 'confirm-morph-question',
    '[id]': 'id()',
    // A press on the text leaves the focus on the buttons.
    '(mousedown)': '$event.preventDefault()',
    '[class]': 'classes()',
  },
  template: `<span class="overflow-hidden whitespace-nowrap in-data-instant:text-ellipsis"><ng-content /></span>`,
})
export class ConfirmMorphQuestion {
  readonly id = input(`confirm-morph-question-${++questions}`);
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'cn-button-group-text cn-confirm-morph-question flex min-w-0 grow items-center [&_svg]:pointer-events-none',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: 'button[t0ConfirmMorphConfirm]',
  providers: [{ provide: BUTTON_DEFAULT_VARIANT, useValue: 'destructive' }],
  hostDirectives: [
    {
      directive: ButtonPrimitive,
      inputs: ['disabled', 'focusableWhenDisabled', 'type', 'pendingAnnouncement', 'debug'],
      outputs: ['action'],
    },
    { directive: ButtonStyle, inputs: ['variant', 'size', 'class'] },
  ],
})
export class ConfirmMorphConfirm {
  readonly state = inject(ButtonPrimitive).state;

  constructor() {
    const root = inject(ConfirmMorph);
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    inject(ButtonPrimitive).action.subscribe(({ event }) => {
      host.focus({ preventScroll: true });
      root.handle.api.confirm(event);
    });
  }
}

@Directive({
  selector: 'button[t0ConfirmMorphCancel]',
  providers: [{ provide: BUTTON_DEFAULT_VARIANT, useValue: 'outline' }],
  hostDirectives: [
    {
      directive: ButtonPrimitive,
      inputs: ['disabled', 'focusableWhenDisabled', 'type', 'pendingAnnouncement', 'debug'],
      outputs: ['action'],
    },
    { directive: ButtonStyle, inputs: ['variant', 'size', 'class'] },
  ],
})
export class ConfirmMorphCancel {
  readonly state = inject(ButtonPrimitive).state;

  constructor() {
    const root = inject(ConfirmMorph);
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    inject(ButtonPrimitive).action.subscribe(({ event }) => {
      host.focus({ preventScroll: true });
      root.handle.api.cancel('cancel-press', event);
    });
  }
}
