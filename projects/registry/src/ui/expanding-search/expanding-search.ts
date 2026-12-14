import {
  Component,
  Directive,
  ElementRef,
  afterRenderEffect,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  forwardRef,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { Input as InputPrimitive } from '@ui-sdk/angular/input';
import { usePart, usePrimitive } from '@ui-sdk/angular/primitive';
import { createChange, definePrimitive, isComposing, type ChangeDetails } from '@ui-sdk/core';
import type { ClassValue } from 'clsx';
import { buttonVariants } from '@/components/ui/button/button';
import { inputClasses } from '@/components/ui/input/input';
import { FormTouch } from '@/lib/form-touch';
import { cn, override } from '@/lib/utils';

export type ExpandingSearchOpenChangeReason = 'trigger-press' | 'escape-key' | 'focus-out' | 'imperative';
/** What `(beforeOpenChange)` emits: whether the search is about to open, why, and `cancel()`. */
export type ExpandingSearchOpenChange = ChangeDetails<ExpandingSearchOpenChangeReason> & { value: boolean };

interface ExpandingSearchState {
  open: boolean;
}

interface ExpandingSearchOptions {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: ChangeDetails<ExpandingSearchOpenChangeReason>) => void;
  /** Runs inside the press that opened the search, before anything is drawn. */
  onOpened?: () => void;
}

// ui-sdk ships no part that turns a button into a field. This primitive holds whether the search is
// open. The trigger and the input are ui-sdk's button and input, and have the name of the search. So an
// agent presses the one or fills the other, and sees the search itself only while it can close it.
export const expandingSearch = definePrimitive({
  name: 'expanding-search',
  options: { open: 'boolean', defaultOpen: 'boolean', onOpenChange: 'callback', onOpened: 'callback' },
  controlled: ['open'],
  state: (options: ExpandingSearchOptions): ExpandingSearchState => ({ open: options.open ?? options.defaultOpen ?? false }),
  sync: (options) => (options.open === undefined ? {} : { open: options.open }),
  api: (context) => {
    const change = createChange(context);
    const set = (open: boolean, reason: ExpandingSearchOpenChangeReason, event?: Event) => {
      if (context.store.get().open === open || !change('open', open, { reason, event })) return false;
      // It is not open yet where the app owns it.
      if (open && context.store.get().open) context.options().onOpened?.();
      return true;
    };
    return {
      open: (event?: Event, reason: 'trigger-press' | 'imperative' = 'imperative') => set(true, reason, event),
      close: (event?: Event, reason: 'escape-key' | 'focus-out' | 'imperative' = 'imperative') => set(false, reason, event),
      keydown(event: KeyboardEvent) {
        if (isComposing(event) || (event.key !== 'Escape' && event.key !== 'Enter')) return;
        // The press that opened or closed the search moved focus. While its key is still down, the
        // part that has focus now would send the form, or close the dialog around it.
        if (event.repeat) {
          event.preventDefault();
          event.stopPropagation();
        } else if (event.key === 'Escape' && context.store.get().open) {
          // Escape closes the search alone, and not the dialog around it.
          event.preventDefault();
          event.stopPropagation();
          set(false, 'escape-key', event);
        }
      },
    };
  },
  slots: (slot) => ({
    root: slot({
      role: 'search',
      state: (state) => state,
      attrs: (state, part) => ({
        id: part.id,
        'data-open': state.open ? '' : undefined,
        'data-closed': state.open ? undefined : '',
      }),
      on: { keydown: (event, { api }) => api.keydown(event) },
    }),
  }),
  agent: { actions: ['close'], shown: (state) => state.open },
});

