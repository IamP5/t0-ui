import { Directive, computed, input } from '@angular/core';
import type { ClassValue } from 'clsx';
import { override } from '@/lib/utils';

@Directive({
  selector: '[t0Skeleton]',
  host: { 'data-slot': 'skeleton', '[class]': 'classes()' },
})
export class Skeleton {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('cn-skeleton animate-pulse', this.userClass()));
}
