import { Directive, computed, input } from '@angular/core';
import type { ClassValue } from 'clsx';
import { override } from '@/lib/utils';

// Upstream's wrapper of a markdown table: a wide table scrolls sideways inside it, behind a fade at
// each edge that has more to show. The typeset styles draw the table, its header cells and its cells.
@Directive({
  selector: '[docsTableScroll]',
  host: { '[class]': 'classes()' },
})
export class TableScroll {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('typeset-scroll scroll-fade-x scrollbar-none *:[table]:w-full', this.userClass()));
}
