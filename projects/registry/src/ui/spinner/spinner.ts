import { Component, computed, input } from '@angular/core';
import { LucideLoaderCircle, lucideIconTemplate } from '@lucide/angular';
import type { ClassValue } from 'clsx';
import { override } from '@/lib/utils';

// A component cannot be a host directive, so the spinner extends the icon to be the <svg> itself.
@Component({
  selector: 'svg[t0Spinner]',
  template: lucideIconTemplate,
  host: {
    'data-slot': 'spinner',
    role: 'status',
    'aria-label': 'Loading',
    '[class]': 'classes()',
  },
})
export class Spinner extends LucideLoaderCircle {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('size-4 animate-spin', this.userClass()));
}
