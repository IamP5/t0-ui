import { Component, computed, input } from '@angular/core';
import type { ClassValue } from 'clsx';
import { cn } from '@/lib/utils';

@Component({
  selector: 'div[sitePageNav]',
  host: { '[class]': 'classes()' },
  template: `
    <div class="container flex items-center justify-between gap-4 py-4">
      <ng-content />
    </div>
  `,
})
export class PageNav {
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  protected readonly classes = computed(() => cn('container-wrapper scroll-mt-24', this.userClass()));
}
