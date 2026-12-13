import { Component, Directive, ElementRef, booleanAttribute, computed, forwardRef, inject, input } from '@angular/core';
import { LucideCheck, LucideChevronDown, LucideX } from '@lucide/angular';
import {
  Combobox as ComboboxPrimitive,
  ComboboxChip as ComboboxChipPrimitive,
  ComboboxChipRemove as ComboboxChipRemovePrimitive,
  ComboboxChips as ComboboxChipsPrimitive,
  ComboboxClear as ComboboxClearPrimitive,
  ComboboxContent as ComboboxContentPrimitive,
  ComboboxEmpty as ComboboxEmptyPrimitive,
  ComboboxGroup as ComboboxGroupPrimitive,
  ComboboxGroupLabel as ComboboxGroupLabelPrimitive,
  ComboboxInput as ComboboxInputPrimitive,
  ComboboxItem as ComboboxItemPrimitive,
  ComboboxItemIndicator as ComboboxItemIndicatorPrimitive,
  ComboboxList as ComboboxListPrimitive,
  ComboboxSeparator as ComboboxSeparatorPrimitive,
  ComboboxTrigger as ComboboxTriggerPrimitive,
  ComboboxValue as ComboboxValuePrimitive,
} from '@ui-sdk/angular/combobox';
import { InputGroup as InputGroupPrimitive } from '@ui-sdk/angular/input';
import type { ClassValue } from 'clsx';
import { ButtonStyle, buttonVariants } from '@/components/ui/button/button';
import { InputGroupAddon, inputGroupButtonVariants } from '@/components/ui/input-group/input-group';
import { FormTouch } from '@/lib/form-touch';
import { POPUP_CONTENT } from '@/lib/popup';
import { cn, override } from '@/lib/utils';

@Directive({
  selector: '[t0Combobox]',
  hostDirectives: [
    {
      directive: ComboboxPrimitive,
      inputs: [
        'value',
        'defaultValue',
        'query',
        'defaultQuery',
        'open',
        'defaultOpen',
        'multiple',
        'maxSelected',
        'pendingAnnouncement',
        'items',
        'emptyItems',
        'filter',
        'itemToValue',
        'itemToLabel',
        'isItemEqualToValue',
        'autoHighlight',
        'keepQuery',
        'allowCustomValue',
        'status',
        'announcement',
        'loop',
        'modal',
        'presentation',
        'disabled',
        'readOnly',
        'required',
        'name',
        'form',
        'controller',
        'dismissible',
        'container',
        'debug',
      ],
      outputs: [
        'valueChange',
        'beforeValueChange',
        'queryChange',
        'beforeQueryChange',
        'openChange',
        'beforeOpenChange',
        'openChangeComplete',
        'highlight',
        'loadMore',
        'dismissAttempt',
      ],
    },
    // The root has no element to blur. ComboboxInput and ComboboxChipsInput emit `touch` for it.
    { directive: FormTouch, outputs: ['touch'] },
  ],
})
export class Combobox {}

@Directive({
  selector: '[t0ComboboxValue]',
  hostDirectives: [{ directive: ComboboxValuePrimitive, inputs: ['maxLabels', 'getMoreLabel'] }],
})
export class ComboboxValue {
  readonly state = inject(ComboboxValuePrimitive).state;
}

// The look of a button comes from `variant` and `size`, as on every t0 trigger.
@Component({
  selector: 'button[t0ComboboxTrigger]',
  exportAs: 't0ComboboxTrigger',
  imports: [LucideChevronDown],
  hostDirectives: [
    ComboboxTriggerPrimitive,
    { directive: ButtonStyle, inputs: ['variant', 'size', 'class'] },
  ],
  template: `
    <ng-content />
    <svg lucideChevronDown class="cn-combobox-trigger-icon pointer-events-none" />
  `,
})
export class ComboboxTrigger {
  // A template variable on a component is the component, not its element. When the input is inside
  // the content, the content takes this as its `anchor` and focus comes back here on close.
  readonly element = inject<ElementRef<HTMLButtonElement>>(ElementRef).nativeElement;
  readonly state = inject(ComboboxTriggerPrimitive).state;
}

// A directive on an `<input>` cannot render the group around it, so shadcn's ComboboxInput is two
// parts here: this group, which draws the trigger and the clear button, and ComboboxInput inside it.
@Component({
  selector: '[t0ComboboxInputGroup]',
  imports: [
    ComboboxClearPrimitive,
    ComboboxTriggerPrimitive,
    InputGroupAddon,
    LucideChevronDown,
    LucideX,
  ],
  hostDirectives: [{ directive: InputGroupPrimitive, inputs: ['debug'] }],
  host: { '[class]': 'classes()' },
  template: `
    <ng-content />
    <div t0InputGroupAddon align="inline-end">
      @if (showTrigger()) {
        <button uiComboboxTrigger aria-label="Show options" data-variant="ghost" data-size="icon-xs" [class]="triggerClasses">
          <svg lucideChevronDown class="cn-combobox-trigger-icon pointer-events-none" />
        </button>
      }
      @if (showClear()) {
        <button uiComboboxClear aria-label="Clear" data-variant="ghost" data-size="icon-xs" [class]="clearClasses">
          <svg lucideX class="pointer-events-none" />
        </button>
      }
    </div>
  `,
})
export class ComboboxInputGroup {
  readonly showTrigger = input(true, { transform: booleanAttribute });
  readonly showClear = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(InputGroupPrimitive).state;

