import {
  Component,
  DestroyRef,
  Directive,
  ElementRef,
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
import { Menubar as MenubarPrimitive } from '@ui-sdk/angular/menubar';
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

// shadcn renders each of these parts through its dropdown-menu part, so the element carries that
// part's `cn-*` name and tokens before the menubar's own, which win where the two disagree. An
// Angular part cannot render another part, so each writes both, in that order.
//
// Menu content keeps the browser's popover border, padding and background (ui-sdk's layer
// resets them only for dialog-like popups), so these classes set all three.
const contentClasses =
  'cn-dropdown-menu-content cn-menu-target cn-menu-translucent max-h-(--available-height) origin-(--transform-origin) overflow-x-hidden overflow-y-auto border-0 outline-none data-closed:overflow-hidden data-[presentation=sheet]:w-auto! data-[presentation=sheet]:rounded-b-none! data-[presentation=sheet]:[--motion-slide-distance:0px] data-[presentation=sheet]:[--motion-zoom-from:1] data-[presentation=sheet]:pb-[max(--spacing(2),env(safe-area-inset-bottom))]!';

const rowClasses =
  'in-data-[presentation=sheet]:min-h-11 flex cursor-default items-center outline-hidden select-none [&_svg]:pointer-events-none [&_svg]:shrink-0';

const checkableClasses = 'relative';

/** Whether the bar, the menu or the submenu around a part has a highlight. Each has one of its own. */
const HAS_HIGHLIGHT = new InjectionToken<WritableSignal<boolean>>('t0 menubar has a highlight');
const provideHasHighlight = (): Provider => ({ provide: HAS_HIGHLIGHT, useFactory: () => signal(false) });

/** Tells the parts around a highlight that it is there. */
function announceHighlight(): void {
  const hasHighlight = inject(HAS_HIGHLIGHT);
  untracked(() => hasHighlight.set(true));
  inject(DestroyRef).onDestroy(() => untracked(() => hasHighlight.set(false)));
}

// In a menu with a highlight the text changes color while the highlight is on its way: with a bold menu
// accent it turns white, as the popup under it is.
const fadeClasses = 'transition-[color] duration-motion-effects ease-motion-effects';

/**
 * What a row of a menu writes for a `MenubarContentHighlight`. The highlight draws the background of
 * the row it is behind. The `!` is for a translucent menu, whose rule is in no cascade layer and gives
 * the focused row a background of its own.
 */
// The style file colors each part in a focused row, so the parts would not wait for the text. The
// shortcut has a color of its own at rest and fades by itself.
@Directive({ hostDirectives: [HighlightItem], host: { '[class]': 'classes()' } })
class MenubarRow {
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  readonly #hasHighlight = inject(HAS_HIGHLIGHT, { optional: true });

  protected readonly classes = computed(() =>
    override(
      cn(
        'data-highlight-target:bg-transparent!',
        this.#hasHighlight?.() && fadeClasses,
        this.#hasHighlight?.() &&
          'data-highlight-target:not-data-[variant=destructive]:[&_*:not([data-slot=menu-shortcut])]:text-inherit',
      ),
      this.userClass(),
    ),
  );
}

/** Fades the shortcut of a row with the text of the row. */
@Directive({ host: { '[class]': 'classes()' } })
class MenubarShortcutFade {
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  readonly #hasHighlight = inject(HAS_HIGHLIGHT, { optional: true });

  protected readonly classes = computed(() => override(this.#hasHighlight?.() && fadeClasses, this.userClass()));
}

export type MenubarItemVariant = 'default' | 'destructive';

@Directive({
  selector: '[t0Menubar]',
  hostDirectives: [
    {
      directive: MenubarPrimitive,
      inputs: ['orientation', 'loop', 'disabled', 'modal', 'controller', 'debug'],
    },
    Highlight,
  ],
  providers: [provideHighlight({ stateSelector: '[aria-expanded="true"], [data-reached]' }), provideHasHighlight()],
  host: { '[class]': 'classes()', '(pointerleave)': 'reached.set(focused)', '(focusout)': 'leave($event)' },
})
export class Menubar {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(MenubarPrimitive).state;
  readonly #element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** The trigger a `MenubarHighlight` goes behind while no menu is open: the one the mouse or the keyboard reached last. */
  readonly reached = signal<MenubarTrigger | null>(null);
  /** The trigger with keyboard focus. The highlight goes back to it when the mouse leaves the bar. */
  protected focused: MenubarTrigger | null = null;

  protected readonly classes = computed(() =>
    override(
      'cn-menubar group/menubar flex items-center data-highlight:relative data-highlight:isolate',
      this.userClass(),
    ),
  );

  /** Follows the keyboard focus. `null` says that no trigger shows one, which takes no highlight from the mouse. */
  focus(trigger: MenubarTrigger | null): void {
    const before = this.focused;
    this.focused = trigger;
    if (trigger || this.reached() === before) this.reached.set(trigger);
  }

  protected leave(event: FocusEvent): void {
    if (!this.#element.contains(event.relatedTarget as Node | null)) this.focus(null);
  }
}

/**
 * The background of the triggers, as one element that glides from trigger to trigger. It is behind the
 * trigger of the open menu, and while none is open behind the one the mouse or the keyboard reached
 * last. Write it as the first child of a `t0Menubar`. Without one each trigger draws its own.
 */
@Directive({
  selector: '[t0MenubarHighlight]',
  exportAs: 't0MenubarHighlight',
  hostDirectives: [{ directive: HighlightIndicator, inputs: ['class'] }],
  host: { 'data-slot': 'menubar-highlight', '[class]': 'classes()' },
})
export class MenubarHighlight {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('cn-menubar-highlight -z-10', this.userClass()));

  constructor() {
    announceHighlight();
  }
}

@Directive({
  selector: '[t0MenubarMenu]',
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
export class MenubarMenu {}

@Directive({
  selector: '[t0MenubarTrigger]',
  hostDirectives: [
    {
      directive: MenuTriggerPrimitive,
      inputs: ['disabled', 'focusableWhenDisabled', 'payload', 'shortcut', 'controller'],
    },
    HighlightItem,
  ],
  host: {
    '[attr.data-reached]': 'reached() ? "" : null',
    '[class]': 'classes()',
    '(pointerenter)': 'hover($event)',
    '(focus)': 'focus($event)',
  },
})
export class MenubarTrigger {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly #bar = inject(Menubar, { optional: true });
  readonly #hasHighlight = inject(HAS_HIGHLIGHT, { optional: true });

  /** Whether a `MenubarHighlight` goes behind this trigger although no menu is open. */
  protected readonly reached = computed(
    () => !!this.#hasHighlight?.() && !this.#bar?.state().open && this.#bar?.reached() === this,
  );

  protected readonly classes = computed(() =>
    override(
      'cn-menubar-trigger flex items-center outline-hidden select-none group-data-highlight/menubar:hover:bg-transparent group-data-highlight/menubar:aria-expanded:bg-transparent',
      this.userClass(),
    ),
  );

  protected hover(event: PointerEvent): void {
    if (event.pointerType !== 'touch') this.#bar?.reached.set(this);
  }

  // A menu closed with the mouse gives its trigger the focus back, and that is no reason to highlight it.
  protected focus(event: FocusEvent): void {
    this.#bar?.focus((event.target as HTMLElement).matches(':focus-visible') ? this : null);
  }
}

@Directive({
  selector: '[t0MenubarContent]',
  exportAs: 't0MenubarContent',
  providers: [
    { provide: POPUP_CONTENT, useExisting: forwardRef(() => MenubarContent) },
    provideHighlight({ mode: 'focus' }),
    provideHasHighlight(),
  ],
  hostDirectives: [{ directive: MenuContentPrimitive, inputs: contentInputs }, Highlight],
  host: { '[attr.align]': 'null', '[class]': 'classes()' },
})
export class MenubarContent {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(MenuContentPrimitive).state;

  protected readonly classes = computed(() =>
    override(cn(contentClasses, 'cn-menubar-content w-(--anchor-width)'), this.userClass()),
  );
}

@Directive({
  selector: '[t0MenubarItem]',
  hostDirectives: [
    {
      directive: MenuItemPrimitive,
      inputs: ['value', 'label', 'disabled', 'destructive', 'shortcut', 'closeOnSelect'],
      outputs: ['select'],
    },
    { directive: MenubarRow, inputs: ['class'] },
  ],
  host: {
    '[attr.data-variant]': 'shownVariant()',
    '[attr.data-inset]': 'inset() ? "" : null',
    '[class]': 'classes()',
  },
})
export class MenubarItem {
  readonly variant = input<MenubarItemVariant>('default');
  readonly inset = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly #item = inject(MenuItemPrimitive);
  readonly state = this.#item.state;

  // ui-sdk's `destructive` input asks for the same look as `variant="destructive"`.
  protected readonly shownVariant = computed<MenubarItemVariant>(() =>
    this.variant() === 'destructive' || this.#item.destructive() ? 'destructive' : 'default',
  );

  protected readonly classes = computed(() =>
    override(
      cn(
        rowClasses,
        'cn-dropdown-menu-item group/dropdown-menu-item relative data-disabled:pointer-events-none data-disabled:opacity-50',
        'cn-menubar-item group/menubar-item',
      ),
      this.userClass(),
    ),
  );
}

// The two differ in the name of the indicator, which a style may draw in its own way for each.
const checkboxIndicator = `
  <span class="cn-menubar-checkbox-item-indicator pointer-events-none absolute flex items-center justify-center">
    <svg *uiMenuItemIndicator lucideCheck />
  </span>
  <ng-content />
`;

const radioIndicator = `
  <span class="cn-menubar-radio-item-indicator pointer-events-none absolute flex items-center justify-center">
    <svg *uiMenuItemIndicator lucideCheck />
  </span>
  <ng-content />
`;

@Component({
  selector: '[t0MenubarCheckboxItem]',
  imports: [MenuItemIndicatorPrimitive, LucideCheck],
  hostDirectives: [
    {
      directive: MenuCheckboxItemPrimitive,
      inputs: ['value', 'label', 'disabled', 'checked', 'defaultChecked', 'closeOnSelect'],
      outputs: ['checkedChange', 'beforeCheckedChange'],
    },
    { directive: MenubarRow, inputs: ['class'] },
  ],
  host: { '[attr.data-inset]': 'inset() ? "" : null', '[class]': 'classes()' },
  template: checkboxIndicator,
})
export class MenubarCheckboxItem {
  readonly inset = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      cn(
        rowClasses,
        checkableClasses,
        'cn-menubar-checkbox-item data-disabled:pointer-events-none data-disabled:opacity-50',
      ),
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0MenubarRadioGroup]',
  hostDirectives: [
    {
      directive: MenuRadioGroupPrimitive,
      inputs: ['name', 'value', 'defaultValue'],
      outputs: ['valueChange', 'beforeValueChange'],
    },
  ],
})
export class MenubarRadioGroup {}

@Component({
  selector: '[t0MenubarRadioItem]',
  imports: [MenuItemIndicatorPrimitive, LucideCheck],
  hostDirectives: [
    {
      directive: MenuRadioItemPrimitive,
      inputs: ['value', 'label', 'disabled', 'closeOnSelect'],
    },
    { directive: MenubarRow, inputs: ['class'] },
  ],
  host: { '[attr.data-inset]': 'inset() ? "" : null', '[class]': 'classes()' },
  template: radioIndicator,
})
export class MenubarRadioItem {
  readonly inset = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      cn(
        rowClasses,
        checkableClasses,
        'cn-menubar-radio-item data-disabled:pointer-events-none',
      ),
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0MenubarGroup]',
  hostDirectives: [MenuGroupPrimitive],
})
export class MenubarGroup {}

@Directive({
  selector: '[t0MenubarLabel]',
  hostDirectives: [MenuGroupLabelPrimitive],
  host: { '[attr.data-inset]': 'inset() ? "" : null', '[class]': 'classes()' },
})
export class MenubarLabel {
  readonly inset = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(cn('cn-dropdown-menu-label', 'cn-menubar-label'), this.userClass()),
  );
}

