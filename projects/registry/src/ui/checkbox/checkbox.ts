import { Component, computed, inject, input } from '@angular/core';
import { LucideCheck, LucideMinus } from '@lucide/angular';
import {
  Checkbox as CheckboxPrimitive,
  CheckboxIndicator as CheckboxIndicatorPrimitive,
} from '@ui-sdk/angular/checkbox';
import type { ClassValue } from 'clsx';
import { FormTouch } from '@/lib/form-touch';
import { override } from '@/lib/utils';

@Component({
  selector: 'button[t0Checkbox]',
  exportAs: 't0Checkbox',
  imports: [CheckboxIndicatorPrimitive, LucideCheck, LucideMinus],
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
    <span uiCheckboxIndicator class="grid place-content-center text-current transition-none [&>svg]:size-3.5">
      @if (state().indeterminate) {
        <svg lucideMinus />
      } @else {
        <svg lucideCheck />
      }
    </span>
  `,
})
export class Checkbox {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(CheckboxPrimitive).state;

  protected readonly classes = computed(() =>
    override(
      'peer relative flex size-4 shrink-0 items-center justify-center rounded-[4px] border border-input transition-colors duration-motion-effects ease-motion-effects outline-none group-has-disabled/field:opacity-50 after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 group-has-[:focus-visible]/field-label:ring-0 data-disabled:cursor-not-allowed data-disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 aria-invalid:aria-checked:border-primary dark:bg-input/30 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground group-has-[:focus-visible]/field-label:not-data-checked:border-input group-has-[:focus-visible]/field-label:data-checked:border-primary data-indeterminate:border-primary data-indeterminate:bg-primary data-indeterminate:text-primary-foreground dark:data-checked:bg-primary dark:data-indeterminate:bg-primary',
      this.userClass(),
    ),
  );
}
