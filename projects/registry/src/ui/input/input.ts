import { Directive, computed, inject, input } from '@angular/core';
import { Input as InputPrimitive } from '@ui-sdk/angular/input';
import type { ClassValue } from 'clsx';
import { FormTouch } from '@/lib/form-touch';
import { override } from '@/lib/utils';

export const inputClasses =
  'cn-input w-full min-w-0 duration-motion-effects ease-motion-effects outline-none file:inline-flex file:border-0 file:bg-transparent file:text-foreground placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50';

@Directive({
  selector: 'input[t0Input]',
  exportAs: 't0Input',
  hostDirectives: [
    {
      directive: InputPrimitive,
      inputs: ['value', 'defaultValue', 'disabled', 'readOnly', 'required', 'controller', 'debug'],
      outputs: ['valueChange', 'beforeValueChange'],
    },
    { directive: FormTouch, outputs: ['touch'] },
  ],
  host: { '[class]': 'classes()' },
})
export class Input {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(InputPrimitive).state;

  protected readonly classes = computed(() =>
    override(
      inputClasses,
      this.userClass(),
    ),
  );
}
