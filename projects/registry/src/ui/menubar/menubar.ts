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

// Menu content keeps the browser's popover border, padding and background (ui-sdk's layer
// resets them only for dialog-like popups), so these classes set all three.
const contentClasses =
  'motion-presence motion-fade motion-zoom motion-slide max-h-(--available-height) origin-(--transform-origin) overflow-x-hidden overflow-y-auto rounded-lg border-0 bg-popover p-1 text-popover-foreground ring-1 ring-foreground/10 outline-none data-closed:overflow-hidden';

const rowClasses =
  'flex cursor-default items-center gap-1.5 rounded-md py-1 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground data-inset:ps-7 [&_svg]:pointer-events-none [&_svg]:shrink-0';

const iconSizeClasses = "[&_svg:not([class*='size-'])]:size-4";

const checkableClasses = 'relative pe-1.5 ps-7 focus:**:text-accent-foreground';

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
    override('flex h-8 items-center gap-0.5 rounded-lg border p-[3px]', this.userClass()),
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
      'flex items-center rounded-sm px-1.5 py-[2px] text-sm font-medium outline-hidden select-none hover:bg-muted aria-expanded:bg-muted',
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
    override(cn(contentClasses, 'w-(--anchor-width) min-w-36 shadow-md'), this.userClass()),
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

  // The highlighted destructive text mixes 20% of --foreground in. shadcn keeps text-destructive
  // there, which is below 4.5:1 on bg-destructive/10.
  protected readonly classes = computed(() =>
    override(
      cn(
        rowClasses,
        iconSizeClasses,
        'group/dropdown-menu-item group/menubar-item relative px-1.5 not-data-[variant=destructive]:focus:**:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 data-[variant=destructive]:text-destructive data-[variant=destructive]:focus:bg-destructive/10 data-[variant=destructive]:focus:text-[color:color-mix(in_oklab,var(--destructive),var(--foreground)_20%)] dark:data-[variant=destructive]:focus:bg-destructive/20 data-[variant=destructive]:*:[svg]:text-destructive!',
      ),
      this.userClass(),
    ),
  );
}

const indicator = `
  <span class="pointer-events-none absolute start-1.5 flex size-4 items-center justify-center [&_svg:not([class*='size-'])]:size-4">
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
  template: indicator,
})
export class MenubarCheckboxItem {
  readonly inset = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      cn(
        rowClasses,
        checkableClasses,
        'data-disabled:pointer-events-none data-disabled:opacity-50',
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
  template: indicator,
})
export class MenubarRadioItem {
  readonly inset = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      cn(
        rowClasses,
        iconSizeClasses,
        checkableClasses,
        'data-disabled:pointer-events-none data-disabled:opacity-50',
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
    override(
      'px-1.5 py-1 text-sm font-medium text-muted-foreground data-inset:ps-7',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0MenubarSeparator]',
  hostDirectives: [MenuSeparatorPrimitive],
  host: { '[class]': 'classes()' },
})
export class MenubarSeparator {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('-mx-1 my-1 h-px bg-border', this.userClass()));
}

@Directive({
  selector: '[t0MenubarShortcut]',
  hostDirectives: [MenuShortcutPrimitive],
  host: { '[class]': 'classes()' },
})
export class MenubarShortcut {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'ms-auto text-xs tracking-widest text-muted-foreground group-focus/dropdown-menu-item:text-accent-foreground group-focus/menubar-item:text-accent-foreground',
      this.userClass(),
    ),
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
        iconSizeClasses,
        'px-1.5 not-data-[variant=destructive]:focus:**:text-accent-foreground data-open:bg-accent data-open:text-accent-foreground',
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
    override(cn(contentClasses, 'w-auto min-w-32 shadow-lg'), this.userClass()),
  );
}
