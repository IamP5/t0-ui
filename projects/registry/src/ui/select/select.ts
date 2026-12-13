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
    <svg lucideChevronDown class="cn-select-trigger-icon pointer-events-none" />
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
      'cn-select-trigger flex w-fit items-center justify-between whitespace-nowrap outline-none disabled:cursor-not-allowed disabled:opacity-50 *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center [&_svg]:pointer-events-none [&_svg]:shrink-0',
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

  protected readonly classes = computed(() => override('cn-select-value', this.userClass()));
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
      'cn-select-content cn-menu-target cn-menu-translucent relative max-h-(--available-height) w-(--anchor-width) origin-(--transform-origin) overflow-x-hidden overflow-y-auto border-0 p-0 data-[align-trigger=true]:[--motion-duration:0s] data-[align-trigger=true]:[--motion-exit-duration:0s]',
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

  protected readonly classes = computed(() => override('cn-select-group', this.userClass()));
}

@Directive({
  selector: '[t0SelectGroupLabel]',
  hostDirectives: [SelectGroupLabelPrimitive],
  host: { '[class]': 'classes()' },
})
export class SelectGroupLabel {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('cn-select-label', this.userClass()),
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
    <span uiSelectItemText class="cn-select-item-text shrink-0 whitespace-nowrap"><ng-content /></span>
    <span *uiSelectItemIndicator class="cn-select-item-indicator">
      <svg lucideCheck class="pointer-events-none" />
    </span>
  `,
})
export class SelectItem {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(SelectItemPrimitive).state;

  protected readonly classes = computed(() =>
    override(
      'cn-select-item relative flex w-full cursor-default items-center outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0',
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
    override('cn-select-separator pointer-events-none', this.userClass()),
  );
}
