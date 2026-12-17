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
  linkedSignal,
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
  MenuTrigger as MenuTriggerPrimitive,
} from '@ui-sdk/angular/menu';
import type { ClassValue } from 'clsx';
import { ButtonStyle } from '@/components/ui/button/button';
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
// As a sheet it lies against three edges of the window, so the width a class of the app gives the popup must not hold.
const contentClasses =
  'cn-dropdown-menu-content cn-menu-target cn-menu-translucent max-h-(--available-height) origin-(--transform-origin) overflow-x-hidden overflow-y-auto border-0 outline-none data-closed:overflow-hidden data-[presentation=sheet]:w-auto! data-[presentation=sheet]:rounded-b-none! data-[presentation=sheet]:[--motion-slide-distance:0px] data-[presentation=sheet]:[--motion-zoom-from:1] data-[presentation=sheet]:pb-[max(--spacing(2),env(safe-area-inset-bottom))]!';

const rowClasses =
  "in-data-[presentation=sheet]:min-h-11 flex cursor-default items-center outline-hidden select-none [&_svg]:pointer-events-none [&_svg]:shrink-0";

const disabledClasses = 'data-disabled:pointer-events-none data-disabled:opacity-50';

const checkableClasses = 'relative';

/** Whether the menu or the submenu a row is in has a `MenuHighlight`. Each content has one of its own. */
const MENU_HAS_HIGHLIGHT = new InjectionToken<WritableSignal<boolean>>('t0 menu has a highlight');
const provideHasHighlight = (): Provider => ({ provide: MENU_HAS_HIGHLIGHT, useFactory: () => signal(false) });

// A MenuHighlight behind the row draws the background. The `!` is for a translucent menu, whose rule is
// in no cascade layer and gives the focused row a background of its own.
const highlightClasses = 'data-highlight-target:bg-transparent!';

// In a menu with a highlight the text changes color while the highlight is on its way: with a bold menu
// accent it turns white, as the popup under it is.
const fadeClasses = 'transition-[color] duration-motion-effects ease-motion-effects';
// The style file colors each part in a focused row, so the parts would not wait for the text. The
// shortcut has a color of its own at rest and fades by itself.
const fadeInsideClasses =
  'data-highlight-target:not-data-[variant=destructive]:[&_*:not([data-slot=menu-shortcut])]:text-inherit';

export type MenuItemVariant = 'default' | 'destructive';

