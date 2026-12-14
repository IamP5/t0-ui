import {
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  afterEveryRender,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
  signal,
  type OnInit,
} from '@angular/core';
import { LucideCheck } from '@lucide/angular';
import { usePart, usePrimitive } from '@ui-sdk/angular/primitive';
import {
  animateIn,
  announce,
  createChange,
  createRovingFocus,
  definePrimitive,
  idPart,
  isRTL,
  type ChangeDetails,
} from '@ui-sdk/core';
import type { ClassValue } from 'clsx';
import { AutoSize } from '@/lib/auto-size';
import { cn, override } from '@/lib/utils';

export type StepperOrientation = 'horizontal' | 'vertical';
export type StepperValueChangeReason = 'item-press' | 'next-press' | 'previous-press' | 'imperative';
/** What `(beforeValueChange)` emits: the step about to show, why, and `cancel()` to stay. */
export type StepperValueChange = ChangeDetails<StepperValueChangeReason> & { value: string };

export interface StepperStep {
  value: string;
  disabled?: boolean;
  invalid?: boolean;
  /** Without it, a step is complete once the flow is past it. */
  complete?: boolean;
  /** Whether a `t0StepperTitle` is there to name the content. */
  titled?: boolean;
}

/** Where the flow is, for a text such as "Step 2 of 4". */
export interface StepperProgress {
  /** The step on show, or `null` before there is one. */
  value: string | null;
  /** The place of the step on show, from 1. It is `total` when the flow has ended. */
  current: number;
  total: number;
  first: boolean;
  last: boolean;
  /** The value names no step, so every step is done. */
  ended: boolean;
}

export interface StepperItemState {
  /** The place of the step, from 1. */
  number: number;
  current: boolean;
  complete: boolean;
  invalid: boolean;
  disabled: boolean;
  /** Whether a press goes to the step. */
  reachable: boolean;
}

interface StepperOptions {
  value?: string;
  defaultValue?: string;
  steps?: readonly StepperStep[];
  orientation?: StepperOrientation;
  linear?: boolean;
  announcement?: (progress: StepperProgress, title: string) => string;
  onValueChange?: (value: string, details: ChangeDetails<StepperValueChangeReason>) => void;
}

interface StepperStore {
  value: string | null;
  /** The step that shows while there is no `value`, so that a step the app adds in front of it does not take its place. */
  start: string | null;
  steps: readonly StepperStep[];
  orientation: StepperOrientation;
  linear: boolean;
  focused: string | null;
  /** The way the last move went on the screen, which `motion-slide` reads. */
  direction: 'up' | 'down' | 'left' | 'right' | null;
}

interface OfStep {
  value: string;
}

const placeOf = (state: StepperStore, value: string | null) => state.steps.findIndex((step) => step.value === value);

/** The step on show. Without a value it is the one that was the first with nothing to disable it. */
const currentOf = (state: StepperStore) =>
  state.value ?? (placeOf(state, state.start) >= 0 ? state.start : (state.steps.find((step) => !step.disabled)?.value ?? null));

const progressOf = (state: StepperStore): StepperProgress => {
  const value = currentOf(state);
  const at = placeOf(state, value);
  const total = state.steps.length;
  const ended = value !== null && total > 0 && at === -1;
  const enabled = state.steps.filter((step) => !step.disabled || step.value === value);
  return {
    value,
    current: ended ? total : at + 1,
    total,
    first: !ended && enabled[0]?.value === value,
    last: ended || enabled.at(-1)?.value === value,
    ended,
  };
};

const stepOf = (state: StepperStore, value: string): StepperItemState => {
  const { value: now, ended } = progressOf(state);
  const at = placeOf(state, value);
  const to = placeOf(state, now);
  const complete = (step: StepperStep, index: number) => !step.invalid && (step.complete ?? (ended || index < to));
  const step = state.steps[at];
  return {
    number: at + 1,
    current: value === now,
    complete: !!step && complete(step, at),
    invalid: !!step?.invalid,
    disabled: !!step?.disabled,
    reachable:
      !!step && !step.disabled && (!state.linear || ended || at <= to || state.steps.slice(0, at).every((before, index) => before.disabled || complete(before, index))),
  };
};

const stepAttrs = (state: StepperStore, value: string) => {
  const { current, complete, invalid, disabled } = stepOf(state, value);
  return {
    'data-orientation': state.orientation,
    'data-current': current ? '' : undefined,
    'data-complete': complete ? '' : undefined,
    'data-upcoming': current || complete || invalid ? undefined : '',
    'data-invalid': invalid ? '' : undefined,
    'data-disabled': disabled ? '' : undefined,
  };
};