// The frame is that of an input group, and has transitions of its own. So the grid that widens is an
// element inside it. The frame follows its width. A column of `auto` takes the room that the other one
// leaves while it grows, and would push the text away from the icon, so both start at the edge.
@Component({
  selector: '[t0ExpandingSearch]',
  exportAs: 't0ExpandingSearch',
  host: {
    '[class]': 'classes()',
    '(focusout)': 'leave($event)',
    '(mousedown)': 'holdFocus($event)',
  },
  template: `
    <span
      class="motion-morph grid min-w-0 items-center justify-start"
      [class.grid-cols-[auto_0fr]]="!state().open"
      [class.grid-cols-[auto_1fr]]="state().open"
    >
      <ng-content select="[t0ExpandingSearchTrigger]" />
      <span #field class="flex min-w-0 items-center overflow-clip" [attr.inert]="state().open ? null : ''" [attr.aria-hidden]="state().open ? null : 'true'">
        <ng-content />
      </span>
    </span>
  `,
})
export class ExpandingSearch {
  readonly open = input<boolean>();
  /** Starts open. The input takes focus only when the search opens later. */
  readonly defaultOpen = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly openChange = output<boolean>();
  readonly beforeOpenChange = output<ExpandingSearchOpenChange>();

  readonly handle = usePrimitive(expandingSearch, () => ({
    open: this.open(),
    defaultOpen: this.defaultOpen() || undefined,
    onOpenChange: (open, details) => {
      this.beforeOpenChange.emit({ ...details, value: open });
      if (!details.canceled) this.openChange.emit(open);
    },
    onOpened: () => this.#reach(),
  }));
  readonly state = usePart(this.handle, 'root').state;

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** A mouse button or a finger is down. */
  #pressed = false;
  private readonly field = viewChild.required<ElementRef<HTMLElement>>('field');
  private readonly triggerPart = contentChild<unknown, ElementRef<HTMLElement>>(forwardRef(() => ExpandingSearchTrigger), { read: ElementRef, descendants: true });
  private readonly inputPart = contentChild(forwardRef(() => ExpandingSearchInput), { descendants: true });

  protected readonly classes = computed(() =>
    override('cn-input-group cn-expanding-search flex w-fit max-w-full min-w-0 items-center duration-motion-effects ease-motion-effects outline-none has-[[aria-expanded=false][data-disabled]]:opacity-50', this.userClass()),
  );

