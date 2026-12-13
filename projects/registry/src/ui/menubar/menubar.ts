import {
  Component,
  Directive,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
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
  'cn-dropdown-menu-content cn-menu-target cn-menu-translucent max-h-(--available-height) origin-(--transform-origin) overflow-x-hidden overflow-y-auto border-0 outline-none data-closed:overflow-hidden';

const rowClasses =
  'flex cursor-default items-center outline-hidden select-none [&_svg]:pointer-events-none [&_svg]:shrink-0';

const checkableClasses = 'relative';

export type MenubarItemVariant = 'default' | 'destructive';

@Directive({
  selector: '[t0Menubar]',
  hostDirectives: [
    {
      directive: MenubarPrimitive,
      inputs: ['orientation', 'loop', 'disabled', 'modal', 'controller', 'debug'],
    },
  ],
  host: { '[class]': 'classes()' },
})
export class Menubar {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(MenubarPrimitive).state;

  protected readonly classes = computed(() =>
    override('cn-menubar flex items-center', this.userClass()),
  );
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
  ],
  host: { '[class]': 'classes()' },
})
export class MenubarTrigger {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'cn-menubar-trigger flex items-center outline-hidden select-none',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0MenubarContent]',
  exportAs: 't0MenubarContent',
  providers: [{ provide: POPUP_CONTENT, useExisting: forwardRef(() => MenubarContent) }],
  hostDirectives: [{ directive: MenuContentPrimitive, inputs: contentInputs }],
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
  hostDirectives: [MenuShortcutPrimitive],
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
  hostDirectives: [{ directive: MenuSubTriggerPrimitive, inputs: ['disabled'] }],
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
  providers: [{ provide: POPUP_CONTENT, useExisting: forwardRef(() => MenubarSubContent) }],
  hostDirectives: [{ directive: MenuContentPrimitive, inputs: contentInputs }],
  host: { '[attr.align]': 'null', '[class]': 'classes()' },
})
export class MenubarSubContent {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(MenuContentPrimitive).state;

  protected readonly classes = computed(() =>
    override(cn(contentClasses, 'cn-dropdown-menu-sub-content w-auto', 'cn-menubar-sub-content'), this.userClass()),
  );
}
