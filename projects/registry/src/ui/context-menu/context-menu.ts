import {
  Component,
  DestroyRef,
  Directive,
  InjectionToken,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  signal,
  untracked,
  type Provider,
  type WritableSignal,
} from '@angular/core';
import { LucideCheck, LucideChevronRight } from '@lucide/angular';
import {
  Menu as MenuPrimitive,
  MenuCheckboxItem as MenuCheckboxItemPrimitive,
  MenuContent as MenuContentPrimitive,
  MenuContextTrigger as MenuContextTriggerPrimitive,
  MenuGroup as MenuGroupPrimitive,
  MenuGroupLabel as MenuGroupLabelPrimitive,
  MenuItem as MenuItemPrimitive,
  MenuItemIndicator as MenuItemIndicatorPrimitive,
  MenuRadioGroup as MenuRadioGroupPrimitive,
  MenuRadioItem as MenuRadioItemPrimitive,
  MenuSeparator as MenuSeparatorPrimitive,
  MenuShortcut as MenuShortcutPrimitive,
  MenuSub as MenuSubPrimitive,
  MenuSubTrigger as MenuSubTriggerPrimitive,
} from '@ui-sdk/angular/menu';
import type { ClassValue } from 'clsx';
import { Highlight, HighlightIndicator, HighlightItem, provideHighlight } from '@/lib/highlight';
import { POPUP_CONTENT } from '@/lib/popup';
import { cn, override } from '@/lib/utils';

const contentInputs = [
  'side',
  'align',
  'sideOffset',
  'alignOffset',
  'collisionPadding',
  'arrowPadding',
  'anchor',
  'finalFocus',
  'keepMounted',
  'container',
];

// Menu content keeps the browser's popover border, padding and background (ui-sdk's layer
// resets them only for dialog-like popups), so these classes set all three.
const contentClasses =
  'cn-context-menu-content cn-menu-target cn-menu-translucent max-h-(--available-height) origin-(--transform-origin) overflow-x-hidden overflow-y-auto border-0 outline-none data-[presentation=sheet]:w-auto! data-[presentation=sheet]:rounded-b-none! data-[presentation=sheet]:[--motion-slide-distance:0px] data-[presentation=sheet]:[--motion-zoom-from:1] data-[presentation=sheet]:pb-[max(--spacing(2),env(safe-area-inset-bottom))]!';

const rowClasses =
  "in-data-[presentation=sheet]:min-h-11 flex cursor-default items-center outline-hidden select-none [&_svg]:pointer-events-none [&_svg]:shrink-0";

const disabledClasses = 'data-disabled:pointer-events-none data-disabled:opacity-50';

const checkableClasses = 'relative';

/** Whether the menu or the submenu a row is in has a `ContextMenuHighlight`. Each content has one of its own. */
const MENU_HAS_HIGHLIGHT = new InjectionToken<WritableSignal<boolean>>('t0 context menu has a highlight');
const provideHasHighlight = (): Provider => ({ provide: MENU_HAS_HIGHLIGHT, useFactory: () => signal(false) });

// A ContextMenuHighlight behind the row draws the background. The `!` is for a translucent menu, whose
// rule is in no cascade layer and gives the focused row a background of its own.
const highlightClasses = 'data-highlight-target:bg-transparent!';

// In a menu with a highlight the text changes color while the highlight is on its way: with a bold menu
// accent it turns white, as the popup under it is.
const fadeClasses = 'transition-[color] duration-motion-effects ease-motion-effects';
// The style file colors the icons of a focused row, so they would not wait for the text. The shortcut
// has a color of its own at rest and fades by itself.
const fadeInsideClasses =
  'data-highlight-target:not-data-[variant=destructive]:[&_*:not([data-slot=menu-shortcut])]:text-inherit';

export type ContextMenuItemVariant = 'default' | 'destructive';

@Directive({
  selector: '[t0ContextMenu]',
  hostDirectives: [
    {
      directive: MenuPrimitive,
      inputs: [
        'open',
        'defaultOpen',
        'pendingAnnouncement',
        'items',
        'itemShortcuts',
        'loop',
        'delay',
        'presentation',
        'controller',
        'modal',
        'dismissible',
        'container',
        'debug',
      ],
      outputs: [
        'action',
        'openChange',
        'beforeOpenChange',
        'openChangeComplete',
        'payloadChange',
        'beforePayloadChange',
        'checkedChange',
        'valueChange',
        'dismissAttempt',
      ],
    },
  ],
})
export class ContextMenu {}

@Directive({
  selector: '[t0MenuContextTrigger]',
  hostDirectives: [
    { directive: MenuContextTriggerPrimitive, inputs: ['disabled', 'payload', 'controller'] },
  ],
  host: { '[class]': 'classes()' },
})
export class MenuContextTrigger {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('select-none', this.userClass()));
}

