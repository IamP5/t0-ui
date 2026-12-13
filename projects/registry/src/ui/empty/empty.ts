import { Directive, computed, input } from '@angular/core';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'clsx';
import { override } from '@/lib/utils';

export const emptyMediaVariants = cva(
  'cn-empty-media flex shrink-0 items-center justify-center [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'cn-empty-media-default',
        icon: 'cn-empty-media-icon',
      },
    },
    defaultVariants: { variant: 'default' },
  },
);

export type EmptyMediaVariants = VariantProps<typeof emptyMediaVariants>;
export type EmptyMediaVariant = NonNullable<EmptyMediaVariants['variant']>;

@Directive({
  selector: '[t0Empty]',
  host: { 'data-slot': 'empty', '[class]': 'classes()' },
})
export class Empty {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'cn-empty flex w-full min-w-0 flex-1 flex-col items-center justify-center text-center text-balance',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0EmptyHeader]',
  host: { 'data-slot': 'empty-header', '[class]': 'classes()' },
})
export class EmptyHeader {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('cn-empty-header flex max-w-sm flex-col items-center', this.userClass()),
  );
}

@Directive({
  selector: '[t0EmptyMedia]',
  host: { 'data-slot': 'empty-icon', '[attr.data-variant]': 'variant()', '[class]': 'classes()' },
})
export class EmptyMedia {
  readonly variant = input<EmptyMediaVariant>('default');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(emptyMediaVariants({ variant: this.variant() }), this.userClass()),
  );
}

@Directive({
  selector: '[t0EmptyTitle]',
  host: { 'data-slot': 'empty-title', '[class]': 'classes()' },
})
export class EmptyTitle {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('cn-empty-title font-heading', this.userClass()),
  );
}

@Directive({
  selector: '[t0EmptyDescription]',
  host: { 'data-slot': 'empty-description', '[class]': 'classes()' },
})
export class EmptyDescription {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'cn-empty-description text-muted-foreground [&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-foreground',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0EmptyContent]',
  host: { 'data-slot': 'empty-content', '[class]': 'classes()' },
})
export class EmptyContent {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'cn-empty-content flex w-full max-w-sm min-w-0 flex-col items-center text-balance',
      this.userClass(),
    ),
  );
}
