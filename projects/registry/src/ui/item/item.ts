import { Directive, computed, input } from '@angular/core';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { Separator as SeparatorPrimitive } from '@ui-sdk/angular/separator';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'clsx';
import { cn, override } from '@/lib/utils';

// The class list of `t0Separator`, which keeps its own inside the part. The spec fails when this
// copy drifts from the part it copies.
const SEPARATOR_CLASSES =
  'shrink-0 bg-border data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full data-[orientation=vertical]:w-px data-[orientation=vertical]:self-stretch';

export const itemVariants = cva(
  'group/item flex w-full flex-wrap items-center rounded-lg border text-sm transition-colors duration-motion-effects ease-motion-effects outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 [a]:transition-colors [a]:hover:bg-muted',
  {
    variants: {
      variant: {
        default: 'border-transparent',
        outline: 'border-border',
        muted: 'border-transparent bg-muted/50',
      },
      size: {
        default: 'gap-2.5 px-3 py-2.5',
        sm: 'gap-2.5 px-3 py-2.5',
        xs: 'gap-2 px-2.5 py-2 in-data-[slot=dropdown-menu-content]:p-0 in-data-[slot=menu-content]:p-0',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

export type ItemVariants = VariantProps<typeof itemVariants>;
export type ItemVariant = NonNullable<ItemVariants['variant']>;
export type ItemSize = NonNullable<ItemVariants['size']>;

export const itemMediaVariants = cva(
  'flex shrink-0 items-center justify-center gap-2 group-has-data-[slot=item-description]/item:translate-y-0.5 group-has-data-[slot=item-description]/item:self-start [&_svg]:pointer-events-none',
  {
    variants: {
      variant: {
        default: 'bg-transparent',
        icon: "[&_svg:not([class*='size-'])]:size-4",
        image:
          'size-10 overflow-hidden rounded-sm group-data-[size=sm]/item:size-8 group-data-[size=xs]/item:size-6 [&_img]:size-full [&_img]:object-cover',
      },
    },
    defaultVariants: { variant: 'default' },
  },
);

export type ItemMediaVariants = VariantProps<typeof itemMediaVariants>;
export type ItemMediaVariant = NonNullable<ItemMediaVariants['variant']>;

@Directive({
  selector: '[t0ItemGroup]',
  host: { role: 'list', 'data-slot': 'item-group', '[class]': 'classes()' },
})
export class ItemGroup {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'group/item-group flex w-full flex-col gap-4 has-data-[size=sm]:gap-2.5 has-data-[size=xs]:gap-2',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0ItemSeparator]',
  hostDirectives: [{ directive: SeparatorPrimitive, inputs: ['orientation', 'decorative', 'debug'] }],
  host: { '[class]': 'classes()' },
})
export class ItemSeparator {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override(cn(SEPARATOR_CLASSES, 'my-2'), this.userClass()));
}

@Directive({
  selector: '[t0Item]',
  host: {
    'data-slot': 'item',
    '[attr.data-variant]': 'variant()',
    '[attr.data-size]': 'size()',
    '[class]': 'classes()',
  },
})
export class Item {
  readonly variant = input<ItemVariant>('default');
  readonly size = input<ItemSize>('default');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(itemVariants({ variant: this.variant(), size: this.size() }), this.userClass()),
  );
}

// An item that links somewhere is a ui-sdk Button, so an agent can find and press it. ui-sdk sets
// `data-slot="button"` on its element, and that wins over a slot written here.
@Directive({
  selector: 'a[t0ItemLink]',
  host: {
    '[attr.data-variant]': 'variant()',
    '[attr.data-size]': 'size()',
    '[class]': 'classes()',
  },
  hostDirectives: [
    {
      directive: ButtonPrimitive,
      inputs: ['disabled', 'focusableWhenDisabled', 'type', 'pendingAnnouncement', 'debug'],
      outputs: ['action'],
    },
  ],
})
export class ItemLink {
  readonly variant = input<ItemVariant>('default');
  readonly size = input<ItemSize>('default');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(itemVariants({ variant: this.variant(), size: this.size() }), this.userClass()),
  );
}

@Directive({
  selector: '[t0ItemMedia]',
  host: { 'data-slot': 'item-media', '[attr.data-variant]': 'variant()', '[class]': 'classes()' },
})
export class ItemMedia {
  readonly variant = input<ItemMediaVariant>('default');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(itemMediaVariants({ variant: this.variant() }), this.userClass()),
  );
}

@Directive({
  selector: '[t0ItemContent]',
  host: { 'data-slot': 'item-content', '[class]': 'classes()' },
})
export class ItemContent {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'flex flex-1 flex-col gap-1 group-data-[size=xs]/item:gap-0 [&+[data-slot=item-content]]:flex-none',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0ItemTitle]',
  host: { 'data-slot': 'item-title', '[class]': 'classes()' },
})
export class ItemTitle {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'line-clamp-1 flex w-fit items-center gap-2 text-sm leading-snug font-medium underline-offset-4',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0ItemDescription]',
  host: { 'data-slot': 'item-description', '[class]': 'classes()' },
})
export class ItemDescription {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'line-clamp-2 text-start text-sm leading-normal font-normal text-muted-foreground group-data-[size=xs]/item:text-xs [&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-foreground',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0ItemActions]',
  host: { 'data-slot': 'item-actions', '[class]': 'classes()' },
})
export class ItemActions {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('flex items-center gap-2', this.userClass()));
}

@Directive({
  selector: '[t0ItemHeader]',
  host: { 'data-slot': 'item-header', '[class]': 'classes()' },
})
export class ItemHeader {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('flex basis-full items-center justify-between gap-2', this.userClass()),
  );
}

@Directive({
  selector: '[t0ItemFooter]',
  host: { 'data-slot': 'item-footer', '[class]': 'classes()' },
})
export class ItemFooter {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('flex basis-full items-center justify-between gap-2', this.userClass()),
  );
}
