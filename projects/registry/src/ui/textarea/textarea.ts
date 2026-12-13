import { Directive, computed, inject, input } from '@angular/core';
import { Textarea as TextareaPrimitive } from '@ui-sdk/angular/textarea';
import type { ClassValue } from 'clsx';
import { FormTouch } from '@/lib/form-touch';
import { override } from '@/lib/utils';

export const textareaClasses =
  'cn-textarea flex field-sizing-content min-h-16 w-full duration-motion-effects ease-motion-effects outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50';

@Directive({
  selector: 'textarea[t0Textarea]',
  exportAs: 't0Textarea',
  hostDirectives: [
    {
      directive: TextareaPrimitive,
      inputs: [
        'value',
        'defaultValue',
        'autoResize',
        'submitShortcut',
        'disabled',
        'readOnly',
        'required',
        'controller',
        'debug',
      ],
      outputs: ['submit', 'valueChange', 'beforeValueChange'],
    },
    { directive: FormTouch, outputs: ['touch'] },
  ],
  host: { '[class]': 'classes()' },
})
export class Textarea {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(TextareaPrimitive).state;

  protected readonly classes = computed(() =>
    override(
      textareaClasses,
      this.userClass(),
    ),
  );
}