@Directive({
  selector: '[t0MenubarSeparator]',
  hostDirectives: [MenuSeparatorPrimitive],
  host: { '[class]': 'classes()' },
})
export class MenubarSeparator {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override(cn('cn-dropdown-menu-separator', 'cn-menubar-separator -mx-1 my-1 h-px'), this.userClass()));
}

@Directive({
  selector: '[t0MenubarShortcut]',
  hostDirectives: [MenuShortcutPrimitive, { directive: MenubarShortcutFade, inputs: ['class'] }],
  host: { '[class]': 'classes()' },
})
export class MenubarShortcut {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(cn('cn-dropdown-menu-shortcut', 'cn-menubar-shortcut ms-auto'), this.userClass()),
  );
}

@Directive({
  selector: '[t0MenubarSub]',
  hostDirectives: [
    {
      directive: MenuSubPrimitive,
      inputs: ['open', 'defaultOpen', 'delay', 'loop', 'controller', 'debug'],
      outputs: ['openChange', 'beforeOpenChange', 'openChangeComplete'],
    },
  ],
})
export class MenubarSub {}

@Component({
  selector: '[t0MenubarSubTrigger]',
  imports: [LucideChevronRight],
  hostDirectives: [
    { directive: MenuSubTriggerPrimitive, inputs: ['disabled'] },
    { directive: MenubarRow, inputs: ['class'] },
  ],
  host: { '[attr.data-inset]': 'inset() ? "" : null', '[class]': 'classes()' },
  template: `
    <ng-content />
    <svg lucideChevronRight class="ms-auto" />
  `,
})
export class MenubarSubTrigger {
  readonly inset = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      cn(
        rowClasses,
        'cn-dropdown-menu-sub-trigger data-open:bg-accent data-open:text-accent-foreground',
        'cn-menubar-sub-trigger',
      ),
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0MenubarSubContent]',
  exportAs: 't0MenubarSubContent',
  providers: [
    { provide: POPUP_CONTENT, useExisting: forwardRef(() => MenubarSubContent) },
    provideHighlight({ mode: 'focus' }),
    provideHasHighlight(),
  ],
  hostDirectives: [{ directive: MenuContentPrimitive, inputs: contentInputs }, Highlight],
  host: { '[attr.align]': 'null', '[class]': 'classes()' },
})
export class MenubarSubContent {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(MenuContentPrimitive).state;

