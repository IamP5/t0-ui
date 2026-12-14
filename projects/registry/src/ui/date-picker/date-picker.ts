import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  Injector,
  TemplateRef,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  forwardRef,
  inject,
  input,
  numberAttribute,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { LucideCalendar, LucideChevronLeft, LucideChevronRight, LucideX } from '@lucide/angular';
import {
  CalendarNext as CalendarNextPrimitive,
  CalendarPrevious as CalendarPreviousPrimitive,
  DatePicker as DatePickerPrimitive,
  DatePickerClear as DatePickerClearPrimitive,
  DatePickerContent as DatePickerContentPrimitive,
  DatePickerHint as DatePickerHintPrimitive,
  DatePickerInput as DatePickerInputPrimitive,
  DatePickerPreset as DatePickerPresetPrimitive,
  DatePickerTrigger as DatePickerTriggerPrimitive,
  type CalendarGridCell,
  type DatePickerDismissReason,
  type DatePickerMonthChange,
  type DatePickerOpenChange,
  type DatePickerOptions,
  type DatePickerValue,
  type DatePickerValueChange,
} from '@ui-sdk/angular/date-picker';
import type { ClassValue } from 'clsx';
import { buttonVariants } from '@/components/ui/button/button';
import { CalendarGrid, type CalendarCaptionLayout } from '@/components/ui/calendar/calendar';
import { inputClasses } from '@/components/ui/input/input';
import { InputGroup, inputGroupButtonVariants } from '@/components/ui/input-group/input-group';
import { FormTouch } from '@/lib/form-touch';
import { POPUP_CONTENT, PopupLazy } from '@/lib/popup';
import { cn, override } from '@/lib/utils';

export { createDatePickerController, type DatePickerValue } from '@ui-sdk/angular/date-picker';

// An input that is not set stays `undefined`, so the ui-sdk input keeps its own default.
const optionalBoolean = (value: unknown) => (value === undefined ? undefined : booleanAttribute(value));
const optionalNumber = (value: unknown) => (value === undefined ? undefined : numberAttribute(value));
const bound = (value: DatePickerValue | undefined) => (typeof value === 'string' ? value : undefined);

