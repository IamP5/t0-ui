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
import type { ClassValue } from 'clsx';
import { ButtonStyle } from '@/components/ui/button/button';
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
  'motion-presence motion-fade motion-zoom motion-slide max-h-(--available-height) min-w-32 origin-(--transform-origin) overflow-x-hidden overflow-y-auto rounded-lg border-0 bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-none data-closed:overflow-hidden';

const rowClasses =
  "flex cursor-default items-center gap-1.5 rounded-md py-1 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground data-inset:ps-7 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";

const disabledClasses = 'data-disabled:pointer-events-none data-disabled:opacity-50';

const checkableClasses = 'relative pe-8 ps-1.5 focus:**:text-accent-foreground';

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
  providers: [{ provide: POPUP_CONTENT, useExisting: forwardRef(() => MenuContent) }],
  hostDirectives: [{ directive: MenuContentPrimitive, inputs: contentInputs }],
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
        'group/dropdown-menu-item relative px-1.5 not-data-[variant=destructive]:focus:**:text-accent-foreground data-[variant=destructive]:text-destructive data-[variant=destructive]:focus:bg-destructive/10 data-[variant=destructive]:focus:text-[color:color-mix(in_oklab,var(--destructive),var(--foreground)_20%)] dark:data-[variant=destructive]:focus:bg-destructive/20 data-[variant=destructive]:*:[svg]:text-destructive',
      ),
      this.userClass(),
    ),
  );
}

const indicator = `
  <span class="pointer-events-none absolute end-2 flex items-center justify-center">
    <svg *uiMenuItemIndicator lucideCheck />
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
  ],
  host: { '[attr.data-inset]': 'inset() ? "" : null', '[class]': 'classes()' },
  template: indicator,
})
export class MenuCheckboxItem {
  readonly inset = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(cn(rowClasses, disabledClasses, checkableClasses), this.userClass()),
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
  ],
  host: { '[attr.data-inset]': 'inset() ? "" : null', '[class]': 'classes()' },
  template: indicator,
})
export class MenuRadioItem {
  readonly inset = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(cn(rowClasses, disabledClasses, checkableClasses), this.userClass()),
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
      'px-1.5 py-1 text-xs font-medium text-muted-foreground data-inset:ps-7',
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

  protected readonly classes = computed(() => override('-mx-1 my-1 h-px bg-border', this.userClass()));
}

@Directive({
  selector: '[t0MenuShortcut]',
  hostDirectives: [MenuShortcutPrimitive],
  host: { '[class]': 'classes()' },
})
export class MenuShortcut {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'ms-auto text-xs tracking-widest text-muted-foreground group-focus/dropdown-menu-item:text-accent-foreground',
      this.userClass(),
    ),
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
  hostDirectives: [{ directive: MenuSubTriggerPrimitive, inputs: ['disabled'] }],
  host: { '[attr.data-inset]': 'inset() ? "" : null', '[class]': 'classes()' },
  template: `
    <ng-content />
    <svg lucideChevronRight class="ms-auto rtl:rotate-180" />
  `,
})
export class MenuSubTrigger {
  readonly inset = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      cn(
        rowClasses,
        'px-1.5 not-data-[variant=destructive]:focus:**:text-accent-foreground data-open:bg-accent data-open:text-accent-foreground',
      ),
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0MenuSubContent]',
  exportAs: 't0MenuSubContent',
  providers: [{ provide: POPUP_CONTENT, useExisting: forwardRef(() => MenuSubContent) }],
  hostDirectives: [{ directive: MenuContentPrimitive, inputs: contentInputs }],
  host: { '[attr.align]': 'null', '[class]': 'classes()' },
})
export class MenuSubContent {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(MenuContentPrimitive).state;

  protected readonly classes = computed(() =>
    override(cn(contentClasses, 'w-auto min-w-[96px] shadow-lg'), this.userClass()),
  );
}
