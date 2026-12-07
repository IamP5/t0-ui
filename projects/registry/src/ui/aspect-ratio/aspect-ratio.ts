import { Directive, computed, input } from '@angular/core';
import type { ClassValue } from 'clsx';
import { override } from '@/lib/utils';

@Directive({
  selector: '[t0AspectRatio]',
  host: { 'data-slot': 'aspect-ratio', '[class]': 'classes()', '[style.--ratio]': 'ratio()' },
})
export class AspectRatio {
  readonly ratio = input.required<number>();
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('relative aspect-(--ratio)', this.userClass()));
}
