import { Component, computed, inject, input } from '@angular/core';
import {
  Switch as SwitchPrimitive,
  SwitchThumb as SwitchThumbPrimitive,
} from '@ui-sdk/angular/switch';
import type { ClassValue } from 'clsx';
import { FormTouch } from '@/lib/form-touch';
import { override } from '@/lib/utils';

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
      'cn-switch peer group/switch relative inline-flex items-center transition-colors duration-motion-effects ease-motion-effects outline-none after:absolute after:-inset-x-3 after:-inset-y-2 data-disabled:cursor-not-allowed data-disabled:opacity-50',
      this.userClass(),
    ),
  );

  // A pressed thumb is an eighth of the track longer. A thumb that is on also moves back by that much, twice: once for
  // its own `translate`, which counts in its width, and once to keep the edge it rests against in place.
  protected readonly thumbClasses =
    'cn-switch-thumb pointer-events-none block box-content ring-0 transition-[translate,padding,margin] [transition-duration:calc(var(--motion-duration-spatial)*var(--motion-speed)*var(--motion-movement))] ease-motion-spatial not-data-disabled:not-data-readonly:group-active/switch:pe-[calc(12.5%*var(--motion-intensity)*var(--motion-movement))] not-data-disabled:not-data-readonly:group-active/switch:data-checked:-ms-[calc(25%*var(--motion-intensity)*var(--motion-movement))]';
}
