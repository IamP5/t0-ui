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
      "pointer-events-none inline-flex h-5 w-fit min-w-5 items-center justify-center gap-1 rounded-sm bg-muted px-1 font-sans text-xs font-medium text-muted-foreground select-none in-data-[slot=tooltip-content]:bg-background/20 in-data-[slot=tooltip-content]:text-background dark:in-data-[slot=tooltip-content]:bg-background/10 [&_svg:not([class*='size-'])]:size-3",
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

  protected readonly classes = computed(() => override('inline-flex items-center gap-1', this.userClass()));
}