  // The clear button stays in the page with `hidden` while there is nothing to clear, so the trigger
  // gives way to it only while it shows.
  protected readonly triggerClasses = cn(
    buttonVariants({ variant: 'ghost', size: 'default' }),
    inputGroupButtonVariants({ size: 'icon-xs' }),
    'cn-combobox-trigger group-has-[[data-slot=combobox-clear]:not([hidden])]/input-group:hidden data-pressed:bg-transparent',
  );
  protected readonly clearClasses = cn(
    buttonVariants({ variant: 'ghost', size: 'default' }),
    inputGroupButtonVariants({ size: 'icon-xs' }),
  );

  // The first tokens are the ones t0InputGroup writes. `w-auto` has to replace its `w-full` in one
  // class list, which a host directive with its own class binding does not allow. Its
  // `has-[>textarea]:h-auto` is left out: ui-sdk puts a hidden textarea for the form value next to
  // the input, which would match it and let the group grow past `h-8`.
  protected readonly classes = computed(() =>
    override(
      cn(
        'group/input-group relative flex h-8 w-full min-w-0 items-center rounded-lg border border-input transition-colors duration-motion-effects ease-motion-effects outline-none in-data-[slot=combobox-content]:focus-within:border-inherit in-data-[slot=combobox-content]:focus-within:ring-0 has-disabled:bg-input/50 has-disabled:opacity-50 has-[:is(input,textarea):focus-visible]:border-ring has-[:is(input,textarea):focus-visible]:ring-3 has-[:is(input,textarea):focus-visible]:ring-ring/50 has-[[data-slot][aria-invalid=true]]:border-destructive has-[[data-slot][aria-invalid=true]]:ring-3 has-[[data-slot][aria-invalid=true]]:ring-destructive/20 has-[>[data-align=block-end]]:h-auto has-[>[data-align=block-end]]:flex-col has-[>[data-align=block-start]]:h-auto has-[>[data-align=block-start]]:flex-col dark:bg-input/30 dark:has-disabled:bg-input/80 dark:has-[[data-slot][aria-invalid=true]]:ring-destructive/40 has-[>[data-align=block-end]]:[&>input]:pt-3 has-[>[data-align=block-start]]:[&>input]:pb-3 has-[>[data-align=inline-end]]:[&>input]:pe-1.5 has-[>[data-align=inline-start]]:[&>input]:ps-1.5',
        'w-auto',
      ),
      this.userClass(),
    ),
  );
}

@Directive({
  selector: 'input[t0ComboboxInput]',
  exportAs: 't0ComboboxInput',
  hostDirectives: [ComboboxInputPrimitive],
  host: { '[attr.autofocus]': 'autofocus', '[class]': 'classes()', '(blur)': 'touch?.emit()' },
})
export class ComboboxInput {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ComboboxInputPrimitive).state;
  protected readonly touch = inject(FormTouch, { optional: true })?.touch;

  // ui-sdk focuses the input before it shows the list, which does nothing to an input inside the
  // list. The browser focuses an `autofocus` element as it shows a popover, so typing works at once.
  protected readonly autofocus = inject(ComboboxContent, { optional: true }) ? '' : null;

  protected readonly classes = computed(() =>
    override(
      cn(
        'cn-input duration-motion-effects ease-motion-effects',
        'cn-input-group-input',
        'w-full min-w-0 flex-1 outline-none placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50',
      ),
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0ComboboxContent]',
  exportAs: 't0ComboboxContent',
  providers: [{ provide: POPUP_CONTENT, useExisting: forwardRef(() => ComboboxContent) }],
  hostDirectives: [
    {
      directive: ComboboxContentPrimitive,
      inputs: [
        'side',
        'align',
        'sideOffset',
        'alignOffset',
        'collisionPadding',
        'arrowPadding',
        'anchor',
        'keepMounted',
        'container',
      ],
    },
  ],
  host: { '[attr.align]': 'null', '[attr.data-chips]': 'chips()', '[class]': 'classes()' },
})
export class ComboboxContent {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly #primitive = inject(ComboboxContentPrimitive);
  readonly state = this.#primitive.state;

