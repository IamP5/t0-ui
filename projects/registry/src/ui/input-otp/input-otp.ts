import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  Directive,
  ElementRef,
  Injector,
  TemplateRef,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  input,
  numberAttribute,
  output,
  viewChild,
} from '@angular/core';
import { LucideMinus } from '@lucide/angular';
import {
  OTPInput as OTPInputPrimitive,
  OTPInputGroup as OTPInputGroupPrimitive,
  OTPInputSeparator as OTPInputSeparatorPrimitive,
  OTPInputSlot as OTPInputSlotPrimitive,
  type OTPInputOptions,
  type OTPInputValueChange,
  type OTPInputValueCommit,
} from '@ui-sdk/angular/otp-input';
import type { ClassValue } from 'clsx';
import { FormTouch } from '@/lib/form-touch';
import { override } from '@/lib/utils';

// An input that is not set stays `undefined`, so the ui-sdk input keeps its own default.
const optionalBoolean = (value: unknown) => (value === undefined ? undefined : booleanAttribute(value));
const optionalNumber = (value: unknown) => (value === undefined ? undefined : numberAttribute(value));

// `[formField]` binds the patterns of its schema to `pattern` as an array. Each is a rule for the
// whole code, and the ui-sdk input takes a rule for one character, so an array sets none.
const characterPattern = (value: OTPInputOptions['pattern'] | readonly RegExp[]): OTPInputOptions['pattern'] =>
  typeof value === 'string' || value instanceof RegExp ? value : undefined;

// Trade-off: the ui-sdk root is a component, which Angular cannot compose as a host directive.
// It renders inside this part, and the slots are written in an `<ng-template>` that is rendered
// inside it, because projected content would not find the root through injection.
@Component({
  selector: '[t0OTPInput]',
  exportAs: 't0OTPInput',
  imports: [NgTemplateOutlet, OTPInputPrimitive],
  hostDirectives: [{ directive: FormTouch, outputs: ['touch'] }],
  // Focus is on the input the ui-sdk root renders, and `blur` does not bubble to the host.
  host: { '[class]': 'classes()', '(focusout)': 'touch.emit()', '(animationend)': 'endShake($event)' },
  template: `
    <div
      uiOTPInput
      [class]="rootClasses"
      [aria-label]="ariaLabel()"
      [aria-labelledby]="ariaLabelledby()"
      [aria-describedby]="ariaDescribedby()"
      [value]="value()"
      [defaultValue]="defaultValue()"
      [maxLength]="maxLength()"
      [pattern]="pattern()"
      [inputMode]="inputMode()"
      [textAlign]="textAlign()"
      [autoComplete]="autoComplete()"
      [disabled]="disabled()"
      [readOnly]="readOnly()"
      [required]="required()"
      [name]="name()"
      [form]="form()"
      [controller]="controller()"
      [debug]="debug()"
      (valueChange)="valueChange.emit($event)"
      (beforeValueChange)="beforeValueChange.emit($event)"
      (valueCommit)="valueCommit.emit($event)"
    >
      <ng-container [ngTemplateOutlet]="slots() ?? null" [ngTemplateOutletInjector]="rootInjector()" />
    </div>
  `,
})
export class OTPInput {
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });
  readonly ariaLabelledby = input<string | undefined>(undefined, { alias: 'aria-labelledby' });
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' });
  readonly value = input<OTPInputOptions['value']>();
  readonly defaultValue = input<OTPInputOptions['defaultValue']>();
  readonly maxLength = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
  readonly pattern = input<OTPInputOptions['pattern'], OTPInputOptions['pattern'] | readonly RegExp[]>(undefined, {
    transform: characterPattern,
  });
  readonly inputMode = input<OTPInputOptions['inputMode']>();
  readonly textAlign = input<OTPInputOptions['textAlign']>();
  readonly autoComplete = input<OTPInputOptions['autoComplete']>();
  readonly disabled = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
  readonly readOnly = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
  readonly required = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
  readonly name = input<OTPInputOptions['name']>();
  readonly form = input<OTPInputOptions['form']>();
  readonly controller = input<OTPInputOptions['controller']>();
  readonly debug = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
  /** Shakes the slots once each time it changes to `true` or to another number than 0. */
  readonly shake = input<boolean | number>(false);
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly valueChange = output<string>();
  readonly beforeValueChange = output<OTPInputValueChange>();
  readonly valueCommit = output<OTPInputValueCommit>();

  private readonly primitive = viewChild.required(OTPInputPrimitive);
  readonly state = computed(() => this.primitive().state());
  // The slots are rendered with the injector of the ui-sdk root, so they find it.
  protected readonly rootInjector = viewChild.required(OTPInputPrimitive, { read: Injector });

  protected readonly touch = inject(FormTouch).touch;
  protected readonly slots = contentChild(TemplateRef);

  // The ui-sdk root sets `data-disabled` on itself, one element below the host.
  protected readonly classes = computed(() =>
    override(
      'cn-input-otp relative flex items-center data-shake:motion-shake has-disabled:opacity-50 has-data-disabled:cursor-not-allowed has-data-disabled:opacity-50',
      this.userClass(),
    ),
  );

  // The host draws the box. The ui-sdk root's input is placed against the host.
  protected readonly rootClasses = 'contents';

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    let last: boolean | number | undefined;
    effect(() => {
      const shake = this.shake();
      const first = last === undefined;
      last = shake;
      if (first || !shake) return;
      // Reading the layout in between starts a shake again that is still running.
      this.#host.removeAttribute('data-shake');
      void this.#host.offsetWidth;
      this.#host.setAttribute('data-shake', '');
    });
  }

  protected endShake(event: AnimationEvent): void {
    if (event.animationName === 'motion-shake') this.#host.removeAttribute('data-shake');
  }
}