@Directive({
  selector: '[t0Menu]',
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
export class Menu {}

@Directive({
  selector: '[t0MenuTrigger]',
  hostDirectives: [
    {
      directive: MenuTriggerPrimitive,
      inputs: ['disabled', 'focusableWhenDisabled', 'payload', 'shortcut', 'controller'],
    },
    { directive: ButtonStyle, inputs: ['variant', 'size', 'class'] },
  ],
})
export class MenuTrigger {}

@Directive({
  selector: '[t0MenuContent]',
  exportAs: 't0MenuContent',
  providers: [
    { provide: POPUP_CONTENT, useExisting: forwardRef(() => MenuContent) },
    provideHighlight({ mode: 'focus' }),
    provideHasHighlight(),
  ],
  hostDirectives: [{ directive: MenuContentPrimitive, inputs: contentInputs }, Highlight],
  host: { '[attr.align]': 'null', '[class]': 'classes()' },
})
export class MenuContent {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(MenuContentPrimitive).state;

  protected readonly classes = computed(() => override(cn(contentClasses, 'w-(--anchor-width)'), this.userClass()));
}

@Directive({
  selector: '[t0MenuItem]',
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
export class MenuItem {
  readonly variant = input<MenuItemVariant>('default');
  readonly inset = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  readonly #hasHighlight = inject(MENU_HAS_HIGHLIGHT, { optional: true });

  readonly #item = inject(MenuItemPrimitive);
  readonly state = this.#item.state;

  // ui-sdk's `destructive` input asks for the same look as `variant="destructive"`.
  protected readonly shownVariant = computed<MenuItemVariant>(() =>
    this.variant() === 'destructive' || this.#item.destructive() ? 'destructive' : 'default',
  );

  // The highlighted destructive text mixes 20% of --foreground in. shadcn keeps text-destructive
  // there, which is below 4.5:1 on bg-destructive/10.
  protected readonly classes = computed(() =>
    override(
      cn(
        rowClasses,
        disabledClasses,
        'cn-dropdown-menu-item group/dropdown-menu-item relative',
        highlightClasses,
        this.#hasHighlight?.() && fadeClasses,
        this.#hasHighlight?.() && fadeInsideClasses,
      ),
      this.userClass(),
    ),
  );
}

/**
 * Whether a row has been checked since it was made. ui-sdk gives a check that appears `data-starting-style`,
 * also the checks of a lazy menu that opens for the first time. Those were set before, so they are drawn
 * at once, as in any menu that opens.
 */
const checkedFromTheStart = (checked: () => boolean) =>
  linkedSignal<boolean, boolean>({
    source: checked,
    computation: (checked, previous) => checked && (previous?.value ?? true),
  });

// `@let` reads the signal as the row is made. Inside the check it would be read when the check appears.
const indicator = `
  @let atOnce = checkedBefore();
  <span class="cn-dropdown-menu-item-indicator pointer-events-none">
    <svg
      *uiMenuItemIndicator
      lucideCheck
      class="motion-wipe"
      [class]="atOnce ? 'data-starting-style:opacity-100! data-starting-style:[clip-path:none]!' : ''"
    />
  </span>
  <ng-content />
`;

@Component({
  selector: '[t0MenuCheckboxItem]',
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
export class MenuCheckboxItem {
  readonly inset = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  readonly #hasHighlight = inject(MENU_HAS_HIGHLIGHT, { optional: true });
  readonly #item = inject(MenuCheckboxItemPrimitive).state;

  protected readonly checkedBefore = checkedFromTheStart(() => this.#item().checked);

  protected readonly classes = computed(() =>
    override(
      cn(
        rowClasses,
        disabledClasses,
        checkableClasses,
        'cn-dropdown-menu-checkbox-item',
        highlightClasses,
        this.#hasHighlight?.() && fadeClasses,
        this.#hasHighlight?.() && fadeInsideClasses,
      ),
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0MenuRadioGroup]',
  hostDirectives: [
    {
      directive: MenuRadioGroupPrimitive,
      inputs: ['name', 'value', 'defaultValue'],
      outputs: ['valueChange', 'beforeValueChange'],
    },
  ],
})
export class MenuRadioGroup {}

@Component({
  selector: '[t0MenuRadioItem]',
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
export class MenuRadioItem {
  readonly inset = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  readonly #hasHighlight = inject(MENU_HAS_HIGHLIGHT, { optional: true });
  readonly #item = inject(MenuRadioItemPrimitive).state;

  protected readonly checkedBefore = checkedFromTheStart(() => this.#item().checked);

  protected readonly classes = computed(() =>
    override(
      cn(
        rowClasses,
        disabledClasses,
        checkableClasses,
        'cn-dropdown-menu-radio-item',
        highlightClasses,
        this.#hasHighlight?.() && fadeClasses,
        this.#hasHighlight?.() && fadeInsideClasses,
      ),
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0MenuGroup]',
  hostDirectives: [MenuGroupPrimitive],
})
export class MenuGroup {}

@Directive({
  selector: '[t0MenuGroupLabel]',
  hostDirectives: [MenuGroupLabelPrimitive],
  host: { '[attr.data-inset]': 'inset() ? "" : null', '[class]': 'classes()' },
})
export class MenuGroupLabel {
  readonly inset = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'cn-dropdown-menu-label',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0MenuSeparator]',
  hostDirectives: [MenuSeparatorPrimitive],
  host: { '[class]': 'classes()' },
})
export class MenuSeparator {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('cn-dropdown-menu-separator', this.userClass()));
}

@Directive({
  selector: '[t0MenuShortcut]',
  hostDirectives: [MenuShortcutPrimitive],
  host: { '[class]': 'classes()' },
})
export class MenuShortcut {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly #hasHighlight = inject(MENU_HAS_HIGHLIGHT, { optional: true });

  protected readonly classes = computed(() =>
    override(cn('cn-dropdown-menu-shortcut', this.#hasHighlight?.() && fadeClasses), this.userClass()),
  );
}

@Directive({
  selector: '[t0MenuSub]',
  hostDirectives: [
    {
      directive: MenuSubPrimitive,
      inputs: ['open', 'defaultOpen', 'delay', 'loop', 'controller', 'debug'],
      outputs: ['openChange', 'beforeOpenChange', 'openChangeComplete'],
    },
  ],
})
export class MenuSub {}

@Component({
  selector: '[t0MenuSubTrigger]',
  imports: [LucideChevronRight],
  hostDirectives: [{ directive: MenuSubTriggerPrimitive, inputs: ['disabled'] }, HighlightItem],
  host: { '[attr.data-inset]': 'inset() ? "" : null', '[class]': 'classes()' },
  template: `
    <ng-content />
    <svg lucideChevronRight class="ms-auto rtl:rotate-180" />
  `,
})
export class MenuSubTrigger {
  readonly inset = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  readonly #hasHighlight = inject(MENU_HAS_HIGHLIGHT, { optional: true });

  protected readonly classes = computed(() =>
    override(
      cn(
        rowClasses,
        'cn-dropdown-menu-sub-trigger data-open:bg-accent data-open:text-accent-foreground',
        highlightClasses,
        this.#hasHighlight?.() && fadeClasses,
        this.#hasHighlight?.() && fadeInsideClasses,
      ),
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0MenuSubContent]',
  exportAs: 't0MenuSubContent',
  providers: [
    { provide: POPUP_CONTENT, useExisting: forwardRef(() => MenuSubContent) },
    provideHighlight({ mode: 'focus' }),
    provideHasHighlight(),
  ],
  hostDirectives: [{ directive: MenuContentPrimitive, inputs: contentInputs }, Highlight],
  host: { '[attr.align]': 'null', '[class]': 'classes()' },
})
export class MenuSubContent {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(MenuContentPrimitive).state;

  protected readonly classes = computed(() =>
    override(cn(contentClasses, 'cn-dropdown-menu-sub-content w-auto'), this.userClass()),
  );
}

/**
 * The background of the row with the focus, as one element that glides from row to row. Write it as the
 * first child of a `t0MenuContent` or a `t0MenuSubContent`. Without one each row draws its own.
 */
// The rule of a translucent menu colors the focused row through `data-slot$=-item` with
// `data-highlighted`. This element carries both, so it gets that color too. Such a menu also has a
// blur at `z-index: -1`, so this is `-z-1` and not `-z-10`: later in the page, it is drawn over the blur.
// It moves at the pace of the effects role, as the text of the rows and the tint of a destructive row change:
// a person who looks for the next row does not wait for it.
@Directive({
  selector: '[t0MenuHighlight]',
  exportAs: 't0MenuHighlight',
  hostDirectives: [{ directive: HighlightIndicator, inputs: ['class'] }],
  host: { 'data-slot': 'menu-highlight-item', 'data-highlighted': '', '[class]': 'classes()' },
})
export class MenuHighlight {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'cn-dropdown-menu-highlight -z-1 has-[~[data-highlight-target][data-disabled],~*_[data-highlight-target][data-disabled]]:opacity-50 [--motion-duration:var(--motion-duration-effects)] [--motion-ease:var(--motion-ease-effects)]',
      this.userClass(),
    ),
  );

  constructor() {
    const hasHighlight = inject(MENU_HAS_HIGHLIGHT);
    untracked(() => hasHighlight.set(true));
    inject(DestroyRef).onDestroy(() => untracked(() => hasHighlight.set(false)));
  }
}
