import { Directive, computed, input } from '@angular/core';
import { Separator as SeparatorPrimitive } from '@ui-sdk/angular/separator';
import type { ClassValue } from 'clsx';
import { override } from '@/lib/utils';

@Directive({
  selector: '[t0Separator]',
  hostDirectives: [
    { directive: SeparatorPrimitive, inputs: ['orientation', 'decorative', 'debug'] },
  ],
  host: { '[class]': 'classes()' },
})
export class Separator {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'shrink-0 bg-border data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full data-[orientation=vertical]:w-px data-[orientation=vertical]:self-stretch',
      this.userClass(),
    ),
  );
}
