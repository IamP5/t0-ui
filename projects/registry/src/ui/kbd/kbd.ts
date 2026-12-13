import { Directive, computed, input } from '@angular/core';
import type { ClassValue } from 'clsx';
import { override } from '@/lib/utils';

@Directive({
  selector: 'kbd[t0Kbd]',
  host: { 'data-slot': 'kbd', '[class]': 'classes()' },
})
export class Kbd {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'cn-kbd pointer-events-none inline-flex items-center justify-center select-none',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: 'kbd[t0KbdGroup]',
  host: { 'data-slot': 'kbd-group', '[class]': 'classes()' },
})
export class KbdGroup {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('cn-kbd-group inline-flex items-center', this.userClass()));
}
