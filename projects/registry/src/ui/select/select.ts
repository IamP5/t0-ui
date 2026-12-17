import {
  Component,
  DestroyRef,
  Directive,
  computed,
  forwardRef,
  inject,
  input,
  linkedSignal,
} from '@angular/core';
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
import { Highlight, HighlightIndicator, HighlightItem, provideHighlight } from '@/lib/highlight';
import { POPUP_CONTENT } from '@/lib/popup';
import { cn, override } from '@/lib/utils';

// In a list with a SelectHighlight the row gives its background to it, and its text changes color while
// the highlight is on its way: with a bold accent the text is white, as the list under it is. The `!` is
// for a translucent menu, whose rule is in no cascade layer. The style file also colors each part in a
// focused row, so those parts take the color of the row.
const highlightClasses = cn(
  'data-highlight-target:bg-transparent! data-highlight-target:text-accent-foreground',
  'data-highlight-target:not-data-[variant=destructive]:[&_*]:text-inherit',
  'in-[[data-slot=select-content][data-highlight]]:transition-[color] in-[[data-slot=select-content][data-highlight]]:duration-motion-effects in-[[data-slot=select-content][data-highlight]]:ease-motion-effects',
);

/**
 * Whether the check of a row is there at once, and is not drawn in. ui-sdk gives a check that appears
 * `data-starting-style`, also the checks of a lazy list that opens for the first time, which were set
 * before. And a list that takes one value closes as a row is chosen, faster than a check is drawn.
 */
const checkAtOnce = (selected: () => boolean) => {
  const root = inject(SelectPrimitive);
  const fromTheStart = linkedSignal<boolean, boolean>({
    source: selected,
    computation: (selected, previous) => selected && (previous?.value ?? true),
  });
  return computed(() => {
    // Read first in any case: it has to see the row as it was made.
    const before = fromTheStart();
    return before || !root.multiple();
  });
};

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
  providers: [
    { provide: POPUP_CONTENT, useExisting: forwardRef(() => SelectContent) },
    provideHighlight({ mode: 'state', stateSelector: '[data-highlighted]' }),
  ],
  hostDirectives: [
    Highlight,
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

  constructor() {
    const highlight = inject(Highlight);
    const moves = inject(SelectPrimitive).highlight.subscribe(() => highlight.refresh());
    inject(DestroyRef).onDestroy(() => moves.unsubscribe());
  }

  protected readonly alignTrigger = computed(() => !!this.#primitive.alignItemWithTrigger());

  // The browser gives a popover a border and padding, which ui-sdk resets only for dialog-like
  // popups, so `border-0 p-0` remove them. A list that opens over its trigger does not animate.
  protected readonly classes = computed(() =>
    override(
      'cn-select-content cn-menu-target cn-menu-translucent relative max-h-(--available-height) w-(--anchor-width) data-[presentation=sheet]:w-auto! data-[presentation=sheet]:rounded-b-none! data-[presentation=sheet]:[--motion-slide-distance:0px] data-[presentation=sheet]:[--motion-zoom-from:1] data-[presentation=sheet]:pb-[max(--spacing(2),env(safe-area-inset-bottom))]! origin-(--transform-origin) overflow-x-hidden overflow-y-auto border-0 p-0 data-[align-trigger=true]:[--motion-duration:0s] data-[align-trigger=true]:[--motion-exit-duration:0s]',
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
    HighlightItem,
  ],
  host: { '[class]': 'classes()' },
  // `@let` reads the signal as the row is made. Inside the check it would be read when the check appears.
  template: `
    @let atOnce = checkAtOnce();
    <span uiSelectItemText class="cn-select-item-text shrink-0 whitespace-nowrap"><ng-content /></span>
    <span
      *uiSelectItemIndicator
      class="cn-select-item-indicator motion-wipe"
      [class]="atOnce ? 'data-starting-style:opacity-100! data-starting-style:[clip-path:none]!' : ''"
    >
      <svg lucideCheck class="pointer-events-none" />
    </span>
  `,
})
export class SelectItem {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(SelectItemPrimitive).state;
  protected readonly checkAtOnce = checkAtOnce(() => this.state().selected);

  protected readonly classes = computed(() =>
    override(
      cn(
        'cn-select-item in-data-[presentation=sheet]:min-h-11 relative flex w-full cursor-default items-center outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0',
        highlightClasses,
      ),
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

/**
 * The background of the highlighted row, as one element that glides from row to row. Write it as the
 * first child of a `t0SelectContent`. Without it each row draws its own.
 */
// The rule of a translucent menu colors the highlighted row through `data-slot$=-item` with
// `data-highlighted`. This element carries both, so it gets that color too. Such a menu also has a
// blur at `z-index: -1`, so this is `-z-1` and not `-z-10`: later in the page, it is drawn over the blur.
@Directive({
  selector: '[t0SelectHighlight]',
  exportAs: 't0SelectHighlight',
  hostDirectives: [{ directive: HighlightIndicator, inputs: ['class'] }],
  host: { 'data-slot': 'select-highlight-item', 'data-highlighted': '', '[class]': 'classes()' },
})
export class SelectHighlight {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'cn-select-highlight -z-1 [--motion-duration:var(--motion-duration-effects)] [--motion-ease:var(--motion-ease-effects)]',
      this.userClass(),
    ),
  );
}