  constructor() {
    afterRenderEffect(() => this.#name(this.triggerPart()?.nativeElement, this.inputPart()?.element));
    // The first run is the page as it loads, which takes no focus.
    let last: boolean | undefined;
    afterRenderEffect(() => {
      const { open } = this.state();
      // After the render, because focus runs the listeners of the app.
      if (last !== undefined && open !== last) queueMicrotask(() => this.#follow(open));
      last = open;
    });

    effect((onCleanup) => {
      if (!this.state().open) return;
      const { ownerDocument } = this.#host;
      const down = () => (this.#pressed = true);
      const up = () => (this.#pressed = false);
      ownerDocument.addEventListener('pointerdown', down, true);
      for (const type of ['pointerup', 'pointercancel']) ownerDocument.addEventListener(type, up, true);
      onCleanup(() => {
        up();
        ownerDocument.removeEventListener('pointerdown', down, true);
        for (const type of ['pointerup', 'pointercancel']) ownerDocument.removeEventListener(type, up, true);
      });
    });
  }

  /** Opens the search and focuses the input. */
  expand(): void {
    this.handle.api.open();
  }

  /** Closes the search and empties the input. */
  collapse(): void {
    this.handle.api.close();
  }

  /** Focus that leaves an empty search closes it. */
  protected leave(event: FocusEvent): void {
    if (this.#stays(event.relatedTarget)) return;
    const close = () => {
      if (this.#host.isConnected && !this.#stays(this.#root.activeElement) && !this.inputPart()?.element.value.trim()) this.handle.api.close(event, 'focus-out');
    };
    if (!this.#pressed) return close();
    // What is next to the search moves when it closes, so it waits until the press that took the
    // focus is over. Else the button under the mouse is gone before the click.
    const { ownerDocument } = this.#host;
    const released = () => {
      for (const type of ['pointerup', 'pointercancel']) ownerDocument.removeEventListener(type, released, true);
      setTimeout(close);
    };
    for (const type of ['pointerup', 'pointercancel']) ownerDocument.addEventListener(type, released, true);
  }

  /** A press on the icon or beside the text goes to the input, as in an input group. */
  protected holdFocus(event: MouseEvent): void {
    if (!this.state().open || (event.target as Element).closest('button, a[href], input, textarea, select, label, [tabindex]')) return;
    event.preventDefault();
    this.inputPart()?.element.focus();
  }

  get #root(): Document | ShadowRoot {
    return this.#host.getRootNode() as Document | ShadowRoot;
  }

  /** Focus is in the search, or the window lost it and gives it back to the input later. */
  #stays(focused: EventTarget | null): boolean {
    return (focused instanceof Node && this.#host.contains(focused)) || !this.#host.ownerDocument.hasFocus();
  }

  /** The `aria-label` or the `aria-labelledby` of the search names the trigger and the input too. */
  #name(trigger: HTMLElement | undefined, field: HTMLElement | undefined): void {
    const name = this.#host.getAttribute('aria-labelledby') ?? (this.#host.hasAttribute('aria-label') ? this.#host.id : null);
    if (!name) return;
    for (const part of [trigger, field]) {
      if (part && !part.hasAttribute('aria-label') && !part.hasAttribute('aria-labelledby')) part.setAttribute('aria-labelledby', name);
    }
  }

  /** A phone shows its keyboard only for focus that moves during the press, which is before the render. */
  #reach(): void {
    this.field().nativeElement.removeAttribute('inert');
    this.inputPart()?.element.focus({ preventScroll: true });
  }

  /** The part that had focus is `inert` now, so the other one takes it. */
  #follow(open: boolean): void {
    const inside = this.#host.contains(this.#root.activeElement);
    const field = this.inputPart();
    if (open) {
      if (field && this.#root.activeElement !== field.element) field.element.focus({ preventScroll: true });
      return;
    }
    // A closed search holds no text, which nobody could see.
    field?.clear();
    if (inside) this.triggerPart()?.nativeElement.focus({ preventScroll: true });
  }
}

// It covers the frame while the search is closed. While it is open, its icon stands before the text.
// The frame draws the focus of both, or a ring around the icon would stand in a field that still closes.
@Directive({
  selector: 'button[t0ExpandingSearchTrigger]',
  exportAs: 't0ExpandingSearchTrigger',
  hostDirectives: [
    {
      directive: ButtonPrimitive,
      inputs: ['disabled', 'focusableWhenDisabled', 'type', 'pendingAnnouncement', 'debug'],
      outputs: ['action'],
    },
  ],
  host: {
    '[attr.aria-expanded]': 'root.state().open ? null : "false"',
    '[attr.inert]': 'root.state().open ? "" : null',
    '[attr.aria-hidden]': 'root.state().open ? "true" : null',
    '[class]': 'classes()',
  },
})
export class ExpandingSearchTrigger {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly root = inject(ExpandingSearch);
  readonly state = inject(ButtonPrimitive).state;

  protected readonly classes = computed(() =>
    override(cn(buttonVariants({ variant: 'ghost', size: 'icon' }), '-m-px inert:text-muted-foreground focus-visible:border-transparent focus-visible:ring-0 data-disabled:opacity-100'), this.userClass()),
  );

  constructor() {
    inject(ButtonPrimitive).action.subscribe(({ event }) => this.root.handle.api.open(event, 'trigger-press'));
  }
}

// Chrome and Safari draw a button of their own in a search field, so it is hidden.
@Directive({
  selector: 'input[t0ExpandingSearchInput]',
  exportAs: 't0ExpandingSearchInput',
  hostDirectives: [
    {
      directive: InputPrimitive,
      inputs: ['value', 'defaultValue', 'disabled', 'readOnly', 'required', 'controller', 'debug'],
      outputs: ['valueChange', 'beforeValueChange'],
    },
    { directive: FormTouch, outputs: ['touch'] },
  ],
  host: { '[class]': 'classes()' },
})
export class ExpandingSearchInput {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly #input = inject(InputPrimitive);
  readonly state = this.#input.state;
  readonly element = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;

  protected readonly classes = computed(() =>
    override(cn(inputClasses, 'cn-input-group-input w-56 ps-0 [&::-webkit-search-cancel-button]:hidden'), this.userClass()),
  );

  clear(): void {
    this.#input.handle.api.clear();
  }
}
