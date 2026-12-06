import { Component, computed, inject, input } from '@angular/core';
import {
  Checkbox as CheckboxPrimitive,
  CheckboxIndicator as CheckboxIndicatorPrimitive,
} from '@ui-sdk/angular/checkbox';
import type { ClassValue } from 'clsx';
import { FormTouch } from '@/lib/form-touch';
import { cn } from '@/lib/utils';

@Component({
  selector: 'button[t0Checkbox]',
  exportAs: 't0Checkbox',
  imports: [CheckboxIndicatorPrimitive],
  hostDirectives: [
    {
      directive: CheckboxPrimitive,
      inputs: [
        'checked',
        'defaultChecked',
        'disabled',
        'readOnly',
        'required',
        'name',
        'value',
        'form',
        'controller',
        'parent',
        'debug',
      ],
      outputs: ['checkedChange', 'beforeCheckedChange'],
    },
    { directive: FormTouch, outputs: ['touch'] },
  ],
  host: { '[class]': 'classes()' },
  template: `
    <span uiCheckboxIndicator class="grid place-content-center text-current [&>svg]:size-3.5">
      @if (state().indeterminate) {
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14" /></svg>
      } @else {
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>
      }
    </span>
  `,
})
export class Checkbox {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(CheckboxPrimitive).state;

  protected readonly classes = computed(() =>
    cn(
      'peer relative flex size-4 shrink-0 items-center justify-center rounded-[4px] border border-input transition-colors duration-motion-effects ease-motion-effects outline-none after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 data-disabled:cursor-not-allowed data-disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 aria-invalid:aria-checked:border-primary dark:bg-input/30 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground data-indeterminate:border-primary data-indeterminate:bg-primary data-indeterminate:text-primary-foreground dark:data-checked:bg-primary dark:data-indeterminate:bg-primary',
      this.userClass(),
    ),
  );
}
