import { Component, Directive, ElementRef, computed, inject, input } from '@angular/core';
import {
  Radio as RadioPrimitive,
  RadioGroup as RadioGroupPrimitive,
  RadioIndicator as RadioIndicatorPrimitive,
} from '@ui-sdk/angular/radio';
import type { ClassValue } from 'clsx';
import { FormTouch } from '@/lib/form-touch';
import { override } from '@/lib/utils';

@Directive({
  selector: '[t0RadioGroup]',
  exportAs: 't0RadioGroup',
  hostDirectives: [
    {
      directive: RadioGroupPrimitive,
      inputs: [
        'value',
        'defaultValue',
        'disabled',
        'readOnly',
        'required',
        'name',
        'form',
        'loop',
        'controller',
        'debug',
      ],
      outputs: ['valueChange', 'beforeValueChange'],
    },
    { directive: FormTouch, outputs: ['touch'] },
  ],
  host: { '[class]': 'classes()', '(focusout)': 'touchWhenFocusLeaves($event)' },
})
export class RadioGroup {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(RadioGroupPrimitive).state;

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly touch = inject(FormTouch).touch;

  protected readonly classes = computed(() => override('grid w-full gap-2', this.userClass()));

  // The group itself never has focus, so FormTouch's blur never fires on it. The field is
  // touched when focus leaves the group, not when it moves from one radio to the next.
  protected touchWhenFocusLeaves(event: FocusEvent) {
    if (!(event.relatedTarget instanceof Node && this.host.contains(event.relatedTarget))) this.touch.emit();
  }
}

@Component({
  selector: 'button[t0Radio]',
  exportAs: 't0Radio',
  imports: [RadioIndicatorPrimitive],
  hostDirectives: [{ directive: RadioPrimitive, inputs: ['value', 'disabled'] }],
  host: { '[class]': 'classes()' },
  template: `<span uiRadioIndicator [class]="indicatorClasses"><span [class]="dotClasses"></span></span>`,
})
export class Radio {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(RadioPrimitive).state;

  protected readonly classes = computed(() =>
    override(
      'group/radio-group-item peer relative flex aspect-square size-4 shrink-0 rounded-full border border-input outline-none after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 group-has-[:focus-visible]/field-label:ring-0 data-disabled:cursor-not-allowed data-disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 aria-invalid:aria-checked:border-primary dark:bg-input/30 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground group-has-[:focus-visible]/field-label:not-data-checked:border-input group-has-[:focus-visible]/field-label:data-checked:border-primary dark:data-checked:bg-primary',
      this.userClass(),
    ),
  );

  protected readonly indicatorClasses = 'flex size-4 items-center justify-center';

  protected readonly dotClasses =
    'absolute top-1/2 start-1/2 size-2 -translate-x-1/2 rtl:translate-x-1/2 -translate-y-1/2 rounded-full bg-primary-foreground';
}
