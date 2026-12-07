import { Directive, computed, input } from '@angular/core';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'clsx';
import { override } from '@/lib/utils';

export const emptyMediaVariants = cva(
  'mb-2 flex shrink-0 items-center justify-center [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'bg-transparent',
        icon: "flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground [&_svg:not([class*='size-'])]:size-4",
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
      'flex w-full min-w-0 flex-1 flex-col items-center justify-center gap-4 rounded-xl border-dashed p-6 text-center text-balance',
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
    override('flex max-w-sm flex-col items-center gap-2', this.userClass()),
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
    override('font-heading text-sm font-medium tracking-tight', this.userClass()),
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
      'text-sm/relaxed text-muted-foreground [&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-foreground',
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
      'flex w-full max-w-sm min-w-0 flex-col items-center gap-2.5 text-sm text-balance',
      this.userClass(),
    ),
  );
}