@Directive({
  selector: '[t0ContextMenuContent]',
  exportAs: 't0ContextMenuContent',
  providers: [
    { provide: POPUP_CONTENT, useExisting: forwardRef(() => ContextMenuContent) },
    provideHighlight({ mode: 'focus' }),
    provideHasHighlight(),
  ],
  hostDirectives: [{ directive: MenuContentPrimitive, inputs: contentInputs }, Highlight],
  host: { '[attr.align]': 'null', '[class]': 'classes()' },
})
export class ContextMenuContent {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(MenuContentPrimitive).state;

  protected readonly classes = computed(() => override(contentClasses, this.userClass()));
}

@Directive({
  selector: '[t0ContextMenuItem]',
  hostDirectives: [
    {
      directive: MenuItemPrimitive,
      inputs: ['value', 'label', 'disabled', 'destructive', 'shortcut', 'closeOnSelect'],
      outputs: ['select'],
    },
    HighlightItem,
  ],
  host: {
    '[attr.data-variant]': 'shownVariant()',
    '[attr.data-inset]': 'inset() ? "" : null',
    '[class]': 'classes()',
  },
})
export class ContextMenuItem {
  readonly variant = input<ContextMenuItemVariant>('default');
  readonly inset = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  readonly #hasHighlight = inject(MENU_HAS_HIGHLIGHT, { optional: true });

  readonly #item = inject(MenuItemPrimitive);
  readonly state = this.#item.state;

  // ui-sdk's `destructive` input asks for the same look as `variant="destructive"`.
  protected readonly shownVariant = computed<ContextMenuItemVariant>(() =>
    this.variant() === 'destructive' || this.#item.destructive() ? 'destructive' : 'default',
  );

  // The highlighted destructive text mixes 20% of --foreground in. shadcn keeps text-destructive
  // there, which is below 4.5:1 on bg-destructive/10.
  protected readonly classes = computed(() =>
    override(
      cn(
        rowClasses,
        disabledClasses,
        'cn-context-menu-item group/context-menu-item relative',
        highlightClasses,
        this.#hasHighlight?.() && fadeClasses,
        this.#hasHighlight?.() && fadeInsideClasses,
      ),
      this.userClass(),
    ),
  );
}

const indicator = `
  <span class="cn-context-menu-item-indicator pointer-events-none">
    <svg *uiMenuItemIndicator lucideCheck />
  </span>
  <ng-content />
`;

@Component({
  selector: '[t0ContextMenuCheckboxItem]',
  imports: [MenuItemIndicatorPrimitive, LucideCheck],
  hostDirectives: [
    {
      directive: MenuCheckboxItemPrimitive,
      inputs: ['value', 'label', 'disabled', 'checked', 'defaultChecked', 'closeOnSelect'],
      outputs: ['checkedChange', 'beforeCheckedChange'],
    },
    HighlightItem,
  ],
  host: { '[attr.data-inset]': 'inset() ? "" : null', '[class]': 'classes()' },
  template: indicator,
})
export class ContextMenuCheckboxItem {
  readonly inset = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  readonly #hasHighlight = inject(MENU_HAS_HIGHLIGHT, { optional: true });

  protected readonly classes = computed(() =>
    override(
      cn(
        rowClasses,
        disabledClasses,
        checkableClasses,
        'cn-context-menu-checkbox-item',
        highlightClasses,
        this.#hasHighlight?.() && fadeClasses,
        this.#hasHighlight?.() && fadeInsideClasses,
      ),
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0ContextMenuRadioGroup]',
  hostDirectives: [
    {
      directive: MenuRadioGroupPrimitive,
      inputs: ['name', 'value', 'defaultValue'],
      outputs: ['valueChange', 'beforeValueChange'],
    },
  ],
})
export class ContextMenuRadioGroup {}

@Component({
  selector: '[t0ContextMenuRadioItem]',
  imports: [MenuItemIndicatorPrimitive, LucideCheck],
  hostDirectives: [
    {
      directive: MenuRadioItemPrimitive,
      inputs: ['value', 'label', 'disabled', 'closeOnSelect'],
    },
    HighlightItem,
  ],
  host: { '[attr.data-inset]': 'inset() ? "" : null', '[class]': 'classes()' },
  template: indicator,
})
export class ContextMenuRadioItem {
  readonly inset = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  readonly #hasHighlight = inject(MENU_HAS_HIGHLIGHT, { optional: true });

  protected readonly classes = computed(() =>
    override(
      cn(
        rowClasses,
        disabledClasses,
        checkableClasses,
        'cn-context-menu-radio-item',
        highlightClasses,
        this.#hasHighlight?.() && fadeClasses,
        this.#hasHighlight?.() && fadeInsideClasses,
      ),
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0ContextMenuGroup]',
  hostDirectives: [MenuGroupPrimitive],
})
export class ContextMenuGroup {}