// Trade-off: the ui-sdk root is a component, which Angular cannot compose as a host directive. It
// renders one element below this part and takes the classes. The parts are written in an
// `<ng-template>` that is rendered inside it, because projected content would not find the root
// through injection.
@Component({
  selector: '[t0DatePicker]',
  exportAs: 't0DatePicker',
  imports: [DatePickerPrimitive, NgTemplateOutlet],
  hostDirectives: [{ directive: FormTouch, outputs: ['touch'] }],
  host: { '[class]': 'hostClasses', '(focusin)': 'enter()', '(focusout)': 'leave($event)' },
  template: `
    <div
      uiDatePicker
      [class]="classes()"
      [mode]="mode()"
      [value]="value()"
      [defaultValue]="defaultValue()"
      [month]="month()"
      [defaultMonth]="defaultMonth()"
      [open]="open()"
      [defaultOpen]="defaultOpen()"
      [closeOnSelect]="closeOnSelect()"
      [dismissible]="dismissible()"
      [presentation]="presentation()"
      [container]="container()"
      [min]="min()"
      [max]="max()"
      [unavailable]="unavailable()"
      [disabled]="disabled()"
      [readOnly]="readOnly()"
      [required]="required()"
      [name]="name()"
      [startName]="startName()"
      [endName]="endName()"
      [form]="form()"
      [months]="months()"
      [pageBy]="pageBy()"
      [locale]="locale()"
      [weekStartsOn]="weekStartsOn()"
      [weekdayFormat]="weekdayFormat()"
      [monthFormat]="monthFormat()"
      [fixedWeeks]="fixedWeeks()"
      [showOutsideDays]="showOutsideDays()"
      [today]="today()"
      [timeZone]="timeZone()"
      [minDays]="minDays()"
      [maxDays]="maxDays()"
      [allowUnavailable]="allowUnavailable()"
      [controller]="controller()"
      [debug]="debug()"
      (valueChange)="valueChange.emit($event)"
      (beforeValueChange)="beforeValueChange.emit($event)"
      (monthChange)="monthChange.emit($event)"
      (beforeMonthChange)="beforeMonthChange.emit($event)"
      (openChange)="openChange.emit($event)"
      (beforeOpenChange)="beforeOpenChange.emit($event)"
      (openChangeComplete)="openChangeComplete.emit($event)"
      (dismissAttempt)="dismissAttempt.emit($event)"
    >
      <ng-container [ngTemplateOutlet]="parts()" [ngTemplateOutletInjector]="rootInjector()" />
    </div>
  `,
})
// As on the ui-sdk root, the type of the value follows what is bound, so a signal of `string | null`
// binds with `[(value)]` to a picker of one date.
export class DatePicker<Value extends DatePickerValue = any> {
  readonly mode = input<DatePickerOptions['mode']>();
  readonly value = input<Value | undefined>();
  readonly defaultValue = input<Value | undefined>();
  readonly month = input<DatePickerOptions['month']>();
  readonly defaultMonth = input<DatePickerOptions['defaultMonth']>();
  readonly open = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
  readonly defaultOpen = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
  readonly closeOnSelect = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
  readonly dismissible = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
  readonly presentation = input<DatePickerOptions['presentation']>();
  readonly container = input<DocumentFragment | Element | null>();
  // `[formField]` gives `min` and `max` the type of the value, which is a pair in range mode.
  readonly min = input<DatePickerOptions['min'], DatePickerValue | undefined>(undefined, { transform: bound });
  readonly max = input<DatePickerOptions['max'], DatePickerValue | undefined>(undefined, { transform: bound });
  readonly unavailable = input<DatePickerOptions['unavailable']>();
  readonly disabled = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
  readonly readOnly = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
  readonly required = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
  readonly name = input<DatePickerOptions['name']>();
  readonly startName = input<DatePickerOptions['startName']>();
  readonly endName = input<DatePickerOptions['endName']>();
  readonly form = input<DatePickerOptions['form']>();
  readonly months = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
  readonly pageBy = input<DatePickerOptions['pageBy']>();
  readonly locale = input<DatePickerOptions['locale']>();
  readonly weekStartsOn = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
  readonly weekdayFormat = input<DatePickerOptions['weekdayFormat']>();
  readonly monthFormat = input<DatePickerOptions['monthFormat']>();
  readonly fixedWeeks = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
  readonly showOutsideDays = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
  readonly today = input<DatePickerOptions['today']>();
  readonly timeZone = input<DatePickerOptions['timeZone']>();
  readonly minDays = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
  readonly maxDays = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
  readonly allowUnavailable = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
  readonly controller = input<DatePickerOptions['controller']>();
  readonly debug = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly valueChange = output<Value>();
  readonly beforeValueChange = output<DatePickerValueChange<Value>>();
  readonly monthChange = output<string>();
  readonly beforeMonthChange = output<DatePickerMonthChange>();
  readonly openChange = output<boolean>();
  readonly beforeOpenChange = output<DatePickerOpenChange>();
  readonly openChangeComplete = output<boolean>();
  readonly dismissAttempt = output<{ readonly reason: DatePickerDismissReason; readonly event?: Event | undefined }>();

  private readonly primitive = viewChild(DatePickerPrimitive);
  // A validator of a form can read it before the ui-sdk root below is drawn.
  readonly state = computed(
    () =>
      this.primitive()?.state() ?? {
        value: this.value() ?? this.defaultValue() ?? null,
        mode: this.mode() ?? 'single',
        open: false,
        disabled: !!this.disabled(),
        readOnly: !!this.readOnly(),
        invalid: false,
      },
  );
  // The parts are rendered with the injector of the ui-sdk root, so they find it.
  protected readonly rootInjector = viewChild.required(DatePickerPrimitive, { read: Injector });
  protected readonly parts = contentChild.required(TemplateRef);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly touch = inject(FormTouch).touch;

  // The ui-sdk root one element below draws the box, so this part draws none.
  protected readonly hostClasses = 'contents!';
  protected readonly classes = computed(() => override('flex w-full min-w-0 flex-col gap-2', this.userClass()));

  /** The content, which `container` can put outside this element. */
  private content: HTMLElement | undefined;
  private entered = false;
  private frame: number | undefined;

  constructor() {
    // Focus that left while the calendar was open has left the picker when it closes.
    effect(() => {
      if (!this.state().open) this.look();
    });
    inject(DestroyRef).onDestroy(() => this.frame !== undefined && cancelAnimationFrame(this.frame));
  }

  /** @internal The content tells the picker where it is. */
  hold(content: HTMLElement) {
    this.content = content;
  }

  /** @internal */
  enter() {
    this.entered = true;
  }

  // The root never has focus, so FormTouch's blur never fires on it. A day that the calendar draws again
  // takes focus with it for a moment, and Safari gives none to a button, so an event that names no new
  // place says nothing yet.
  /** @internal */
  leave({ relatedTarget }: FocusEvent) {
    if (relatedTarget instanceof Node && !this.holds(relatedTarget)) this.left();
    else this.look();
  }

  private holds(node: Node | null) {
    return !!node && (this.host.contains(node) || !!this.content?.contains(node));
  }

