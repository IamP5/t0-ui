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
  'motion-presence motion-fade motion-zoom motion-slide max-h-(--available-height) min-w-36 origin-(--transform-origin) overflow-x-hidden overflow-y-auto rounded-lg border-0 bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-none';

const rowClasses =
  "flex cursor-default items-center gap-1.5 rounded-md py-1 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground data-inset:ps-7 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";

const disabledClasses = 'data-disabled:pointer-events-none data-disabled:opacity-50';

const checkableClasses = 'relative pe-8 ps-1.5';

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
  providers: [{ provide: POPUP_CONTENT, useExisting: forwardRef(() => ContextMenuContent) }],
  hostDirectives: [{ directive: MenuContentPrimitive, inputs: contentInputs }],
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
        'group/context-menu-item relative px-1.5 focus:*:[svg]:text-accent-foreground data-[variant=destructive]:text-destructive data-[variant=destructive]:focus:bg-destructive/10 data-[variant=destructive]:focus:text-[color:color-mix(in_oklab,var(--destructive),var(--foreground)_20%)] dark:data-[variant=destructive]:focus:bg-destructive/20 data-[variant=destructive]:*:[svg]:text-destructive',
      ),
      this.userClass(),
    ),
  );
}

const indicator = `
  <span class="pointer-events-none absolute end-2">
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
  ],
  host: { '[attr.data-inset]': 'inset() ? "" : null', '[class]': 'classes()' },
  template: indicator,
})
export class ContextMenuCheckboxItem {
  readonly inset = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(cn(rowClasses, disabledClasses, checkableClasses), this.userClass()),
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
  ],
  host: { '[attr.data-inset]': 'inset() ? "" : null', '[class]': 'classes()' },
  template: indicator,
})
export class ContextMenuRadioItem {
  readonly inset = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(cn(rowClasses, disabledClasses, checkableClasses), this.userClass()),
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
      'px-1.5 py-1 text-xs font-medium text-muted-foreground data-inset:ps-7',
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

  protected readonly classes = computed(() => override('-mx-1 my-1 h-px bg-border', this.userClass()));
}

@Directive({
  selector: '[t0ContextMenuShortcut]',
  hostDirectives: [MenuShortcutPrimitive],
  host: { '[class]': 'classes()' },
})
export class ContextMenuShortcut {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'ms-auto text-xs tracking-widest text-muted-foreground group-focus/context-menu-item:text-accent-foreground',
      this.userClass(),
    ),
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
  hostDirectives: [{ directive: MenuSubTriggerPrimitive, inputs: ['disabled'] }],
  host: { '[attr.data-inset]': 'inset() ? "" : null', '[class]': 'classes()' },
  template: `
    <ng-content />
    <svg lucideChevronRight class="ms-auto rtl:rotate-180" />
  `,
})
export class ContextMenuSubTrigger {
  readonly inset = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      cn(
        rowClasses,
        'px-1.5 data-open:bg-accent data-open:text-accent-foreground',
      ),
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0ContextMenuSubContent]',
  exportAs: 't0ContextMenuSubContent',
  providers: [{ provide: POPUP_CONTENT, useExisting: forwardRef(() => ContextMenuSubContent) }],
  hostDirectives: [{ directive: MenuContentPrimitive, inputs: contentInputs }],
  host: { '[attr.align]': 'null', '[class]': 'classes()' },
})
export class ContextMenuSubContent {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(MenuContentPrimitive).state;

  protected readonly classes = computed(() => override(cn(contentClasses, 'shadow-lg'), this.userClass()));
}
