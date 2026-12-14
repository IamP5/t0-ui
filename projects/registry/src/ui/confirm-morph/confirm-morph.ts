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

/** The second click of a double click comes within this time, in ms. It must not answer what the first one asked. */
const DOUBLE_CLICK = 400;

/**
 * A key that stays down goes on to press whatever has focus, and an answer moves the focus: to another
 * button, or to a dialog that `(confirm)` opened. So one press of a key is one press, until the key
 * goes up. It outlives the buttons, which an answer may take off the page.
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

    const set = (confirming: boolean, reason: ConfirmMorphChangeReason, event?: Event) => {
      if (context.store.get().confirming === confirming || !change('confirming', confirming, { reason, event })) return;
      changedAt = performance.now();
    };
    /** A click from a key has no `detail`, and neither has one from a switch or a voice. */
    const isSecondClick = (event: Event | undefined) => ((event as UIEvent | undefined)?.detail ?? 0) > 0 && performance.now() - changedAt < DOUBLE_CLICK;

    return {
      ask: (event?: Event) => isSecondClick(event) || set(true, event ? 'trigger-press' : 'imperative', event),
      cancel: (reason: ConfirmMorphChangeReason = 'imperative', event?: Event) =>
        (reason === 'cancel-press' && isSecondClick(event)) || set(false, reason, event),
      confirm(event?: Event) {
        if (!context.store.get().confirming || isSecondClick(event)) return;
        set(false, 'confirm-press', event);
        context.options().onConfirm?.();
      },
      keydown(event: KeyboardEvent) {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        // One that was down before the focus came here presses nothing here either.
        if (event.repeat) event.preventDefault();
        else pressOnce((event.currentTarget as Element).ownerDocument, event.key);
      },
      focusout({ relatedTarget, currentTarget }: FocusEvent) {
        // Safari names no element when a press on a button takes focus away, so only a known one counts.
        if (relatedTarget instanceof Node && !(currentTarget as Element).contains(relatedTarget)) set(false, 'focus-out');
      },
    };
  },
  slots: (slot) => ({
    root: slot({
      state: (state) => state,
      attrs: (state) => ({ 'data-confirming': state.confirming ? '' : undefined }),
      on: {
        keydown: (event, { api }) => api.keydown(event),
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
            onDismiss: (reason, event) => this.handle.api.cancel(reason === 'escape-key' ? 'escape-key' : 'outside-press', event),
          }),
        );
      }
      untracked(() => this.#keepFocus());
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
  protected readonly classes = computed(() => override(cn(buttonGroupVariants(), 'group/button-group max-w-full min-w-full'), this.userClass()));
}

let questions = 0;

@Component({
  selector: '[t0ConfirmMorphQuestion]',
  host: {
    'data-slot': 'confirm-morph-question',
    '[id]': 'id()',
    // A press on the text leaves the focus on the buttons.
    '(mousedown)': '$event.preventDefault()',
    '[class]': 'classes()',
  },
  template: `<span class="truncate"><ng-content /></span>`,
})
export class ConfirmMorphQuestion {
  readonly id = input(`confirm-morph-question-${++questions}`);
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      cn('cn-button-group-text flex min-w-0 grow items-center [&_svg]:pointer-events-none', 'group-has-[>[data-size=xs]]/button-group:text-xs'),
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
