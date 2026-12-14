import { Component, computed, inject, input, linkedSignal } from '@angular/core';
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
    <span uiCheckboxIndicator class="cn-checkbox-indicator grid place-content-center text-current motion-presence motion-fade motion-zoom [--motion-zoom-from:var(--motion-scale-pop)] data-starting-style:*:[--motion-wipe-amount:0]">
      @if (dash()) {
        <svg lucideMinus class="motion-wipe" />
      } @else {
        <svg lucideCheck class="motion-wipe" />
      }
    </span>
  `,
})
export class Checkbox {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(CheckboxPrimitive).state;

  // The mark that leaves is the one that was there, so an unchecked box keeps its last one.
  protected readonly dash = linkedSignal<ReturnType<typeof this.state>, boolean>({
    source: this.state,
    computation: ({ checked, indeterminate }, last) => indeterminate || (!checked && (last?.value ?? false)),
  });

  protected readonly classes = computed(() =>
    override(
      'cn-checkbox peer relative shrink-0 duration-motion-effects ease-motion-effects outline-none after:absolute after:-inset-x-3 after:-inset-y-2 data-disabled:cursor-not-allowed data-disabled:opacity-50 data-indeterminate:border-primary data-indeterminate:bg-primary data-indeterminate:text-primary-foreground dark:data-indeterminate:bg-primary',
      this.userClass(),
    ),
  );
}
