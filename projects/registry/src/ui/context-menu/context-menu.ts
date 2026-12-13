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
  'cn-context-menu-content cn-menu-target cn-menu-translucent max-h-(--available-height) origin-(--transform-origin) overflow-x-hidden overflow-y-auto border-0 outline-none';

const rowClasses =
  "flex cursor-default items-center outline-hidden select-none [&_svg]:pointer-events-none [&_svg]:shrink-0";

const disabledClasses = 'data-disabled:pointer-events-none data-disabled:opacity-50';

const checkableClasses = 'relative';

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
        'cn-context-menu-item group/context-menu-item relative',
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
  ],
  host: { '[attr.data-inset]': 'inset() ? "" : null', '[class]': 'classes()' },
  template: indicator,
})
export class ContextMenuCheckboxItem {
  readonly inset = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(cn(rowClasses, disabledClasses, checkableClasses, 'cn-context-menu-checkbox-item'), this.userClass()),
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
    override(cn(rowClasses, disabledClasses, checkableClasses, 'cn-context-menu-radio-item'), this.userClass()),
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

  protected readonly classes = computed(() =>
    override(
      'cn-context-menu-shortcut',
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
        'cn-context-menu-sub-trigger',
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

  protected readonly classes = computed(() => override(cn(contentClasses, 'cn-context-menu-subcontent'), this.userClass()));
}
