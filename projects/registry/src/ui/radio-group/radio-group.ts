import { Component, Directive, ElementRef, computed, inject, input } from '@angular/core';
import {
  Radio as RadioPrimitive,
  RadioGroup as RadioGroupPrimitive,
  RadioIndicator as RadioIndicatorPrimitive,
} from '@ui-sdk/angular/radio';
import type { ClassValue } from 'clsx';
import { FormTouch } from '@/lib/form-touch';
import { Highlight, HighlightIndicator, provideHighlight } from '@/lib/highlight';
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
    Highlight,
  ],
  // A choice card is the label around a radio. A radio with its label beside it has no card.
  providers: [
    provideHighlight({
      itemSelector: 'label:has([data-slot="radio"])',
      stateSelector: ':has([data-slot="radio"][data-checked])',
    }),
  ],
  host: { '[class]': 'classes()', '(focusout)': 'touchWhenFocusLeaves($event)' },
})
export class RadioGroup {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(RadioGroupPrimitive).state;

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly touch = inject(FormTouch).touch;

  protected readonly classes = computed(() => override('cn-radio-group w-full data-highlight:relative data-highlight:isolate', this.userClass()));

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
      'cn-radio-group-item group/radio-group-item peer relative aspect-square shrink-0 border outline-none after:absolute after:-inset-x-3 after:-inset-y-2 data-disabled:cursor-not-allowed data-disabled:opacity-50',
      this.userClass(),
    ),
  );

  // The dot is placed against the indicator while a transform is on it, so the two have the same middle.
  protected readonly indicatorClasses =
    'cn-radio-group-indicator size-full motion-presence motion-fade motion-zoom [--motion-zoom-from:0]';

  protected readonly dotClasses =
    'cn-radio-group-indicator-icon';
}

@Directive({
  selector: '[t0RadioGroupIndicator]',
  exportAs: 't0RadioGroupIndicator',
  hostDirectives: [{ directive: HighlightIndicator, inputs: ['class'] }],
  host: { 'data-slot': 'radio-group-indicator', '[class]': 'classes()' },
})
export class RadioGroupIndicator {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'z-10 border border-primary has-[~[data-highlight-target]_[data-slot=radio][data-disabled]]:opacity-50',
      this.userClass(),
    ),
  );
}