  protected readonly classes = computed(() =>
    override(cn(contentClasses, 'cn-dropdown-menu-sub-content w-auto', 'cn-menubar-sub-content'), this.userClass()),
  );
}

/**
 * The background of the row with the focus, as one element that glides from row to row. Write it as the
 * first child of a `t0MenubarContent` or a `t0MenubarSubContent`. Without one each row draws its own.
 */
// It has the look of the highlight of a dropdown menu, as every part in a menu of the bar does.
// The rule of a translucent menu colors the focused row through `data-slot$=-item` with
// `data-highlighted`. This element carries both, so it gets that color too. Such a menu also has a
// blur at `z-index: -1`, so this is `-z-1` and not `-z-10`: later in the page, it is drawn over the blur.
// It moves at the pace of the effects role, as the text of the rows and the tint of a destructive row change:
// a person who looks for the next row does not wait for it.
@Directive({
  selector: '[t0MenubarContentHighlight]',
  exportAs: 't0MenubarContentHighlight',
  hostDirectives: [{ directive: HighlightIndicator, inputs: ['class'] }],
  host: { 'data-slot': 'menubar-highlight-item', 'data-highlighted': '', '[class]': 'classes()' },
})
export class MenubarContentHighlight {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'cn-dropdown-menu-highlight -z-1 has-[~[data-highlight-target][data-disabled],~*_[data-highlight-target][data-disabled]]:opacity-50 [--motion-duration:var(--motion-duration-effects)] [--motion-ease:var(--motion-ease-effects)]',
      this.userClass(),
    ),
  );

  constructor() {
    announceHighlight();
  }
}
