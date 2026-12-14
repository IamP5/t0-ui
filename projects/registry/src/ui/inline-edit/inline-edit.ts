import {
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  forwardRef,
  inject,
  input,
  output,
  untracked,
  viewChild,
} from '@angular/core';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { useFieldControl } from '@ui-sdk/angular/field';
import { usePart, usePrimitive } from '@ui-sdk/angular/primitive';
import { createChange, definePrimitive, isComposing, type ChangeDetails } from '@ui-sdk/core';
import { button } from '@ui-sdk/core/button';
import { input as textInput } from '@ui-sdk/core/input';
import type { ClassValue } from 'clsx';
import { BUTTON_DEFAULT_VARIANT, ButtonStyle } from '@/components/ui/button/button';
import { inputClasses } from '@/components/ui/input/input';
import { override } from '@/lib/utils';

export type InlineEditValueChangeReason = 'enter-key' | 'submit-press' | 'focus-out' | 'reset' | 'imperative';
export type InlineEditEditingChangeReason =
  | 'preview-press'
  | 'enter-key'
  | 'escape-key'
  | 'submit-press'
  | 'cancel-press'
  | 'focus-out'
  | 'imperative';
/** What `(beforeValueChange)` emits: the text about to be saved, why, and `cancel()` to keep editing. */
export type InlineEditValueChange = ChangeDetails<InlineEditValueChangeReason> & { value: string };
/** What `(beforeEditingChange)` emits: whether editing is about to start, why, and `cancel()`. */
export type InlineEditEditingChange = ChangeDetails<InlineEditEditingChangeReason> & { value: boolean };

interface InlineEditState {
  value: string;
  /** What has been typed since editing started. Until then the field shows the value, also one that changes. */
  draft: string | undefined;
  editing: boolean;
  disabled: boolean;
  readOnly: boolean;
}

interface InlineEditOptions {
  value?: string;
  defaultValue?: string;
  editing?: boolean;
  defaultEditing?: boolean;
  submitOnBlur?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  onValueChange?: (value: string, details: ChangeDetails<InlineEditValueChangeReason>) => void;
  onEditingChange?: (editing: boolean, details: ChangeDetails<InlineEditEditingChangeReason>) => void;
}

