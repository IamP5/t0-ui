import { Directive, computed, input } from '@angular/core';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'clsx';
import { override } from '@/lib/utils';

export const markerVariants = cva('cn-marker group/marker relative flex w-full items-center', {
  variants: {
    variant: {
      default: '',
      separator: 'cn-marker-variant-separator',
      border: 'cn-marker-variant-border',
    },
  },
  defaultVariants: { variant: 'default' },
});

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
    override('cn-marker-icon shrink-0', this.userClass()),
  );
}

@Directive({
  selector: '[t0MarkerContent]',
  host: { 'data-slot': 'marker-content', '[class]': 'classes()' },
})
export class MarkerContent {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('cn-marker-content min-w-0 wrap-break-word', this.userClass()),
  );
}
