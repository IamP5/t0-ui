import { Directive, computed, input } from '@angular/core';
import { Label as LabelPrimitive } from '@ui-sdk/angular/label';
import type { ClassValue } from 'clsx';
import { override } from '@/lib/utils';

@Directive({
  selector: 'label[t0Label]',
  hostDirectives: [{ directive: LabelPrimitive, inputs: ['debug'] }],
  host: { '[class]': 'classes()' },
})
export class Label {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'flex items-center gap-2 text-sm leading-none font-medium select-none group-data-disabled/field:pointer-events-none group-data-disabled/field:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50 has-data-disabled:cursor-not-allowed has-data-disabled:opacity-50',
      this.userClass(),
    ),
  );
}
