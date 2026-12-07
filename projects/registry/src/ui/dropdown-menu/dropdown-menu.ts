import { Component, Directive, computed, forwardRef, inject, input } from '@angular/core';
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
import { cn } from '@/lib/utils';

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
  'motion-presence motion-fade motion-zoom motion-slide max-h-(--available-height) min-w-32 overflow-x-hidden overflow-y-auto rounded-lg border-0 bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-none';

const itemClasses =
  "relative flex cursor-default items-center gap-1.5 rounded-md px-1.5 py-1 text-sm outline-hidden select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";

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
  host: { '[class]': 'classes()' },
})
export class MenuContent {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(MenuContentPrimitive).state;

  protected readonly classes = computed(() => cn(contentClasses, this.userClass()));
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
  host: { '[class]': 'classes()' },
})
export class MenuItem {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(MenuItemPrimitive).state;

  protected readonly classes = computed(() =>
    cn(
      itemClasses,
      'group/menu-item data-destructive:text-destructive data-destructive:data-highlighted:bg-destructive/10 data-destructive:data-highlighted:text-[color:color-mix(in_oklab,var(--destructive),var(--foreground)_20%)] dark:data-destructive:data-highlighted:bg-destructive/20 data-destructive:*:[svg]:text-destructive',
      this.userClass(),
    ),
  );
}

const indicator = `
  <span class="pointer-events-none absolute end-2 flex items-center justify-center">
    <svg *uiMenuItemIndicator viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  </span>
  <ng-content />
`;

@Component({
  selector: '[t0MenuCheckboxItem]',
  imports: [MenuItemIndicatorPrimitive],
  hostDirectives: [
    {
      directive: MenuCheckboxItemPrimitive,
      inputs: ['value', 'label', 'disabled', 'checked', 'defaultChecked', 'closeOnSelect'],
      outputs: ['checkedChange', 'beforeCheckedChange'],
    },
  ],
  host: { '[class]': 'classes()' },
  template: indicator,
})
export class MenuCheckboxItem {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    cn(itemClasses, 'pe-8', this.userClass()),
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
  imports: [MenuItemIndicatorPrimitive],
  hostDirectives: [
    {
      directive: MenuRadioItemPrimitive,
      inputs: ['value', 'label', 'disabled', 'closeOnSelect'],
    },
  ],
  host: { '[class]': 'classes()' },
  template: indicator,
})
export class MenuRadioItem {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    cn(itemClasses, 'pe-8', this.userClass()),
  );
}

@Directive({
  selector: '[t0MenuGroup]',
  hostDirectives: [MenuGroupPrimitive],
})
export class MenuGroup {}

@Directive({
  selector: '[t0MenuLabel]',
  hostDirectives: [MenuGroupLabelPrimitive],
  host: { '[class]': 'classes()' },
})
export class MenuLabel {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    cn('px-1.5 py-1 text-xs font-medium text-muted-foreground', this.userClass()),
  );
}

@Directive({
  selector: '[t0MenuSeparator]',
  hostDirectives: [MenuSeparatorPrimitive],
  host: { '[class]': 'classes()' },
})
export class MenuSeparator {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => cn('-mx-1 my-1 h-px bg-border', this.userClass()));
}

@Directive({
  selector: '[t0MenuShortcut]',
  hostDirectives: [MenuShortcutPrimitive],
  host: { '[class]': 'classes()' },
})
export class MenuShortcut {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    cn(
      'ms-auto text-xs tracking-widest text-muted-foreground group-data-highlighted/menu-item:text-accent-foreground',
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
  hostDirectives: [{ directive: MenuSubTriggerPrimitive, inputs: ['disabled'] }],
  host: { '[class]': 'classes()' },
  template: `
    <ng-content />
    <svg class="ms-auto rtl:-scale-x-100" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="m9 18 6-6-6-6" />
    </svg>
  `,
})
export class MenuSubTrigger {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    cn(itemClasses, 'data-open:bg-accent data-open:text-accent-foreground', this.userClass()),
  );
}

@Directive({
  selector: '[t0MenuSubContent]',
  exportAs: 't0MenuSubContent',
  providers: [{ provide: POPUP_CONTENT, useExisting: forwardRef(() => MenuSubContent) }],
  hostDirectives: [{ directive: MenuContentPrimitive, inputs: contentInputs }],
  host: { '[class]': 'classes()' },
})
export class MenuSubContent {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(MenuContentPrimitive).state;

  protected readonly classes = computed(() =>
    cn(contentClasses, 'min-w-24 shadow-lg', this.userClass()),
  );
}
