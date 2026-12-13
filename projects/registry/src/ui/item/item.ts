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
  'cn-item group/item flex w-full flex-wrap items-center transition-colors duration-motion-effects ease-motion-effects outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 [a]:transition-colors',
  {
    variants: {
      variant: {
        default: 'cn-item-variant-default',
        outline: 'cn-item-variant-outline',
        muted: 'cn-item-variant-muted',
      },
      size: {
        default: 'cn-item-size-default',
        sm: 'cn-item-size-sm',
        xs: 'cn-item-size-xs',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

export type ItemVariants = VariantProps<typeof itemVariants>;
export type ItemVariant = NonNullable<ItemVariants['variant']>;
export type ItemSize = NonNullable<ItemVariants['size']>;

export const itemMediaVariants = cva(
  'cn-item-media flex shrink-0 items-center justify-center [&_svg]:pointer-events-none',
  {
    variants: {
      variant: {
        default: 'cn-item-media-variant-default',
        icon: 'cn-item-media-variant-icon',
        image:
          'cn-item-media-variant-image',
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
      'cn-item-group group/item-group flex w-full flex-col',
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

  protected readonly classes = computed(() => override(cn(SEPARATOR_CLASSES, 'cn-item-separator'), this.userClass()));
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
      'cn-item-content flex flex-1 flex-col [&+[data-slot=item-content]]:flex-none',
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
      'cn-item-title line-clamp-1 flex w-fit items-center',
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
      'cn-item-description line-clamp-2 font-normal [&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-foreground',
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

  protected readonly classes = computed(() => override('cn-item-actions flex items-center', this.userClass()));
}

@Directive({
  selector: '[t0ItemHeader]',
  host: { 'data-slot': 'item-header', '[class]': 'classes()' },
})
export class ItemHeader {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('cn-item-header flex basis-full items-center justify-between', this.userClass()),
  );
}

@Directive({
  selector: '[t0ItemFooter]',
  host: { 'data-slot': 'item-footer', '[class]': 'classes()' },
})
export class ItemFooter {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('cn-item-footer flex basis-full items-center justify-between', this.userClass()),
  );
}