  private look() {
    if (!this.entered || this.frame !== undefined) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = undefined;
      if (!this.holds(this.host.ownerDocument.activeElement)) this.left();
    });
  }

  private left() {
    if (!this.entered || this.state().open) return;
    this.entered = false;
    this.touch.emit();
  }

  /** Signal Forms calls it on `reset()` of the field. A text that is no date goes with the rest. */
  reset() {
    const api = this.primitive()?.handle.api;
    api?.internal.pickValue(api.getValue(), 'reset');
  }
}

/** Whether an input group draws the box of this input. A group around the popup that the input is in does not. */
function injectGrouped() {
  const grouped = signal(!!inject(InputGroup, { optional: true }));
  if (grouped() && inject(POPUP_CONTENT, { optional: true })) {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender({
      read: () => grouped.set(!!host.closest('[data-slot="input-group"], [popover], dialog')?.matches('[data-slot="input-group"]')),
    });
  }
  return grouped;
}

@Directive({
  selector: 'input[t0DatePickerInput]',
  exportAs: 't0DatePickerInput',
  hostDirectives: [{ directive: DatePickerInputPrimitive, inputs: ['end'] }],
  host: { '[class]': 'grouped() ? groupedClasses() : classes()' },
})
export class DatePickerInput {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(DatePickerInputPrimitive).state;

  protected readonly grouped = injectGrouped();

  protected readonly classes = computed(() => override(cn(inputClasses, 'tabular-nums'), this.userClass()));
  protected readonly groupedClasses = computed(() =>
    override(cn(inputClasses, 'cn-input-group-input flex-1 tabular-nums'), this.userClass()),
  );
}

// ui-sdk names the button "Choose date" and the date chosen. Write an `aria-label` on it to
// replace the name.
@Component({
  selector: 'button[t0DatePickerTrigger]',
  exportAs: 't0DatePickerTrigger',
  imports: [LucideCalendar],
  hostDirectives: [DatePickerTriggerPrimitive],
  host: { '[class]': 'classes()', '[attr.data-empty]': "empty() ? '' : null" },
  template: `<ng-content><svg lucideCalendar /></ng-content>`,
})
export class DatePickerTrigger {
  /** `ghost` is an icon button that fits in an input group. `outline` is a button that shows the date, with no input beside it. */
  readonly variant = input<'ghost' | 'outline'>('ghost');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(DatePickerTriggerPrimitive).state;

  private readonly root = inject(DatePickerPrimitive).state;
  /** The text of a button that shows no date yet is a placeholder. The color is one that reads on the hover fill of every style. */
  protected readonly empty = computed(() => this.variant() === 'outline' && this.root().value === null);

  protected readonly classes = computed(() =>
    override(
      this.variant() === 'outline'
        ? cn(buttonVariants({ variant: 'outline', size: 'default' }), 'justify-between font-normal data-empty:text-[color:color-mix(in_oklab,var(--muted-foreground),var(--foreground)_20%)]')
        : cn(buttonVariants({ variant: 'ghost', size: 'default' }), inputGroupButtonVariants({ size: 'icon-xs' })),
      this.userClass(),
    ),
  );
}

// With nothing to clear the button keeps its place, so the text beside it does not move. Text that is no
// date is something to clear, and ui-sdk counts only a date. ui-sdk sets `disabled` on it and on a
// preset, and no `data-disabled`.
@Component({
  selector: 'button[t0DatePickerClear]',
  exportAs: 't0DatePickerClear',
  imports: [LucideX],
  hostDirectives: [DatePickerClearPrimitive],
  host: { 'aria-label': 'Clear date', '[class]': 'classes()', '[attr.data-invalid]': "root().invalid ? '' : null" },
  template: `<ng-content><svg lucideX /></ng-content>`,
})
export class DatePickerClear {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(DatePickerClearPrimitive).state;
  protected readonly root = inject(DatePickerPrimitive).state;

  protected readonly classes = computed(() =>
    override(
      cn(
        buttonVariants({ variant: 'ghost', size: 'default' }),
        inputGroupButtonVariants({ size: 'icon-xs' }),
        'data-empty:not-data-invalid:invisible data-empty:not-data-invalid:opacity-0 disabled:pointer-events-none disabled:opacity-50',
      ),
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0DatePickerHint]',
  exportAs: 't0DatePickerHint',
  hostDirectives: [DatePickerHintPrimitive],
  host: { '[class]': 'classes()' },
})
export class DatePickerHint {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(DatePickerHintPrimitive).state;

  protected readonly classes = computed(() =>
    override('cn-field-description leading-normal font-normal', this.userClass()),
  );
}

