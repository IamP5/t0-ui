import { Directive, computed, input } from '@angular/core';
import type { ClassValue } from 'clsx';
import { override } from '@/lib/utils';

// Upstream's LinkedCard: a link drawn as a card on the surface color, with its content centered.
@Directive({
  selector: 'a[docsLinkedCard]',
  host: { 'data-not-typeset': '', '[class]': 'classes()' },
})
export class LinkedCard {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'flex w-full flex-col items-center rounded-2xl bg-surface p-6 text-surface-foreground transition-colors hover:bg-surface/80 sm:p-10',
      this.userClass(),
    ),
  );
}
