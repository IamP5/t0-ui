import { Component, HostAttributeToken, computed, inject, input } from '@angular/core';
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
    '[attr.aria-live]': 'live',
    '[class]': 'classes()',
  },
})
export class Spinner extends LucideLoaderCircle {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  // A spinner hidden from a screen reader announces nothing. ui-sdk keeps live regions within reach of an
  // open modal by making what is beside them `inert`, which `motion-swap` reads as a label to hide.
  protected readonly live = inject(new HostAttributeToken('aria-hidden'), { optional: true }) === 'true' ? 'off' : null;

  protected readonly classes = computed(() => override('size-4 motion-spin', this.userClass()));
}