@Component({
  selector: '[t0DatePickerContent]',
  exportAs: 't0DatePickerContent',
  imports: [CalendarGrid, CalendarNextPrimitive, CalendarPreviousPrimitive, LucideChevronLeft, LucideChevronRight, PopupLazy],
  providers: [{ provide: POPUP_CONTENT, useExisting: forwardRef(() => DatePickerContent) }],
  hostDirectives: [
    {
      directive: DatePickerContentPrimitive,
      inputs: [
        'side',
        'align',
        'sideOffset',
        'alignOffset',
        'collisionPadding',
        'arrowPadding',
        'anchor',
        'finalFocus',
        'keepMounted',
        'container',
      ],
    },
  ],
  host: { '[attr.align]': 'null', '[class]': 'classes()', '(focusin)': 'picker.enter()', '(focusout)': 'picker.leave($event)' },
  template: `
    <ng-container *t0PopupLazy>
      <div [class]="calendarClasses">
        <div [class]="navClasses">
          <button uiCalendarPrevious [class]="stepClasses"><svg lucideChevronLeft class="size-4 rtl:rotate-180" /></button>
          <button uiCalendarNext [class]="stepClasses"><svg lucideChevronRight class="size-4 rtl:rotate-180" /></button>
        </div>
        @for (offset of offsets(); track offset) {
          <div
            t0CalendarGrid
            [offset]="offset"
            [months]="offsets().length"
            [captionLayout]="captionLayout()"
            [shortWeekdays]="shortWeekdays()"
            [day]="day()"
          ></div>
        }
      </div>
    </ng-container>
    <div [class]="presetsClasses"><ng-content select="[t0DatePickerPreset]" /></div>
    <ng-content />
  `,
})
export class DatePickerContent {
  /** Whether the month is a heading, or a month and a year to choose from. */
  readonly captionLayout = input<CalendarCaptionLayout>('label');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(DatePickerContentPrimitive).state;

  protected readonly picker = inject(DatePicker);

  /** An `<ng-template #day let-cell>` in the content draws each day in place of the default cell. */
  protected readonly day = contentChild<string, TemplateRef<{ $implicit: CalendarGridCell }>>('day', { read: TemplateRef });

  protected readonly offsets = computed(() =>
    Array.from({ length: Math.max(1, Math.floor(this.picker.months() ?? 1)) }, (_, offset) => offset),
  );
  protected readonly shortWeekdays = computed(() => this.picker.weekdayFormat() === undefined);

  protected readonly classes = computed(() =>
    override(
      cn(
        'cn-popover-content origin-(--transform-origin) outline-hidden',
        'max-h-(--available-height) w-auto gap-0 overflow-y-auto p-0',
        // A sheet slides up from the bottom of the screen, which ui-sdk does. So it has no other movement.
        'data-[presentation=sheet]:rounded-b-none data-[presentation=sheet]:[--motion-slide-distance:0px] data-[presentation=sheet]:[--motion-zoom-from:1]',
      ),
      this.userClass(),
    ),
  );
  protected readonly calendarClasses = 'cn-calendar group/calendar relative mx-auto flex w-fit flex-col gap-4 md:flex-row';
  protected readonly navClasses = 'absolute inset-x-0 top-0 flex w-full items-center justify-between gap-1 p-[inherit]';
  protected readonly stepClasses = cn(
    buttonVariants({ variant: 'ghost' }),
    'z-10 size-(--cell-size) p-0 select-none data-disabled:opacity-50',
  );
  // The chips wrap at the width of the calendar, so they never make the popup wider than it. In a sheet
  // the calendar is in the middle of the screen, and so are they.
  protected readonly presetsClasses =
    'cn-date-picker-presets flex w-0 min-w-full flex-wrap gap-1.5 border-t empty:hidden in-data-[presentation=sheet]:justify-center';

  constructor() {
    this.picker.hold(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement);
  }
}

// A button has its text in the middle of its height as a block too, and only a block cuts a long one with dots.
@Directive({
  selector: 'button[t0DatePickerPreset]',
  exportAs: 't0DatePickerPreset',
  hostDirectives: [{ directive: DatePickerPresetPrimitive, inputs: ['value'] }],
  host: { '[class]': 'classes()' },
})
export class DatePickerPreset {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(DatePickerPresetPrimitive).state;

  protected readonly classes = computed(() =>
    override(
      'cn-chip block w-fit max-w-full truncate outline-none motion-press select-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 data-selected:bg-secondary data-selected:text-secondary-foreground data-selected:hover:bg-secondary/80 [&_svg]:pointer-events-none [&_svg]:inline',
      this.userClass(),
    ),
  );
}