// ui-sdk ships no part for text that is edited in place. This primitive holds the value, the draft
// and whether it is being edited. The text, the field and the buttons are ui-sdk's button and input, so
// an agent can press and fill them. It offers no `setValue` to an agent, because the field has the
// same name and has one while it is there.
export const inlineEdit = definePrimitive({
  name: 'inline-edit',
  options: {
    value: 'string',
    defaultValue: 'string',
    editing: 'boolean',
    defaultEditing: 'boolean',
    submitOnBlur: 'boolean',
    disabled: 'boolean',
    readOnly: 'boolean',
    onValueChange: 'callback',
    onEditingChange: 'callback',
  },
  controlled: ['value', 'editing'],
  formField: true,
  state: (options: InlineEditOptions): InlineEditState => ({
    value: options.value ?? options.defaultValue ?? '',
    draft: undefined,
    editing: options.editing ?? options.defaultEditing ?? false,
    disabled: options.disabled ?? false,
    readOnly: options.readOnly ?? false,
  }),
  sync: (options) => ({
    ...(options.value === undefined ? {} : { value: options.value }),
    ...(options.editing === undefined ? {} : { editing: options.editing }),
    // An app can end an edit too, and the next one starts from the value.
    ...(options.editing === false ? { draft: undefined } : {}),
    disabled: options.disabled ?? false,
    readOnly: options.readOnly ?? false,
  }),
  api: (context) => {
    const change = createChange(context);
    const { store } = context;

    const locked = () => store.get().disabled || store.get().readOnly;

    const edit = (event?: Event) =>
      !locked() && !store.get().editing && change('editing', true, { reason: event ? 'preview-press' : 'imperative', event });
    const end = (event: Event | undefined, reason: InlineEditEditingChangeReason) => {
      if (!change('editing', false, { reason, event })) return false;
      store.set({ draft: undefined });
      return true;
    };
    const submit = (event?: Event, reason: 'enter-key' | 'submit-press' | 'focus-out' | 'imperative' = 'imperative') => {
      const { draft, editing, value } = store.get();
      if (!editing || locked()) return false;
      // A refused value keeps the field open, so the person can correct it.
      if (draft !== undefined && draft !== value && !change('value', draft, { reason, event })) return false;
      return end(event, reason);
    };
    const cancel = (event?: Event, reason: 'escape-key' | 'cancel-press' | 'imperative' = 'imperative') => store.get().editing && end(event, reason);

    return {
      edit,
      submit,
      cancel,
      write: (draft: string) => store.set({ draft }),
      /** The form around it was reset. */
      reset(value: string) {
        store.set({ draft: undefined });
        change('value', value, { reason: 'reset' });
      },
      keydown(event: KeyboardEvent) {
        if (!store.get().editing || isComposing(event)) return;
        if (event.key === 'Escape') {
          // Escape ends the edit alone, and not the dialog around it.
          event.preventDefault();
          event.stopPropagation();
          cancel(event, 'escape-key');
        } else if (event.key === 'Enter' && (event.target as Element).matches('input')) {
          // Enter in a field submits the form around it, which would save more than this text.
          event.preventDefault();
          submit(event, 'enter-key');
        }
      },
      focusout(event: FocusEvent, el: HTMLElement | undefined) {
        if (!el || !store.get().editing || context.options().submitOnBlur === false) return;
        if (event.relatedTarget instanceof Node && el.contains(event.relatedTarget)) return;
        // The window lost focus and not the field, which has it again when the window does.
        if (!el.ownerDocument.hasFocus()) return;
        submit(event, 'focus-out');
      },
    };
  },
  slots: (slot) => ({
    root: slot({
      role: 'group',
      state: (state) => state,
      attrs: (state, part) => ({
        id: part.id,
        'data-editing': state.editing ? '' : undefined,
        'data-disabled': state.disabled ? '' : undefined,
        'data-readonly': state.readOnly ? '' : undefined,
      }),
      on: {
        keydown: (event, { api }) => api.keydown(event),
        focusout: (event, { api, el }) => api.focusout(event, el),
      },
    }),
  }),
  agent: { actions: ['edit', 'submit', 'cancel'] },
});

