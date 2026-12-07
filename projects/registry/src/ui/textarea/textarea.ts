import { Directive, computed, inject, input } from '@angular/core';
import { Textarea as TextareaPrimitive } from '@ui-sdk/angular/textarea';
import type { ClassValue } from 'clsx';
import { FormTouch } from '@/lib/form-touch';
import { override } from '@/lib/utils';

export const textareaClasses =
  'flex field-sizing-content min-h-16 w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-base transition-colors duration-motion-effects ease-motion-effects outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40';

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