/** What each part of an item has in common. */
const stepPart = {
  props: { value: 'string' } as const,
  state: (state: StepperStore, part: { props: OfStep }) => stepOf(state, part.props.value),
  attrs: (state: StepperStore, part: { props: OfStep }) => stepAttrs(state, part.props.value),
};
const hiddenStepPart = {
  ...stepPart,
  attrs: (state: StepperStore, part: { props: OfStep }) => ({ ...stepAttrs(state, part.props.value), 'aria-hidden': 'true' }),
};

// ui-sdk ships no stepper, and its guide says what one is: a list of buttons with one tab stop and
// `aria-current="step"`. It is no tab list, because a step can be complete, wrong or out of reach.
export const stepper = definePrimitive({
  name: 'stepper',
  options: {
    value: 'string',
    defaultValue: 'string',
    steps: 'value',
    orientation: 'string',
    linear: 'boolean',
    announcement: 'action',
    onValueChange: 'callback',
  },
  controlled: ['value'],
  state: (options: StepperOptions): StepperStore => ({
    value: options.value ?? options.defaultValue ?? null,
    start: null,
    steps: options.steps ?? [],
    orientation: options.orientation ?? 'horizontal',
    linear: options.linear ?? false,
    focused: null,
    direction: null,
  }),
  sync: (options) => ({
    ...(options.value === undefined ? {} : { value: options.value }),
    steps: options.steps ?? [],
    orientation: options.orientation ?? 'horizontal',
    linear: options.linear ?? false,
  }),
  api: (context) => {
    const change = createChange(context);
    const { store } = context;
    const roving = createRovingFocus(context, {
      slot: 'trigger',
      key: 'focused',
      orientation: () => store.get().orientation,
      remember: false,
      preferred: (item) => item.key === currentOf(store.get()),
      claims: (state, item) => {
        const { value, ended } = progressOf(state);
        return item.key === (ended ? state.steps[0]?.value : value);
      },
    });

    const keepStart = () => {
      const start = currentOf(store.get());
      if (store.get().value === null && start !== store.get().start) store.set({ start });
    };
    keepStart();
    context.onOptions(keepStart);

    const titleOf = (value: string) =>
      (context.element('title', value) ?? context.element('trigger', value))?.textContent?.trim().replace(/\s+/g, ' ') ??
      // The content that shows when the flow has ended has no step to name it.
      context.element('content', value)?.getAttribute('aria-label') ??
      '';

    let frame = 0;
    context.onDestroy(() => cancelAnimationFrame(frame));
    /** The content that had focus is about to be hidden, so focus goes to the one that takes its place. */
    const moveFocus = (from: string, to: string) => {
      const old = context.element('content', from);
      if (!old?.contains((old.getRootNode() as Document | ShadowRoot).activeElement)) return false;
      if (!context.element('content', to)) return false;
      cancelAnimationFrame(frame);
      // It is still hidden until the adapter has written its attributes.
      frame = requestAnimationFrame(() => context.element('content', to)?.focus({ preventScroll: true }));
      return true;
    };

    // Every move ends here, also one that the app makes through `value`.
    let shown = currentOf(store.get());
    context.onDestroy(
      store.subscribe(() => {
        const state = store.get();
        const from = shown;
        shown = currentOf(state);
        if (from === null || shown === null || from === shown) return;
        const progress = progressOf(state);
        const back = !progress.ended && placeOf(state, from) > placeOf(state, shown);
        const root = context.element('root');
        const ahead = state.orientation === 'vertical' ? 'down' : root && isRTL(root) ? 'left' : 'right';
        const opposite = { down: 'up', left: 'right', right: 'left' } as const;
        store.set({ direction: back || placeOf(state, from) === -1 ? opposite[ahead] : ahead });
        if (!root || moveFocus(from, shown)) return;
        cancelAnimationFrame(frame);
        // The app may have added the step with the same change, so its title is read once it is drawn.
        frame = requestAnimationFrame(() => {
          if (shown === null) return;
          const text = (context.options().announcement ?? announceStep)(progressOf(store.get()), titleOf(shown));
          if (text) announce(text, { doc: root.ownerDocument });
        });
      }),
    );

    const move = (by: 1 | -1, reason: StepperValueChangeReason, event?: Event) => {
      const { steps } = store.get();
      const value = currentOf(store.get());
      const enabled = steps.filter((step) => !step.disabled || step.value === value);
      const at = enabled.findIndex((step) => step.value === value);
      // From the end of the flow, back is the last step.
      const to = at === -1 ? (by === -1 ? enabled.at(-1) : undefined) : enabled[at + by];
      return to ? change('value', to.value, { reason, event }) : false;
    };

    return {
      roving,
      next: (event?: Event) => move(1, 'next-press', event),
      previous: (event?: Event) => move(-1, 'previous-press', event),
      goTo: (value: string, event?: Event) => value !== currentOf(store.get()) && change('value', value, { reason: 'imperative', event }),
      press(value: string, event?: Event) {
        const { current, reachable } = stepOf(store.get(), value);
        if (reachable && !current) change('value', value, { reason: 'item-press', event });
      },
      /** The move an agent may make. It stops where a person would. */
      setValue(value: string) {
        const state = store.get();
        const reachable = state.steps.filter((step) => stepOf(state, step.value).reachable);
        if (!reachable.some((step) => step.value === value)) {
          throw new Error(`The step "${value}" cannot be chosen now. These can: ${reachable.map((step) => step.value).join(', ')}.`);
        }
        return value !== currentOf(state) && change('value', value, { reason: 'imperative' });
      },
      steps: () => store.get().steps.map(({ value }) => ({ value, label: titleOf(value) || value })),
    };
  },
  slots: (slot) => ({
    root: slot<object, StepperProgress>({
      role: 'group',
      state: (state) => progressOf(state),
      attrs: (state, part) => ({
        id: part.id,
        'data-orientation': state.orientation,
        'data-ended': progressOf(state).ended ? '' : undefined,
      }),
    }),
    list: slot({ attrs: (state) => ({ 'data-orientation': state.orientation }) }),
    item: slot<OfStep, StepperItemState>(stepPart),
    trigger: slot<OfStep, StepperItemState>({
      ...stepPart,
      attrs: (state, part) => ({
        ...stepAttrs(state, part.props.value),
        type: 'button',
        id: `${part.id}-${idPart(part.props.value)}-trigger`,
        tabindex: part.api.roving.tabIndex(state, part),
        'aria-current': stepOf(state, part.props.value).current ? 'step' : undefined,
        'aria-disabled': stepOf(state, part.props.value).reachable ? undefined : 'true',
      }),
      press: ({ key, api }, event) => api.press(key, event),
      on: {
        keydown: (event, { el, api }) => void (el && api.roving.keydown(event, el)),
        // The step in focus is the tab stop, so Shift+Tab leaves the list and does not go to the current step.
        focusin: (_event, { api }) => api.roving.check(),
      },
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
    indicator: slot<OfStep, StepperItemState>(hiddenStepPart),
    separator: slot<OfStep, StepperItemState>(hiddenStepPart),
    title: slot<OfStep, StepperItemState>({
      ...stepPart,
      attrs: (state, part) => ({ ...stepAttrs(state, part.props.value), id: `${part.id}-${idPart(part.props.value)}-title` }),
    }),
    description: slot<OfStep, StepperItemState>(stepPart),
    content: slot<OfStep, { current: boolean }>({
      role: 'group',
      props: { value: 'string' },
      state: (state, part) => ({ current: currentOf(state) === part.props.value }),
      attrs: (state, part) => {
        const { value } = part.props;
        const step = state.steps[placeOf(state, value)];
        const current = currentOf(state) === value;
        return {
          // It takes focus when a button inside the last content asked for this one.
          tabindex: '-1',
          hidden: current ? undefined : '',
          'aria-labelledby': step && `${part.id}-${idPart(value)}-${step.titled ? 'title' : 'trigger'}`,
          'data-orientation': state.orientation,
          'data-current': current ? '' : undefined,
          'data-activation-direction': state.direction ?? undefined,
        };
      },
      bind: (el, part) => {
        const on = () => currentOf(part.store.get()) === part.props.value;
        let was = on();
        let stop: (() => void) | undefined;
        const unsubscribe = part.store.subscribe(() => {
          if (was === on()) return;
          was = on();
          stop?.();
          stop = was ? animateIn(el) : undefined;
        });
        return () => {
          unsubscribe();
          stop?.();
        };
      },
    }),
  }),
  agent: { actions: ['setValue'], items: (api) => api.steps(), reveals: true },
});

const announceStep = ({ current, total, ended }: StepperProgress, title: string): string =>
  ended ? title : `Step ${current} of ${total}${title && `: ${title}`}`;

@Directive({
  selector: '[t0Stepper]',
  exportAs: 't0Stepper',
  host: { '[class]': 'classes()' },
})
export class Stepper {
  /** The step on show. A value that no step has ends the flow: every step is complete. */
  readonly value = input<string>();
  /** The step on show at first. Without it, the first step that is not disabled. */
  readonly defaultValue = input<string>();
  readonly orientation = input<StepperOrientation>('horizontal');
  /** Keeps a person from choosing a step before the ones in front of it are complete. */
  readonly linear = input(false, { transform: booleanAttribute });
  /** Read after the name of a complete step, which the eye sees as a check. */
  readonly completeLabel = input('Completed');
  /** Read after the name of an invalid step. */
  readonly invalidLabel = input('Needs attention');
  /**
   * What a screen reader hears when another step shows and focus stays where it is. An empty text says
   * nothing. When the flow has ended, the title is the `aria-label` of the content that shows.
   */
  readonly announcement = input<(progress: StepperProgress, title: string) => string>(announceStep);
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly valueChange = output<string>();
  readonly beforeValueChange = output<StepperValueChange>();

  readonly #items = signal<readonly StepperItem[]>([]);
  readonly #steps = computed(() => [...this.#items()].sort(byPlace).map((item) => item.step()));

  readonly handle = usePrimitive(stepper, () => ({
    value: this.value(),
    defaultValue: this.defaultValue(),
    steps: this.#steps(),
    orientation: this.orientation(),
    linear: this.linear(),
    announcement: this.announcement(),
    onValueChange: (value, details) => {
      this.beforeValueChange.emit({ ...details, value });
      if (!details.canceled) this.valueChange.emit(value);
    },
  }));
  /** `value`, `current`, `total`, `first`, `last` and `ended`. */
  readonly state = usePart(this.handle, 'root').state;

  protected readonly classes = computed(() =>
    override(cn('cn-stepper flex w-full min-w-0 gap-6 [--stepper-gap:--spacing(6)]', !this.vertical() && 'flex-col'), this.userClass()),
  );

  /** Read by the parts, whose classes follow it as classes of their own, so that one of the app wins. */
  readonly vertical = computed(() => this.orientation() === 'vertical');

  /** Shows the step after this one. It does nothing on the last step. */
  next(event?: Event): void {
    this.handle.api.next(event);
  }

  previous(event?: Event): void {
    this.handle.api.previous(event);
  }

  /** Shows a step, also one that `linear` keeps from a person, or ends the flow with a value no step has. */
  goTo(value: string, event?: Event): void {
    this.handle.api.goTo(value, event);
  }

  constructor() {
    // A `@for` that moves its items tells nobody, so the page is asked for their order.
    afterEveryRender({
      read: () => {
        const items = this.#items();
        const placed = [...items].sort(byPlace);
        if (placed.some((item, index) => item !== items[index])) this.#items.set(placed);
      },
    });
  }

  /** Called by each item, so that an item may sit in a component of the app. Returns how to leave. */
  register(item: StepperItem): () => void {
    this.#items.update((items) => [...items, item]);
    return () => this.#items.update((items) => items.filter((other) => other !== item));
  }
}

// Items are in the order they were made, also on the server. One that is added in between is sorted
// to its place on the page.
const byPlace = ({ element: a }: StepperItem, { element: b }: StepperItem): number => {
  const place = a.compareDocumentPosition?.(b) ?? 0;
  if (place & 1) return 0;
  return place & 4 ? -1 : place & 2 ? 1 : 0;
};

@Directive({
  selector: '[t0StepperList]',
  host: { '[class]': 'classes()' },
})
export class StepperList {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  private readonly root = inject(Stepper);
  readonly state = usePart(this.root.handle, 'list').state;

  protected readonly classes = computed(() =>
    override(
      cn('flex min-w-0', this.root.vertical() ? 'shrink-0 flex-col gap-(--stepper-gap)' : '@container/stepper-list w-full'),
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0StepperItem]',
  exportAs: 't0StepperItem',
  host: { '[class]': 'classes()' },
})
export class StepperItem implements OnInit {
  readonly value = input.required<string>();
  /** Says whether the step is complete. Without it, it is once the flow is past it. */
  readonly complete = input<boolean | undefined, unknown>(undefined, {
    transform: (value) => (value === undefined || value === null ? undefined : booleanAttribute(value)),
  });
  /** Marks a step that has to be looked at again. It is never complete. */
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly root = inject(Stepper);
  readonly element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** Set by the title of the step, which names its content. */
  readonly titled = signal(false);
  readonly step = computed(
    (): StepperStep => ({
      value: this.value(),
      complete: this.complete(),
      invalid: this.invalid(),
      disabled: this.disabled(),
      titled: this.titled(),
    }),
  );
  /** `number`, `current`, `complete`, `invalid`, `disabled` and `reachable`. */
  readonly state = usePart(this.root.handle, 'item', () => ({ value: this.value() })).state;

  readonly #destroyRef = inject(DestroyRef);

  protected readonly classes = computed(() =>
    override(cn('relative min-w-0', !this.root.vertical() && 'flex-1 px-1'), this.userClass()),
  );

  ngOnInit(): void {
    this.#destroyRef.onDestroy(this.root.register(this));
  }
}

// An agent finds each step as a button by its name, as a person does. The stepper draws the element,
// and its slot has the same `data-slot`, so the two parts on it write nothing that differs.
export const stepperTrigger = definePrimitive({
  name: 'stepper-trigger',
  options: { disabled: 'boolean' },
  state: (options: { disabled?: boolean }) => ({ disabled: !!options.disabled }),
  sync: (options) => ({ disabled: !!options.disabled }),
  api: () => ({}),
  slots: (slot) => ({ root: slot({}) }),
  // An agent presses a button of its own accord, so there is no method to name.
  agent: { actions: [] },
});

// The focus ring is on the indicator, because one around the whole trigger would cross the separators.
@Component({
  selector: 'button[t0StepperTrigger]',
  exportAs: 't0StepperTrigger',
  host: { '[class]': 'classes()' },
  template: `
    <ng-content />
    @if (state().complete) {
      <span class="sr-only">{{ item.root.completeLabel() }}</span>
    } @else if (state().invalid) {
      <span class="sr-only">{{ item.root.invalidLabel() }}</span>
    }
  `,
})
export class StepperTrigger {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly item = inject(StepperItem);
  readonly state = usePart(this.item.root.handle, 'trigger', () => ({ value: this.item.value() })).state;

  constructor() {
    usePart(usePrimitive(stepperTrigger, () => ({ disabled: !this.state().reachable })), 'root');
  }

  protected readonly classes = computed(() =>
    override(
      cn(
        'group/stepper-trigger grid w-full outline-none aria-disabled:pointer-events-none data-disabled:opacity-50',
        this.item.root.vertical() ? 'grid-cols-[auto_minmax(0,1fr)] gap-x-3 text-start' : 'justify-items-center text-center',
      ),
      this.userClass(),
    ),
  );
}

// `motion-swap` and the colors of the indicator each have a transition, so each has an element.
@Component({
  selector: '[t0StepperIndicator]',
  exportAs: 't0StepperIndicator',
  imports: [LucideCheck],
  host: { '[class]': 'classes()' },
  template: `
    <span class="motion-swap">
      <span [attr.data-swap]="state().complete || state().invalid ? 'out' : null" class="flex items-center justify-center"><ng-content>{{ state().number }}</ng-content></span>
      <span [attr.data-swap]="state().invalid ? null : 'out'">!</span>
      <svg lucideCheck [attr.data-swap]="state().complete ? null : 'out'" />
    </span>
  `,
})
export class StepperIndicator {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  private readonly item = inject(StepperItem);
  readonly state = usePart(this.item.root.handle, 'indicator', () => ({ value: this.item.value() })).state;

  protected readonly classes = computed(() =>
    override(
      cn(
        'cn-stepper-indicator motion-effects flex size-(--stepper-marker) shrink-0 items-center justify-center border leading-none font-medium tabular-nums data-complete:border-primary data-complete:bg-primary data-complete:text-primary-foreground data-current:border-primary data-invalid:border-destructive data-invalid:bg-transparent data-invalid:text-destructive data-upcoming:text-foreground/70 dark:data-complete:bg-primary dark:data-invalid:bg-transparent [&_svg]:pointer-events-none [&_svg]:shrink-0',
        this.item.root.vertical() && 'row-span-2',
      ),
      this.userClass(),
    ),
  );
}

// The line in the color of a complete step is the span, which grows along the separator.
@Component({
  selector: '[t0StepperSeparator]',
  exportAs: 't0StepperSeparator',
  host: { '[class]': 'classes()' },
  template: `<span
    data-slot="stepper-separator-fill"
    class="motion-morph absolute start-0 top-0 h-0 w-full bg-primary group-data-complete/stepper-separator:h-full group-data-[orientation=horizontal]/stepper-separator:h-full group-data-[orientation=horizontal]/stepper-separator:w-0 group-data-[orientation=horizontal]/stepper-separator:group-data-complete/stepper-separator:w-full"
  ></span>`,
})
export class StepperSeparator {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  private readonly item = inject(StepperItem);
  readonly state = usePart(this.item.root.handle, 'separator', () => ({ value: this.item.value() })).state;

  // It goes from this marker to the next one, with the same space at both ends.
  protected readonly classes = computed(() =>
    override(
      cn(
        'group/stepper-separator pointer-events-none absolute bg-border [[data-slot=stepper-item]:last-child>&]:hidden',
        this.item.root.vertical()
          ? 'start-[calc((var(--stepper-marker)-1px)/2)] top-[calc(var(--stepper-marker)+--spacing(1.5))] bottom-[calc(--spacing(1.5)-var(--stepper-gap))] w-px'
          : 'start-[calc(50%+var(--stepper-marker)/2+--spacing(2))] end-[calc(var(--stepper-marker)/2+--spacing(2)-50%)] top-[calc((var(--stepper-marker)-1px)/2)] h-px',
      ),
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0StepperTitle]',
  exportAs: 't0StepperTitle',
  host: { '[class]': 'classes()' },
})
export class StepperTitle {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  private readonly item = inject(StepperItem);
  readonly state = usePart(this.item.root.handle, 'title', () => ({ value: this.item.value() })).state;

  protected readonly classes = computed(() =>
    override(
      cn(
        'cn-item-title motion-effects min-w-0 wrap-anywhere hyphens-auto data-upcoming:text-muted-foreground group-hover/stepper-trigger:text-foreground',
        this.item.root.vertical() ? 'pt-[calc((max(var(--stepper-marker),1lh)-1lh)/2)]' : 'mt-2',
      ),
      this.userClass(),
    ),
  );

  constructor() {
    this.item.titled.set(true);
    inject(DestroyRef).onDestroy(() => this.item.titled.set(false));
  }
}

@Directive({
  selector: '[t0StepperDescription]',
  exportAs: 't0StepperDescription',
  host: { '[class]': 'classes()' },
})
export class StepperDescription {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  private readonly item = inject(StepperItem);
  readonly state = usePart(this.item.root.handle, 'description', () => ({ value: this.item.value() })).state;

  protected readonly classes = computed(() =>
    override(
      cn(
        'cn-item-description motion-effects min-w-0 text-pretty wrap-anywhere data-invalid:text-destructive',
        !this.item.root.vertical() && 'text-center @max-md/stepper-list:not-data-invalid:sr-only',
      ),
      this.userClass(),
    ),
  );
}

// `t0AutoSize` measures the element inside it and cuts what sticks out above and below. The padding,
// which the margin takes back, leaves room for the focus ring of a field at the edge. It is `w-full`
// and not `flex-1`, whose basis takes the place of the height in a column.
@Component({
  selector: '[t0StepperContents]',
  hostDirectives: [AutoSize],
  host: { 'data-slot': 'stepper-contents', '[class]': 'classes()' },
  template: `<div class="py-1"><ng-content /></div>`,
})
export class StepperContents {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'motion-morph -my-1 flow-root w-full min-w-0 overflow-y-clip [--motion-duration:var(--motion-duration-moderate)] [--motion-ease:var(--motion-ease-standard)]',
      this.userClass(),
    ),
  );
}

// The new content comes in from the side of the move. The old one leaves at once, as the panel of a
// tab does, because two of them in the flow would push down what is below.
@Directive({
  selector: '[t0StepperContent]',
  exportAs: 't0StepperContent',
  host: { '[class]': 'classes()' },
})
export class StepperContent {
  /** The value of its step, or one that no step has, for what shows when the flow has ended. */
  readonly value = input.required<string>();
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = usePart(inject(Stepper).handle, 'content', () => ({ value: this.value() })).state;

  protected readonly classes = computed(() =>
    override('cn-tabs-content min-w-0 flex-1 outline-none motion-presence motion-fade motion-slide', this.userClass()),
  );
}