  protected readonly chips = computed(() => !!this.#primitive.anchor());

  // The browser gives a popover a border and padding, which ui-sdk resets only for dialog-like
  // popups, so `border-0 p-0` remove them. ui-sdk registers `--available-height` as a property
  // that does not inherit, so the content copies it to `--list-height` for the list to read.
  // `fixed` stands for shadcn's `relative`, which the top layer turns into `absolute`: until ui-sdk
  // places the list it would sit at the top of the document, and focus inside it scrolls there.
  protected readonly classes = computed(() =>
    override(
      cn(
        'cn-combobox-content',
        'group/combobox-content fixed max-h-(--available-height) w-(--anchor-width) max-w-(--available-width) min-w-[calc(var(--anchor-width)+--spacing(7))] origin-(--transform-origin) border-0 p-0 [--list-height:var(--available-height)] data-[chips=true]:min-w-(--anchor-width)',
      ),
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0ComboboxList]',
  hostDirectives: [ComboboxListPrimitive],
  host: { '[class]': 'classes()' },
})
export class ComboboxList {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ComboboxListPrimitive).state;

  protected readonly classes = computed(() =>
    override(
      'cn-combobox-list overflow-y-auto overscroll-contain',
      this.userClass(),
    ),
  );
}

@Component({
  selector: '[t0ComboboxItem]',
  imports: [ComboboxItemIndicatorPrimitive, LucideCheck],
  hostDirectives: [
    { directive: ComboboxItemPrimitive, inputs: ['value', 'label', 'keywords', 'disabled', 'index'] },
  ],
  host: { '[class]': 'classes()' },
  template: `
    <ng-content />
    <span *uiComboboxItemIndicator class="cn-combobox-item-indicator">
      <svg lucideCheck class="pointer-events-none" />
    </span>
  `,
})
export class ComboboxItem {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ComboboxItemPrimitive).state;

  protected readonly classes = computed(() =>
    override(
      cn(
        'cn-combobox-item',
        'relative flex w-full cursor-default items-center outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0',
      ),
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0ComboboxGroup]',
  hostDirectives: [ComboboxGroupPrimitive],
  host: { '[class]': 'classes()' },
})
export class ComboboxGroup {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => cn(this.userClass()));
}

@Directive({
  selector: '[t0ComboboxGroupLabel]',
  hostDirectives: [ComboboxGroupLabelPrimitive],
  host: { '[class]': 'classes()' },
})
export class ComboboxGroupLabel {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('cn-combobox-label', this.userClass()),
  );
}

@Directive({
  selector: '[t0ComboboxEmpty]',
  hostDirectives: [ComboboxEmptyPrimitive],
  host: { '[class]': 'classes()' },
})
export class ComboboxEmpty {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ComboboxEmptyPrimitive).state;

  protected readonly classes = computed(() =>
    override(
      'cn-combobox-empty',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0ComboboxSeparator]',
  hostDirectives: [ComboboxSeparatorPrimitive],
  host: { '[class]': 'classes()' },
})
export class ComboboxSeparator {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('cn-combobox-separator', this.userClass()));
}

@Directive({
  selector: '[t0ComboboxChips]',
  hostDirectives: [ComboboxChipsPrimitive],
  host: { '[class]': 'classes()' },
})
export class ComboboxChips {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'cn-combobox-chips duration-motion-effects ease-motion-effects',
      this.userClass(),
    ),
  );
}

@Component({
  selector: '[t0ComboboxChip]',
  imports: [ComboboxChipRemovePrimitive, LucideX],
  hostDirectives: [{ directive: ComboboxChipPrimitive, inputs: ['value'] }],
  host: { '[class]': 'classes()' },
  template: `
    <ng-content />
    @if (showRemove()) {
      <button uiComboboxChipRemove aria-label="Remove" data-variant="ghost" data-size="icon-xs" [class]="removeClasses">
        <svg lucideX class="pointer-events-none" />
      </button>
    }
  `,
})
export class ComboboxChip {
  readonly showRemove = input(true, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ComboboxChipPrimitive).state;

  protected readonly removeClasses = cn(
    buttonVariants({ variant: 'ghost', size: 'icon-xs' }),
    'cn-combobox-chip-remove',
  );

  protected readonly classes = computed(() =>
    override(
      cn(
        'cn-combobox-chip',
        'has-disabled:pointer-events-none has-disabled:cursor-not-allowed has-disabled:opacity-50',
      ),
      this.userClass(),
    ),
  );
}

@Directive({
  selector: 'input[t0ComboboxChipsInput]',
  exportAs: 't0ComboboxChipsInput',
  hostDirectives: [ComboboxInputPrimitive],
  host: { '[class]': 'classes()', '(blur)': 'touch?.emit()' },
})
export class ComboboxChipsInput {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ComboboxInputPrimitive).state;
  protected readonly touch = inject(FormTouch, { optional: true })?.touch;

  protected readonly classes = computed(() => override('min-w-16 flex-1 outline-none', this.userClass()));
}