@Directive({
  selector: '[t0ContextMenuLabel]',
  hostDirectives: [MenuGroupLabelPrimitive],
  host: { '[attr.data-inset]': 'inset() ? "" : null', '[class]': 'classes()' },
})
export class ContextMenuLabel {
  readonly inset = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'cn-context-menu-label',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0ContextMenuSeparator]',
  hostDirectives: [MenuSeparatorPrimitive],
  host: { '[class]': 'classes()' },
})
export class ContextMenuSeparator {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('cn-context-menu-separator', this.userClass()));
}

@Directive({
  selector: '[t0ContextMenuShortcut]',
  hostDirectives: [MenuShortcutPrimitive],
  host: { '[class]': 'classes()' },
})
export class ContextMenuShortcut {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly #hasHighlight = inject(MENU_HAS_HIGHLIGHT, { optional: true });

  protected readonly classes = computed(() =>
    override(cn('cn-context-menu-shortcut', this.#hasHighlight?.() && fadeClasses), this.userClass()),
  );
}

@Directive({
  selector: '[t0ContextMenuSub]',
  hostDirectives: [
    {
      directive: MenuSubPrimitive,
      inputs: ['open', 'defaultOpen', 'delay', 'loop', 'controller', 'debug'],
      outputs: ['openChange', 'beforeOpenChange', 'openChangeComplete'],
    },
  ],
})
export class ContextMenuSub {}

@Component({
  selector: '[t0ContextMenuSubTrigger]',
  imports: [LucideChevronRight],
  hostDirectives: [{ directive: MenuSubTriggerPrimitive, inputs: ['disabled'] }, HighlightItem],
  host: { '[attr.data-inset]': 'inset() ? "" : null', '[class]': 'classes()' },
  template: `
    <ng-content />
    <svg lucideChevronRight class="ms-auto rtl:rotate-180" />
  `,
})
export class ContextMenuSubTrigger {
  readonly inset = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  readonly #hasHighlight = inject(MENU_HAS_HIGHLIGHT, { optional: true });

  protected readonly classes = computed(() =>
    override(
      cn(
        rowClasses,
        'cn-context-menu-sub-trigger',
        highlightClasses,
        this.#hasHighlight?.() && fadeClasses,
        this.#hasHighlight?.() && fadeInsideClasses,
      ),
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0ContextMenuSubContent]',
  exportAs: 't0ContextMenuSubContent',
  providers: [
    { provide: POPUP_CONTENT, useExisting: forwardRef(() => ContextMenuSubContent) },
    provideHighlight({ mode: 'focus' }),
    provideHasHighlight(),
  ],
  hostDirectives: [{ directive: MenuContentPrimitive, inputs: contentInputs }, Highlight],
  host: { '[attr.align]': 'null', '[class]': 'classes()' },
})
export class ContextMenuSubContent {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(MenuContentPrimitive).state;

  protected readonly classes = computed(() => override(cn(contentClasses, 'cn-context-menu-subcontent'), this.userClass()));
}

/**
 * The background of the row with the focus, as one element that glides from row to row. Write it as the
 * first child of a `t0ContextMenuContent` or a `t0ContextMenuSubContent`. Without one each row draws its own.
 */
// The rule of a translucent menu colors the focused row through `data-slot$=-item` with
// `data-highlighted`. This element carries both, so it gets that color too. Such a menu also has a
// blur at `z-index: -1`, so this is `-z-1` and not `-z-10`: later in the page, it is drawn over the blur.
// It moves at the pace of the effects role, as the text of the rows and the tint of a destructive row change:
// a person who looks for the next row does not wait for it.
@Directive({
  selector: '[t0ContextMenuHighlight]',
  exportAs: 't0ContextMenuHighlight',
  hostDirectives: [{ directive: HighlightIndicator, inputs: ['class'] }],
  host: { 'data-slot': 'context-menu-highlight-item', 'data-highlighted': '', '[class]': 'classes()' },
})
export class ContextMenuHighlight {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'cn-context-menu-highlight -z-1 has-[~[data-highlight-target][data-disabled],~*_[data-highlight-target][data-disabled]]:opacity-50 [--motion-duration:var(--motion-duration-effects)] [--motion-ease:var(--motion-ease-effects)]',
      this.userClass(),
    ),
  );

  constructor() {
    const hasHighlight = inject(MENU_HAS_HIGHLIGHT);
    untracked(() => hasHighlight.set(true));
    inject(DestroyRef).onDestroy(() => untracked(() => hasHighlight.set(false)));
  }
}