@Directive({
  selector: '[t0OTPInputGroup]',
  exportAs: 't0OTPInputGroup',
  hostDirectives: [OTPInputGroupPrimitive],
  host: { '[class]': 'classes()' },
})
export class OTPInputGroup {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(OTPInputGroupPrimitive).state;

  protected readonly classes = computed(() =>
    override(
      'cn-input-otp-group flex items-center',
      this.userClass(),
    ),
  );
}

@Component({
  selector: '[t0OTPInputSlot]',
  exportAs: 't0OTPInputSlot',
  hostDirectives: [{ directive: OTPInputSlotPrimitive, inputs: ['index'] }],
  host: { '[class]': 'classes()' },
  template: `@for (character of characters(); track character) {<span [class.motion-pop]="character.typed">{{ character.text }}</span>}@if (state().hasFakeCaret) {<div [class]="caretClasses"><div [class]="caretLineClasses"></div></div>}`,
})
export class OTPInputSlot {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(OTPInputSlotPrimitive).state;

  protected readonly classes = computed(() =>
    override(
      'cn-input-otp-slot relative flex items-center justify-center duration-motion-effects ease-motion-effects data-active:z-10',
      this.userClass(),
    ),
  );

  #drawn = false;
  readonly #char = computed(() => this.state().char);
  // A new object for each new character, so each gets an element that pops. Those of the first render do not.
  protected readonly characters = computed(() => {
    const text = this.#char();
    return text === null ? [] : [{ text, typed: this.#drawn }];
  });

  constructor() {
    afterNextRender(() => (this.#drawn = true));
  }

  protected readonly caretClasses = 'pointer-events-none absolute inset-0 flex items-center justify-center';

  protected readonly caretLineClasses = 'cn-input-otp-caret-line';
}

@Component({
  selector: '[t0OTPInputSeparator]',
  exportAs: 't0OTPInputSeparator',
  imports: [LucideMinus],
  hostDirectives: [OTPInputSeparatorPrimitive],
  host: { '[class]': 'classes()' },
  template: `<ng-content><svg lucideMinus /></ng-content>`,
})
export class OTPInputSeparator {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(OTPInputSeparatorPrimitive).state;

  protected readonly classes = computed(() => override("cn-input-otp-separator flex items-center", this.userClass()));
}
