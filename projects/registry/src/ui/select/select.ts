import { Component, Directive, computed, forwardRef, inject, input } from '@angular/core';
import { LucideCheck, LucideChevronDown } from '@lucide/angular';
import {
  Select as SelectPrimitive,
  SelectContent as SelectContentPrimitive,
  SelectGroup as SelectGroupPrimitive,
  SelectGroupLabel as SelectGroupLabelPrimitive,
  SelectItem as SelectItemPrimitive,
  SelectItemIndicator as SelectItemIndicatorPrimitive,
  SelectItemText as SelectItemTextPrimitive,
  SelectSeparator as SelectSeparatorPrimitive,
  SelectTrigger as SelectTriggerPrimitive,
  SelectValue as SelectValuePrimitive,
} from '@ui-sdk/angular/select';
import type { ClassValue } from 'clsx';
import { FormTouch } from '@/lib/form-touch';
import { POPUP_CONTENT } from '@/lib/popup';
import { override } from '@/lib/utils';

export type SelectTriggerSize = 'default' | 'sm';

@Directive({
  selector: '[t0Select]',
  hostDirectives: [
    {
      directive: SelectPrimitive,
      inputs: [
        'value',
        'defaultValue',
        'open',
        'defaultOpen',
        'multiple',
        'items',
        'emptyItems',
        'query',
        'defaultQuery',
        'filter',
        'status',
        'announcement',
        'placeholder',
        'itemToValue',
        'itemToLabel',
        'isItemEqualToValue',
        'loop',
        'virtualFocus',
        'modal',
        'presentation',
        'disabled',
        'readOnly',
        'required',
        'name',
        'form',
        'autoComplete',
        'controller',
        'dismissible',
        'container',
        'debug',
      ],
      outputs: [
        'valueChange',
        'beforeValueChange',
        'openChange',
        'beforeOpenChange',
        'openChangeComplete',
        'queryChange',
        'beforeQueryChange',
        'loadMore',
        'highlight',
        'dismissAttempt',
      ],
    },
    { directive: FormTouch, outputs: ['touch'] },
  ],
})
export class Select {
  constructor() {
    // The root has no element to blur. The field is touched when the list closes, and
    // SelectTrigger covers focus that passes over a select nobody opened.
    const touch = inject(FormTouch).touch;
    inject(SelectPrimitive).openChange.subscribe((open) => {
      if (!open) touch.emit();
    });
  }
}

@Component({
  selector: '[t0SelectTrigger]',
  imports: [LucideChevronDown],
  hostDirectives: [{ directive: SelectTriggerPrimitive, inputs: ['disabled', 'controller'] }],
  host: { '[attr.data-size]': 'size()', '[class]': 'classes()', '(blur)': 'touchWhenClosed()' },
  template: `
    <ng-content />
    <svg lucideChevronDown class="pointer-events-none size-4 text-muted-foreground" />
  `,
})
export class SelectTrigger {
  readonly size = input<SelectTriggerSize>('default');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(SelectTriggerPrimitive).state;
  // A trigger outside its select, joined by `controller`, has no field to touch.
  readonly #touch = inject(FormTouch, { optional: true })?.touch;

  protected readonly classes = computed(() =>
    override(
      "flex w-fit items-center justify-between gap-1.5 rounded-lg border border-input bg-transparent py-2 pe-2 ps-2.5 text-sm whitespace-nowrap transition-colors outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-placeholder:text-muted-foreground data-[size=default]:h-8 data-[size=sm]:h-7 data-[size=sm]:rounded-[min(var(--radius-md),10px)] *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-1.5 dark:bg-input/30 dark:hover:bg-input/50 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
      this.userClass(),
    ),
  );

  protected touchWhenClosed() {
    if (!this.state().open) this.#touch?.emit();
  }
}

@Directive({
  selector: '[t0SelectValue]',
  hostDirectives: [
    { directive: SelectValuePrimitive, inputs: ['placeholder', 'maxLabels', 'getMoreLabel'] },
  ],
  host: { '[class]': 'classes()' },
})
export class SelectValue {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('flex flex-1 text-start', this.userClass()));
}

@Directive({
  selector: '[t0SelectContent]',
  exportAs: 't0SelectContent',
  providers: [{ provide: POPUP_CONTENT, useExisting: forwardRef(() => SelectContent) }],
  hostDirectives: [
    {
      directive: SelectContentPrimitive,
      inputs: [
        'side',
        'align',
        'sideOffset',
        'alignOffset',
        'collisionPadding',
        'arrowPadding',
        'anchor',
        'alignItemWithTrigger',
        'initialFocus',
        'finalFocus',
        'keepMounted',
        'container',
      ],
    },
  ],
  host: { '[attr.align]': 'null', '[attr.data-align-trigger]': 'alignTrigger()', '[class]': 'classes()' },
})
export class SelectContent {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly #primitive = inject(SelectContentPrimitive);
  readonly state = this.#primitive.state;

  protected readonly alignTrigger = computed(() => !!this.#primitive.alignItemWithTrigger());

  // The browser gives a popover a border and padding, which ui-sdk resets only for dialog-like
  // popups, so `border-0 p-0` remove them. A list that opens over its trigger does not animate.
  protected readonly classes = computed(() =>
    override(
      'motion-presence motion-fade motion-zoom motion-slide relative max-h-(--available-height) w-(--anchor-width) min-w-36 origin-(--transform-origin) overflow-x-hidden overflow-y-auto rounded-lg border-0 bg-popover p-0 text-popover-foreground shadow-md ring-1 ring-foreground/10 data-[align-trigger=true]:[--motion-duration:0s] data-[align-trigger=true]:[--motion-exit-duration:0s]',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0SelectGroup]',
  hostDirectives: [SelectGroupPrimitive],
  host: { '[class]': 'classes()' },
})
export class SelectGroup {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('scroll-my-1 p-1', this.userClass()));
}

@Directive({
  selector: '[t0SelectGroupLabel]',
  hostDirectives: [SelectGroupLabelPrimitive],
  host: { '[class]': 'classes()' },
})
export class SelectGroupLabel {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('px-1.5 py-1 text-xs text-muted-foreground', this.userClass()),
  );
}

@Component({
  selector: '[t0SelectItem]',
  imports: [LucideCheck, SelectItemIndicatorPrimitive, SelectItemTextPrimitive],
  hostDirectives: [
    { directive: SelectItemPrimitive, inputs: ['value', 'label', 'disabled', 'index'] },
  ],
  host: { '[class]': 'classes()' },
  template: `
    <span uiSelectItemText class="flex flex-1 shrink-0 gap-2 whitespace-nowrap"><ng-content /></span>
    <span *uiSelectItemIndicator class="pointer-events-none absolute end-2 flex size-4 items-center justify-center">
      <svg lucideCheck class="pointer-events-none" />
    </span>
  `,
})
export class SelectItem {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(SelectItemPrimitive).state;

  protected readonly classes = computed(() =>
    override(
      "relative flex w-full cursor-default items-center gap-1.5 rounded-md py-1 pe-8 ps-1.5 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 *:[span]:last:flex *:[span]:last:items-center *:[span]:last:gap-2",
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0SelectSeparator]',
  hostDirectives: [SelectSeparatorPrimitive],
  host: { '[class]': 'classes()' },
})
export class SelectSeparator {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('pointer-events-none -mx-1 my-1 h-px bg-border', this.userClass()),
  );
}