// The text and the field are in one grid cell with the same box, so only the frame around the text
// changes. The fade is on the two elements around them, because each has transitions of its own.
@Component({
  selector: '[t0InlineEdit]',
  exportAs: 't0InlineEdit',
  host: {
    '[class]': 'classes()',
    '(focusout)': 'touchWhenFocusLeaves($event)',
  },
  template: `
    <span class="motion-swap w-full min-w-0 flex-1 grid-cols-1 [justify-items:stretch]">
      <span #text class="min-w-0 [--motion-blur-from:0px] [--motion-swap-scale:1]" [attr.inert]="state().editing ? '' : null" [attr.aria-hidden]="state().editing ? 'true' : null">
        <ng-content select="[t0InlineEditPreview]" />
      </span>
      <span #field class="min-w-0 [--motion-blur-from:0px] [--motion-swap-scale:1]" [attr.inert]="state().editing ? null : ''" [attr.aria-hidden]="state().editing ? null : 'true'">
        <ng-content select="[t0InlineEditInput]" />
      </span>
    </span>
    <ng-content />
  `,
})
export class InlineEdit {
  readonly value = input<string>();
  readonly defaultValue = input<string>();
  readonly editing = input<boolean>();
  /** Starts in the field. It takes focus only when editing starts later. */
  readonly defaultEditing = input(false, { transform: booleanAttribute });
  /** Saves the text when focus leaves. Without it, editing goes on until a key or a button ends it. */
  readonly submitOnBlur = input(true, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Shows the text as usual and lets nobody edit it. */
  readonly readOnly = input(false, { transform: booleanAttribute });
  /** Stands in for an empty value, in the text and in the field. */
  readonly placeholder = input('');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly valueChange = output<string>();
  readonly beforeValueChange = output<InlineEditValueChange>();
  readonly editingChange = output<boolean>();
  readonly beforeEditingChange = output<InlineEditEditingChange>();
  readonly touch = output<void>();

  readonly #field = useFieldControl();
  readonly handle = usePrimitive(inlineEdit, () => ({
    value: this.value(),
    defaultValue: this.defaultValue(),
    editing: this.editing(),
    defaultEditing: this.defaultEditing() || undefined,
    submitOnBlur: this.submitOnBlur(),
    disabled: this.disabled() || (this.#field?.disabled() ?? false),
    readOnly: this.readOnly(),
    onValueChange: (value, details) => {
      this.beforeValueChange.emit({ ...details, value });
      if (!details.canceled) this.valueChange.emit(value);
    },
    onEditingChange: (editing, details) => {
      this.beforeEditingChange.emit({ ...details, value: editing });
      if (!details.canceled) this.editingChange.emit(editing);
    },
  }));
  /** `value`, `draft`, `editing`, `disabled` and `readOnly`. `draft` is undefined until somebody types. */
  readonly state = usePart(this.handle, 'root').state;

  /** The value at first, which a reset of the form returns to. */
  readonly initial = computed(() => this.defaultValue() ?? untracked(this.value) ?? '');

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  #reports = false;
  private readonly text = viewChild.required<ElementRef<HTMLElement>>('text');
  private readonly field = viewChild.required<ElementRef<HTMLElement>>('field');
  private readonly previewPart = contentChild<unknown, ElementRef<HTMLElement>>(forwardRef(() => InlineEditPreview), { read: ElementRef, descendants: true });
  private readonly inputPart = contentChild<unknown, ElementRef<HTMLInputElement>>(forwardRef(() => InlineEditInput), { read: ElementRef, descendants: true });

  // An invalid field turns all text in it red, and its buttons are not wrong. `:where` lets the
  // color of a button variant win.
  protected readonly classes = computed(() => override('flex w-full min-w-0 items-center gap-1 [&_button[inert]]:opacity-0 [:where(&>button)]:text-foreground', this.userClass()));

  constructor() {
    afterRenderEffect(() => this.#name(this.previewPart()?.nativeElement, this.inputPart()?.nativeElement));
    // Disabling ends an edit without saving it.
    effect(() => {
      const { disabled, editing, readOnly } = this.state();
      if (editing && (disabled || readOnly)) untracked(() => this.cancel());
    });
    // The first run is the page as it loads, which takes no focus.
    let last: boolean | undefined;
    afterRenderEffect(() => {
      const { editing } = this.state();
      // After the render, because focus runs the listeners of the app.
      if (last !== undefined && editing !== last) queueMicrotask(() => this.#moveFocus(editing));
      last = editing;
    });
  }

  edit(): void {
    this.handle.api.edit();
  }

  submit(): void {
    this.handle.api.submit();
  }

  cancel(): void {
    this.handle.api.cancel();
  }

  /**
   * The field has focus while one of the buttons is pressed. In Safari a button takes none, and
   * without this the edit would end before the click.
   */
  holdFocus(event: Event): void {
    event.preventDefault();
    const { activeElement } = this.#host.getRootNode() as Document | ShadowRoot;
    if (!this.#host.contains(activeElement)) this.inputPart()?.nativeElement.focus();
  }

  /** Starts editing to show the message of the browser, which cannot show one on a field that is out of reach. */
  reportInvalid(): void {
    this.#reports = this.handle.api.edit();
  }

  // The parts are never focused as a group, so the field is touched when focus leaves all of them.
  protected touchWhenFocusLeaves(event: FocusEvent): void {
    if (!(event.relatedTarget instanceof Node && this.#host.contains(event.relatedTarget))) this.touch.emit();
  }

  /**
   * One name for the group, the field and the text. It is the `aria-label` or the `aria-labelledby` of
   * the group, else the label of the Field around it. The text adds its value to the name.
   */
  #name(preview: HTMLElement | undefined, field: HTMLInputElement | undefined): void {
    const named = (element: HTMLElement) => element.hasAttribute('aria-label') || element.hasAttribute('aria-labelledby');
    const label = field?.getAttribute('aria-labelledby');
    if (label && !named(this.#host)) this.#host.setAttribute('aria-labelledby', label);
    const name = this.#host.getAttribute('aria-labelledby') ?? (this.#host.hasAttribute('aria-label') ? this.#host.id : null);
    if (!name) return;
    if (field && !named(field)) field.setAttribute('aria-labelledby', name);
    if (preview && !named(preview)) {
      preview.id ||= `${this.handle.instance.id}-preview`;
      preview.setAttribute('aria-labelledby', `${name} ${preview.id}`);
    }
  }

  /**
   * The part that had focus is `inert` now, and the browser is about to drop it. So editing moves it
   * to the field, and the end of editing back to the text, unless it has gone elsewhere by itself.
   */
  #moveFocus(editing: boolean): void {
    const root = this.#host.getRootNode() as Document | ShadowRoot;
    if (!editing && !this.#host.contains(root.activeElement)) return;
    const target = (editing ? this.inputPart() : this.previewPart())?.nativeElement;
    // An element takes no focus while it is hidden, as it still is on the first frame of its transition.
    for (const animation of (editing ? this.field() : this.text()).nativeElement.getAnimations?.() ?? []) {
      if ((animation as Partial<CSSTransition>).transitionProperty === 'visibility') animation.finish();
    }
    target?.focus({ preventScroll: true });
    if (!editing) return;
    this.inputPart()?.nativeElement.select();
    if (this.#reports) this.inputPart()?.nativeElement.reportValidity();
    this.#reports = false;
  }
}

// The box of the field, so nothing moves when one takes the place of the other.
@Component({
  selector: 'button[t0InlineEditPreview]',
  host: {
    '[attr.data-placeholder]': 'root.state().value ? null : ""',
    '[attr.data-readonly]': 'root.state().readOnly && !root.state().disabled ? "" : null',
    '[class]': 'classes()',
  },
  template: `<span class="min-w-0 truncate">{{ root.state().value || root.placeholder() }}</span><ng-content />`,
})
export class InlineEditPreview {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly root = inject(InlineEdit);
  readonly state = usePart(
    usePrimitive(button, () => {
      const { disabled, readOnly } = this.root.state();
      // Text that is only read stays in the tab order, so a keyboard reaches what is cut off.
      return { disabled: disabled || readOnly, focusableWhenDisabled: !disabled, action: (event?: Event) => void this.root.handle.api.edit(event) };
    }),
    'root',
  ).state;

  protected readonly classes = computed(() =>
    override(
      "cn-inline-edit-preview motion-effects flex w-full min-w-0 cursor-text items-center gap-1.5 text-start outline-none data-disabled:pointer-events-none data-disabled:not-data-readonly:opacity-50 data-placeholder:text-muted-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
      this.userClass(),
    ),
  );
}

@Directive({
  selector: 'input[t0InlineEditInput]',
  exportAs: 't0InlineEditInput',
  host: {
    '[attr.placeholder]': 'root.placeholder() || null',
    '[attr.name]': 'name() ?? field?.name()',
    '[attr.value]': 'root.initial()',
    '[disabled]': 'root.state().disabled',
    '[readOnly]': 'root.state().readOnly',
    '[class]': 'classes()',
    '(invalid)': 'showInvalid($event)',
  },
})
export class InlineEditInput {
  /** The name the saved value is submitted under with a native form. */
  readonly name = input<string>();
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly root = inject(InlineEdit);
  protected readonly field = useFieldControl();
  readonly #input = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
  /** The draft while editing, and else the value, which a native form submits. */
  readonly #text = computed(() => {
    const { draft, editing, value } = this.root.state();
    return (editing ? draft : undefined) ?? value;
  });
  readonly state = usePart(
    usePrimitive(textInput, () => ({ value: this.#text(), onValueChange: (text: string) => this.root.handle.api.write(text) })),
    'root',
    () => ({ disabled: this.root.state().disabled }),
    { joined: this.field?.joined },
  ).state;

  protected readonly classes = computed(() => override(inputClasses, this.userClass()));

  constructor() {
    effect(() => this.#write(this.#text()));

    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const page = this.#input.getRootNode();
      // The label of a Field presses the field it names. The field is inert until editing starts, and
      // the browser passes no press on to it.
      const press = ({ target }: Event) => {
        const label = target instanceof Element ? target.closest('label') : null;
        if (label?.control === this.#input) this.root.edit();
      };
      const reset = (event: Event) => {
        if (event.target !== this.#input.form) return;
        // The browser resets the field after the event, unless the app prevents it.
        queueMicrotask(() => {
          if (event.defaultPrevented) return;
          this.root.handle.api.reset(this.root.initial());
          this.#write(untracked(this.#text));
        });
      };
      page.addEventListener('click', press);
      page.addEventListener('reset', reset);
      destroyRef.onDestroy(() => {
        page.removeEventListener('click', press);
        page.removeEventListener('reset', reset);
      });
    });
  }

  /**
   * A form the browser does not send, because this field is empty or wrong, points at the first such
   * field. This one is inert until editing starts, so it opens.
   */
  protected showInvalid(event: Event): void {
    if (this.root.state().editing) return;
    event.preventDefault();
    const fields = [...(this.#input.form?.elements ?? [this.#input])] as Partial<HTMLInputElement>[];
    if (fields.find(({ validity }) => validity?.valid === false) === this.#input) this.root.reportInvalid();
  }

  /** An equal text is not written, because that can disturb an input method. */
  #write(text: string): void {
    if (this.#input.value !== text) this.#input.value = text;
  }
}

// The buttons keep their place while nobody is editing, so nothing moves when editing starts.
@Directive({
  selector: 'button[t0InlineEditSubmit]',
  providers: [{ provide: BUTTON_DEFAULT_VARIANT, useValue: 'ghost' }],
  hostDirectives: [
    {
      directive: ButtonPrimitive,
      inputs: ['disabled', 'focusableWhenDisabled', 'type', 'pendingAnnouncement', 'debug'],
      outputs: ['action'],
    },
    { directive: ButtonStyle, inputs: ['variant', 'size', 'class'] },
  ],
  host: {
    '[attr.inert]': 'root.state().editing ? null : ""',
    '[attr.aria-hidden]': 'root.state().editing ? null : "true"',
    '(mousedown)': 'root.holdFocus($event)',
  },
})
export class InlineEditSubmit {
  protected readonly root = inject(InlineEdit);
  readonly state = inject(ButtonPrimitive).state;

  constructor() {
    inject(ButtonPrimitive).action.subscribe(() => this.root.handle.api.submit(undefined, 'submit-press'));
  }
}

@Directive({
  selector: 'button[t0InlineEditCancel]',
  providers: [{ provide: BUTTON_DEFAULT_VARIANT, useValue: 'ghost' }],
  hostDirectives: [
    {
      directive: ButtonPrimitive,
      inputs: ['disabled', 'focusableWhenDisabled', 'type', 'pendingAnnouncement', 'debug'],
      outputs: ['action'],
    },
    { directive: ButtonStyle, inputs: ['variant', 'size', 'class'] },
  ],
  host: {
    '[attr.inert]': 'root.state().editing ? null : ""',
    '[attr.aria-hidden]': 'root.state().editing ? null : "true"',
    '(mousedown)': 'root.holdFocus($event)',
  },
})
export class InlineEditCancel {
  protected readonly root = inject(InlineEdit);
  readonly state = inject(ButtonPrimitive).state;

  constructor() {
    inject(ButtonPrimitive).action.subscribe(() => this.root.handle.api.cancel(undefined, 'cancel-press'));
  }
}
