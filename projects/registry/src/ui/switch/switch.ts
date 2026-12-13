import { Component, computed, inject, input } from '@angular/core';
import {
  Switch as SwitchPrimitive,
  SwitchThumb as SwitchThumbPrimitive,
} from '@ui-sdk/angular/switch';
import type { ClassValue } from 'clsx';
import { FormTouch } from '@/lib/form-touch';
import { cn, override } from '@/lib/utils';

export type SwitchSize = 'default' | 'sm';

@Component({
  selector: 'button[t0Switch]',
  exportAs: 't0Switch',
  imports: [SwitchThumbPrimitive],
  hostDirectives: [
    {
      directive: SwitchPrimitive,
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
        'debug',
      ],
      outputs: ['checkedChange', 'beforeCheckedChange'],
    },
    { directive: FormTouch, outputs: ['touch'] },
  ],
  host: { '[class]': 'classes()', '[attr.data-size]': 'size()' },
  template: `<span uiSwitchThumb [class]="thumbClasses"></span>`,
})
export class Switch {
  readonly size = input<SwitchSize>('default');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(SwitchPrimitive).state;

  protected readonly classes = computed(() =>
    override(
      cn(
        'cn-switch peer group/switch relative inline-flex items-center transition-colors duration-motion-effects ease-motion-effects outline-none after:absolute after:-inset-x-3 after:-inset-y-2 data-disabled:cursor-not-allowed data-disabled:opacity-50',
        this.size() === 'sm' ? 'h-3.5 w-6' : 'h-[18.4px] w-8',
      ),
      this.userClass(),
    ),
  );

  protected readonly thumbClasses =
    'cn-switch-thumb pointer-events-none block ring-0 transition-transform duration-motion-spatial ease-motion-spatial';
}
