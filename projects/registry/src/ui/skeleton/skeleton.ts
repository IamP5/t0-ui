import { Directive, computed, input } from '@angular/core';
import type { ClassValue } from 'clsx';
import { cn, override } from '@/lib/utils';

export type SkeletonVariant = 'pulse' | 'shimmer';

// `shimmer` draws a band over text in the color of the text. Here the text has no color and the band fills the box.
const SHIMMER =
  'shimmer bg-clip-border text-transparent [--shimmer-color:--alpha(var(--background)/80%)] dark:[--shimmer-color:--alpha(var(--foreground)/12%)]';

@Directive({
  selector: '[t0Skeleton]',
  host: { 'data-slot': 'skeleton', '[attr.data-variant]': 'variant()', '[class]': 'classes()' },
})
export class Skeleton {
  readonly variant = input<SkeletonVariant>('pulse');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(cn('cn-skeleton', this.variant() === 'shimmer' ? SHIMMER : 'motion-pulse'), this.userClass()),
  );
}
