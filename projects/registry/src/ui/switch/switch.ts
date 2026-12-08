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
        'peer group/switch relative inline-flex shrink-0 items-center rounded-full border border-transparent transition-colors duration-motion-effects ease-motion-effects outline-none after:absolute after:-inset-x-3 after:-inset-y-2 group-has-[:focus-visible]/field-label:border-transparent group-has-[:focus-visible]/field-label:ring-0 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 data-checked:bg-primary data-unchecked:bg-input dark:data-unchecked:bg-input/80 data-disabled:cursor-not-allowed data-disabled:opacity-50',
        this.size() === 'sm' ? 'h-3.5 w-6' : 'h-[18.4px] w-8',
      ),
      this.userClass(),
    ),
  );

  protected readonly thumbClasses =
    'pointer-events-none block rounded-full bg-background ring-0 transition-transform duration-motion-spatial ease-motion-spatial group-data-[size=default]/switch:size-4 group-data-[size=sm]/switch:size-3 group-data-[size=default]/switch:data-checked:translate-x-[calc(100%-2px)] group-data-[size=sm]/switch:data-checked:translate-x-[calc(100%-2px)] rtl:group-data-[size=default]/switch:data-checked:-translate-x-[calc(100%-2px)] rtl:group-data-[size=sm]/switch:data-checked:-translate-x-[calc(100%-2px)] group-data-[size=default]/switch:data-unchecked:translate-x-0 rtl:group-data-[size=default]/switch:data-unchecked:-translate-x-0 group-data-[size=sm]/switch:data-unchecked:translate-x-0 rtl:group-data-[size=sm]/switch:data-unchecked:-translate-x-0 dark:data-checked:bg-primary-foreground dark:data-unchecked:bg-foreground';
}
