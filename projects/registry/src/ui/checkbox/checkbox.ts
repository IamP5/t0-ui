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
    <span uiCheckboxIndicator class="cn-checkbox-indicator grid place-content-center text-current transition-none">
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
      'cn-checkbox peer relative shrink-0 duration-motion-effects ease-motion-effects outline-none after:absolute after:-inset-x-3 after:-inset-y-2 data-disabled:cursor-not-allowed data-disabled:opacity-50 data-indeterminate:border-primary data-indeterminate:bg-primary data-indeterminate:text-primary-foreground dark:data-indeterminate:bg-primary',
      this.userClass(),
    ),
  );
}
