import { Directive, computed, inject, input } from '@angular/core';
import {
  Toolbar as ToolbarPrimitive,
  ToolbarButton as ToolbarButtonPrimitive,
  ToolbarGroup as ToolbarGroupPrimitive,
  ToolbarInput as ToolbarInputPrimitive,
  ToolbarLink as ToolbarLinkPrimitive,
  ToolbarSeparator as ToolbarSeparatorPrimitive,
} from '@ui-sdk/angular/toolbar';
import type { ClassValue } from 'clsx';
import { buttonVariants, type ButtonSize, type ButtonVariant } from '@/components/ui/button/button';
import { inputClasses } from '@/components/ui/input/input';
import { cn, override } from '@/lib/utils';

// The default button fades its fill under the mouse, and its label is then below 4.5:1 in some
// palettes. Here the fill stays.
const HOVER = 'data-[variant=default]:hover:bg-primary';

@Directive({
  selector: '[t0Toolbar]',
  exportAs: 't0Toolbar',
  hostDirectives: [{ directive: ToolbarPrimitive, inputs: ['orientation', 'loop', 'disabled', 'controller', 'debug'] }],
  host: { '[class]': 'classes()' },
})
export class Toolbar {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ToolbarPrimitive).state;

  protected readonly classes = computed(() =>
    override('cn-toolbar flex w-fit items-center gap-1 data-[orientation=vertical]:flex-col', this.userClass()),
  );
}

@Directive({
  selector: '[t0ToolbarGroup]',
  exportAs: 't0ToolbarGroup',
  hostDirectives: [{ directive: ToolbarGroupPrimitive, inputs: ['disabled'] }],
  host: { '[class]': 'classes()' },
})
export class ToolbarGroup {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ToolbarGroupPrimitive).state;

  protected readonly classes = computed(() =>
    override('flex items-center gap-[inherit] data-[orientation=vertical]:flex-col', this.userClass()),
  );
}

@Directive({
  selector: 'button[t0ToolbarButton]',
  exportAs: 't0ToolbarButton',
  hostDirectives: [{ directive: ToolbarButtonPrimitive, inputs: ['disabled', 'focusableWhenDisabled'] }],
  host: { '[class]': 'classes()', '[attr.data-variant]': 'variant()', '[attr.data-size]': 'size()' },
})
export class ToolbarButton {
  readonly variant = input<ButtonVariant>('ghost');
  readonly size = input<ButtonSize>('sm');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ToolbarButtonPrimitive).state;

  protected readonly classes = computed(() =>
    override(cn(buttonVariants({ variant: this.variant(), size: this.size() }), HOVER), this.userClass()),
  );
}

@Directive({
  selector: 'a[t0ToolbarLink]',
  exportAs: 't0ToolbarLink',
  hostDirectives: [ToolbarLinkPrimitive],
  host: { '[class]': 'classes()', '[attr.data-variant]': 'variant()', '[attr.data-size]': 'size()' },
})
export class ToolbarLink {
  readonly variant = input<ButtonVariant>('ghost');
  readonly size = input<ButtonSize>('sm');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ToolbarLinkPrimitive).state;

  protected readonly classes = computed(() =>
    override(cn(buttonVariants({ variant: this.variant(), size: this.size() }), HOVER), this.userClass()),
  );
}

@Directive({
  selector: 'input[t0ToolbarInput]',
  exportAs: 't0ToolbarInput',
  hostDirectives: [{ directive: ToolbarInputPrimitive, inputs: ['disabled', 'focusableWhenDisabled'] }],
  host: { '[class]': 'classes()' },
})
export class ToolbarInput {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ToolbarInputPrimitive).state;

  protected readonly classes = computed(() =>
    override(
      cn(inputClasses, 'cn-toolbar-input w-40 data-disabled:cursor-not-allowed data-disabled:opacity-50'),
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0ToolbarSeparator]',
  exportAs: 't0ToolbarSeparator',
  hostDirectives: [ToolbarSeparatorPrimitive],
  host: { '[class]': 'classes()' },
})
export class ToolbarSeparator {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ToolbarSeparatorPrimitive).state;

  // ui-sdk sets the way the line runs, which is across the toolbar.
  protected readonly classes = computed(() =>
    override(
      'shrink-0 self-stretch bg-border data-[orientation=horizontal]:mx-1 data-[orientation=horizontal]:h-px data-[orientation=vertical]:my-1 data-[orientation=vertical]:w-px',
      this.userClass(),
    ),
  );
}

// Trade-off: no styling on the next two. One element takes the classes of one t0 part, and a menu
// trigger, a select trigger or an input has its own.

/** Adds a trigger that has a look of its own to the arrow keys of the toolbar: `<button t0SelectTrigger t0ToolbarItem>`. */
@Directive({
  selector: 'button[t0ToolbarItem]',
  exportAs: 't0ToolbarItem',
  hostDirectives: [{ directive: ToolbarButtonPrimitive, inputs: ['disabled', 'focusableWhenDisabled'] }],
})
export class ToolbarItem {
  readonly state = inject(ToolbarButtonPrimitive).state;
}

/** Adds a field that has a look of its own to the arrow keys of the toolbar: `<input t0InputGroupInput t0ToolbarField />`. */
@Directive({
  selector: 'input[t0ToolbarField]',
  exportAs: 't0ToolbarField',
  hostDirectives: [{ directive: ToolbarInputPrimitive, inputs: ['disabled', 'focusableWhenDisabled'] }],
})
export class ToolbarField {
  readonly state = inject(ToolbarInputPrimitive).state;
}
