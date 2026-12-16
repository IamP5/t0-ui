import { Component, DestroyRef, Directive, ElementRef, computed, inject, input } from '@angular/core';
import { LucideMinus, LucideMoveHorizontal, LucidePlus } from '@lucide/angular';
import {
  NumberInput as NumberInputPrimitive,
  NumberInputControl as NumberInputControlPrimitive,
  NumberInputDecrement as NumberInputDecrementPrimitive,
  NumberInputGroup as NumberInputGroupPrimitive,
  NumberInputIncrement as NumberInputIncrementPrimitive,
  NumberInputScrubArea as NumberInputScrubAreaPrimitive,
  NumberInputScrubAreaCursor as NumberInputScrubAreaCursorPrimitive,
} from '@ui-sdk/angular/number-input';
import type { ClassValue } from 'clsx';
import { buttonVariants } from '@/components/ui/button/button';
import { inputClasses } from '@/components/ui/input/input';
import { inputGroupButtonVariants } from '@/components/ui/input-group/input-group';
import { FormTouch } from '@/lib/form-touch';
import { keepLockedDrag } from '@/lib/pointer-lock';
import { cn, override } from '@/lib/utils';

@Directive({
  selector: '[t0NumberInput]',
  exportAs: 't0NumberInput',
  hostDirectives: [
    {
      directive: NumberInputPrimitive,
      inputs: [
        'value',
        'defaultValue',
        'min',
        'max',
        'step',
        'largeStep',
        'smallStep',
        'format',
        'locale',
        'wheel',
        'disabled',
        'readOnly',
        'required',
        'name',
        'form',
        'controller',
        'debug',
      ],
      outputs: ['valueChange', 'beforeValueChange', 'valueCommit'],
    },
    { directive: FormTouch, outputs: ['touch'] },
  ],
  host: { '[class]': 'classes()', '(focusout)': 'touchWhenFocusLeaves($event)' },
})
export class NumberInput {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(NumberInputPrimitive).state;

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly touch = inject(FormTouch).touch;

  // A label in a scrub area sits as far from the field as a label of the field around it would.
  protected readonly classes = computed(() =>
    override('flex w-full min-w-0 flex-col gap-2 [[data-slot=field]>&]:gap-[inherit]', this.userClass()),
  );

  // The root never has focus, so FormTouch's blur never fires on it.
  protected touchWhenFocusLeaves(event: FocusEvent) {
    if (!(event.relatedTarget instanceof Node && this.host.contains(event.relatedTarget))) this.touch.emit();
  }
}

// The look of an input group, with a name of its own: a step button is disabled at its bound, and in
// some styles an input group fades as a whole when anything in it is disabled.
@Directive({
  selector: '[t0NumberInputGroup]',
  exportAs: 't0NumberInputGroup',
  hostDirectives: [NumberInputGroupPrimitive],
  host: { '[class]': 'classes()' },
})
export class NumberInputGroup {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(NumberInputGroupPrimitive).state;

  protected readonly classes = computed(() =>
    override(
      'cn-number-input-group group/input-group relative flex w-full min-w-0 items-center duration-motion-effects ease-motion-effects outline-none',
      this.userClass(),
    ),
  );
}

// Between two step buttons the number is centered. With both buttons after it, it stays at the start.
@Directive({
  selector: 'input[t0NumberInputControl]',
  exportAs: 't0NumberInputControl',
  hostDirectives: [NumberInputControlPrimitive],
  host: { '[class]': 'classes()' },
})
export class NumberInputControl {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(NumberInputControlPrimitive).state;

  protected readonly classes = computed(() =>
    override(
      cn(inputClasses, 'cn-input-group-input flex-1 tabular-nums [[data-slot=number-input-decrement]~&]:text-center'),
      this.userClass(),
    ),
  );
}

const stepClasses = cn(
  buttonVariants({ variant: 'ghost', size: 'default' }),
  inputGroupButtonVariants({ size: 'icon-xs' }),
  'cn-number-input-step',
);

// Both step buttons have a name in English. Write an `aria-label` on the button to replace it.
@Component({
  selector: 'button[t0NumberInputDecrement]',
  exportAs: 't0NumberInputDecrement',
  imports: [LucideMinus],
  hostDirectives: [{ directive: NumberInputDecrementPrimitive, inputs: ['disabled'] }],
  host: { 'aria-label': 'Decrease', '[class]': 'classes()' },
  template: `<ng-content><svg lucideMinus /></ng-content>`,
})
export class NumberInputDecrement {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(NumberInputDecrementPrimitive).state;

  protected readonly classes = computed(() => override(stepClasses, this.userClass()));
}

@Component({
  selector: 'button[t0NumberInputIncrement]',
  exportAs: 't0NumberInputIncrement',
  imports: [LucidePlus],
  hostDirectives: [{ directive: NumberInputIncrementPrimitive, inputs: ['disabled'] }],
  host: { 'aria-label': 'Increase', '[class]': 'classes()' },
  template: `<ng-content><svg lucidePlus /></ng-content>`,
})
export class NumberInputIncrement {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(NumberInputIncrementPrimitive).state;

  protected readonly classes = computed(() => override(stepClasses, this.userClass()));
}

// Chromium gives the press of a finger to the nearest element that takes a click, when the element
// under the finger takes none. For a letter in the group that is the control, so the page scrolls and
// the drag never starts. The click listener makes the area an element that takes a click. A drag that
// locks the mouse keeps going where the browser moves the locked mouse itself (`keepLockedDrag`).
@Directive({
  selector: '[t0NumberInputScrubArea]',
  exportAs: 't0NumberInputScrubArea',
  hostDirectives: [
    { directive: NumberInputScrubAreaPrimitive, inputs: ['orientation', 'pixelsPerStep', 'controller'] },
  ],
  host: { '[class]': 'classes()', '(click)': 'keepTouch()' },
})
export class NumberInputScrubArea {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(NumberInputScrubAreaPrimitive).state;

  constructor() {
    inject(DestroyRef).onDestroy(keepLockedDrag(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement));
  }

  protected keepTouch(): void {}

  protected readonly classes = computed(() =>
    override(
      'inline-flex w-fit cursor-ew-resize items-center self-start data-disabled:cursor-not-allowed data-readonly:cursor-default data-[orientation=vertical]:not-data-disabled:not-data-readonly:cursor-ns-resize',
      this.userClass(),
    ),
  );
}

// ui-sdk shows it only while the browser hides the mouse cursor, and moves it with an inline style.
@Component({
  selector: '[t0NumberInputScrubAreaCursor]',
  exportAs: 't0NumberInputScrubAreaCursor',
  imports: [LucideMoveHorizontal],
  hostDirectives: [NumberInputScrubAreaCursorPrimitive],
  host: { '[class]': 'classes()' },
  template: `<ng-content><svg lucideMoveHorizontal /></ng-content>`,
})
export class NumberInputScrubAreaCursor {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(NumberInputScrubAreaCursorPrimitive).state;

  protected readonly classes = computed(() =>
    override("pointer-events-none z-50 -m-2 text-foreground [&_svg:not([class*='size-'])]:size-4", this.userClass()),
  );
}
