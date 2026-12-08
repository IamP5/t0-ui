import { Directive, computed, input } from '@angular/core';
import type { ClassValue } from 'clsx';
import { override } from '@/lib/utils';

// Upstream's Steps: a rail down the left from md up, and a number in a circle before each `<h3>`
// that is a direct child. A step is that `<h3>` and whatever follows it up to the next one, as
// upstream's Step is a plain `<h3>`. The `step` utility and the `.steps` rules are in site-tokens.css.
@Directive({
  selector: '[docsSteps]',
  host: { '[class]': 'classes()' },
})
export class Steps {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('steps mb-12 [counter-reset:step] md:ml-4 md:border-l md:pl-8 [&>h3]:step', this.userClass()),
  );
}
