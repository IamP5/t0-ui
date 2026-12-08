import { Directive, computed, input } from '@angular/core';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'clsx';
import { override } from '@/lib/utils';

export const markerVariants = cva(
  "group/marker relative flex min-h-4 w-full items-center gap-2 text-start text-sm text-muted-foreground [a]:underline [a]:underline-offset-3 [a]:hover:text-foreground [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: '',
        separator:
          'before:me-1 before:h-px before:min-w-0 before:flex-1 before:bg-border after:ms-1 after:h-px after:min-w-0 after:flex-1 after:bg-border',
        border: 'border-b border-border pb-2',
      },
    },
    defaultVariants: { variant: 'default' },
  },
);

export type MarkerVariants = VariantProps<typeof markerVariants>;
export type MarkerVariant = NonNullable<MarkerVariants['variant']>;

@Directive({
  selector: '[t0Marker]',
  host: { 'data-slot': 'marker', '[attr.data-variant]': 'variant()', '[class]': 'classes()' },
})
export class Marker {
  readonly variant = input<MarkerVariant>('default');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(markerVariants({ variant: this.variant() }), this.userClass()),
  );
}

@Directive({
  selector: '[t0MarkerIcon]',
  host: { 'data-slot': 'marker-icon', 'aria-hidden': 'true', '[class]': 'classes()' },
})
export class MarkerIcon {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override("size-4 shrink-0 [&_svg:not([class*='size-'])]:size-4", this.userClass()),
  );
}

@Directive({
  selector: '[t0MarkerContent]',
  host: { 'data-slot': 'marker-content', '[class]': 'classes()' },
})
export class MarkerContent {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'min-w-0 wrap-break-word group-data-[variant=separator]/marker:flex-none group-data-[variant=separator]/marker:text-center *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground',
      this.userClass(),
    ),
  );
}
