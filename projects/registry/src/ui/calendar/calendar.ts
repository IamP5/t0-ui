import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  TemplateRef,
  afterRenderEffect,
  booleanAttribute,
  computed,
  contentChild,
  inject,
  input,
  numberAttribute,
  output,
  untracked,
  viewChild,
} from '@angular/core';
import { LucideChevronDown, LucideChevronLeft, LucideChevronRight } from '@lucide/angular';
import {
  Calendar as CalendarPrimitive,
  CalendarDay as CalendarDayPrimitive,
  CalendarGrid as CalendarGridPrimitive,
  CalendarHeading as CalendarHeadingPrimitive,
  CalendarMonthSelect as CalendarMonthSelectPrimitive,
  CalendarNext as CalendarNextPrimitive,
  CalendarPrevious as CalendarPreviousPrimitive,
  CalendarWeekday as CalendarWeekdayPrimitive,
  CalendarWeekdays as CalendarWeekdaysPrimitive,
  CalendarWeeks as CalendarWeeksPrimitive,
  CalendarYearSelect as CalendarYearSelectPrimitive,
  type CalendarAnchorChange,
  type CalendarFocusedChange,
  type CalendarGridCell,
  type CalendarMonthChange,
  type CalendarOptions,
  type CalendarSelectState,
  type CalendarValue,
  type CalendarValueChange,
} from '@ui-sdk/angular/calendar';
import { animateIn } from '@ui-sdk/core';
import type { ClassValue } from 'clsx';
import { buttonVariants, type ButtonVariant } from '@/components/ui/button/button';
import { motionOf } from '@/lib/motion-policy';
import { cn, override } from '@/lib/utils';

export type CalendarCaptionLayout = 'label' | 'dropdown';

// An input that is not set stays `undefined`, so the ui-sdk input keeps its own default.
const optionalBoolean = (value: unknown) => (value === undefined ? undefined : booleanAttribute(value));
const optionalNumber = (value: unknown) => (value === undefined ? undefined : numberAttribute(value));

/** Two changes of the month closer than this, in milliseconds, are a key held down or a fast hand. */
const HURRIED = 200;

@Component({
  selector: '[t0CalendarDay]',
  exportAs: 't0CalendarDay',
  hostDirectives: [{ directive: CalendarDayPrimitive, inputs: ['value'] }],
  host: { '[class]': 'classes()' },
  template: `
    <span
      [attr.data-selected-single]="state().selected && !inRange()"
      [attr.data-range-start]="state().rangeStart"
      [attr.data-range-end]="state().rangeEnd"
      [attr.data-range-middle]="state().inRange && !state().rangeStart && !state().rangeEnd"
      [class]="buttonClasses"
      ><ng-content>{{ state().label }}</ng-content></span
    >
  `,
})
export class CalendarDay {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(CalendarDayPrimitive).state;

  protected readonly inRange = computed(() => {
    const day = this.state();
    return day.rangeStart || day.rangeEnd || day.inRange;
  });

  protected readonly classes = computed(() =>
    override(
      cn(
        'group/day relative aspect-square h-full w-full rounded-(--cell-radius) p-0 text-center outline-none select-none',
        '[&:first-child[data-selected]>span]:rounded-s-(--cell-radius) [&:last-child[data-selected]>span]:rounded-e-(--cell-radius)',
        'data-today:rounded-(--cell-radius) data-today:bg-muted data-today:text-foreground data-today:data-[selected]:rounded-none',
        'data-range-start:isolate data-range-start:z-0 data-range-start:rounded-s-(--cell-radius) data-range-start:bg-muted data-range-start:after:absolute data-range-start:after:inset-y-0 data-range-start:after:end-0 data-range-start:after:w-4 data-range-start:after:bg-muted',
        'data-range-middle:rounded-none',
        'data-range-end:isolate data-range-end:z-0 data-range-end:rounded-e-(--cell-radius) data-range-end:bg-muted data-range-end:after:absolute data-range-end:after:inset-y-0 data-range-end:after:start-0 data-range-end:after:w-4 data-range-end:after:bg-muted',
        'data-outside:text-muted-foreground',
        'data-unavailable:line-through data-disabled:text-muted-foreground data-disabled:opacity-50',
      ),
      this.userClass(),
    ),
  );

  protected readonly buttonClasses = cn(
    buttonVariants({ variant: 'ghost', size: 'icon' }),
    'relative isolate z-10 flex aspect-square size-auto w-full min-w-(--cell-size) flex-col gap-1 border-0 leading-none font-normal group-focus-visible/day:relative group-focus-visible/day:z-10 group-focus-visible/day:border-ring group-focus-visible/day:ring-[3px] group-focus-visible/day:ring-ring/50 data-[range-end=true]:rounded-(--cell-radius) data-[range-end=true]:rounded-e-(--cell-radius) data-[range-end=true]:bg-primary data-[range-end=true]:text-primary-foreground data-[range-middle=true]:rounded-none data-[range-middle=true]:bg-muted data-[range-middle=true]:text-foreground data-[range-start=true]:rounded-(--cell-radius) data-[range-start=true]:rounded-s-(--cell-radius) data-[range-start=true]:bg-primary data-[range-start=true]:text-primary-foreground data-[selected-single=true]:bg-primary data-[selected-single=true]:text-primary-foreground dark:hover:text-foreground [&>span]:text-xs [&>span]:opacity-70',
  );
}

@Component({
  selector: '[t0CalendarDropdown]',
  imports: [NgTemplateOutlet, CalendarMonthSelectPrimitive, CalendarYearSelectPrimitive, LucideChevronDown],
  host: { '[class]': 'classes()' },
  template: `
    @if (kind() === 'month') {
      <select uiCalendarMonthSelect #month="uiCalendarMonthSelect" aria-label="Month" [class]="selectClasses"></select>
      <ng-container [ngTemplateOutlet]="label" [ngTemplateOutletContext]="{ $implicit: month.state() }" />
    } @else {
      <select uiCalendarYearSelect #year="uiCalendarYearSelect" aria-label="Year" [class]="selectClasses"></select>
      <ng-container [ngTemplateOutlet]="label" [ngTemplateOutletContext]="{ $implicit: year.state() }" />
    }
    <ng-template #label let-select>
      <span aria-hidden="true" [class]="labelClasses">
        {{ chosen(select) }}
        <svg lucideChevronDown class="size-4" />
      </span>
    </ng-template>
  `,
})
export class CalendarDropdown {
  readonly kind = input.required<'month' | 'year'>();
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'cn-calendar-dropdown-root relative rounded-(--cell-radius)',
      this.userClass(),
    ),
  );

  protected readonly selectClasses = 'absolute inset-0 bg-popover opacity-0';

  protected readonly labelClasses =
    'cn-calendar-caption-label flex items-center gap-1 rounded-(--cell-radius) text-sm font-medium select-none [&>svg]:size-3.5 [&>svg]:text-muted-foreground';

  protected chosen(select: CalendarSelectState): string | number {
    return select.options.find((option) => option.value === select.value)?.label ?? select.value;
  }
}

// Trade-off: the ui-sdk grid, weekdays and weeks are components, which Angular cannot compose as
// host directives. The table renders one element below this part, and `contents!` keeps the
// extra element out of the layout.
@Component({
  selector: '[t0CalendarGrid]',
  exportAs: 't0CalendarGrid',
  imports: [
    NgTemplateOutlet,
    CalendarDay,
    CalendarDropdown,
    CalendarGridPrimitive,
    CalendarHeadingPrimitive,
    CalendarWeekdayPrimitive,
    CalendarWeekdaysPrimitive,
    CalendarWeeksPrimitive,
  ],
  host: { '[class]': 'hostClasses' },
  template: `
    <table uiCalendarGrid #grid="uiCalendarGrid" [offset]="offset()" [class]="classes()">
      <caption [class]="captionClasses">
        <div [class]="captionRowClasses">
          @if (captionLayout() === 'dropdown' && offset() === 0) {
            <span [class]="dropdownsClasses">
              <span t0CalendarDropdown kind="month"></span>
              <span t0CalendarDropdown kind="year"></span>
            </span>
          } @else if (offset() === 0) {
            <h2 uiCalendarHeading [class]="headingClasses()"></h2>
          }
          @if (months() > 1 && (captionLayout() === 'label' || offset() > 0)) {
            <span aria-hidden="true" [class]="labelClasses">{{ grid.state().label }}</span>
          }
        </div>
      </caption>
      <thead uiCalendarWeekdays [class]="weekdaysClasses">
        <ng-template let-index>
          <th uiCalendarWeekday #weekday="uiCalendarWeekday" [index]="index" [class]="weekdayClasses">
            {{ shortWeekdays() ? weekday.state().label.slice(0, 2) : weekday.state().label }}
          </th>
        </ng-template>
      </thead>
      <tbody uiCalendarWeeks [class]="weeksClasses">
        <ng-template let-cell>
          @if (day(); as custom) {
            <ng-container
              [ngTemplateOutlet]="custom"
              [ngTemplateOutletContext]="{ $implicit: cell }"
              [ngTemplateOutletInjector]="weeksInjector()"
            />
          } @else {
            <td t0CalendarDay [value]="cell.date"></td>
          }
        </ng-template>
      </tbody>
    </table>
  `,
})
export class CalendarGrid {
  readonly offset = input(0, { transform: numberAttribute });
  readonly months = input(1, { transform: numberAttribute });
  readonly captionLayout = input<CalendarCaptionLayout>('label');
  readonly shortWeekdays = input(true, { transform: booleanAttribute });
  readonly day = input<TemplateRef<{ $implicit: CalendarGridCell }>>();
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  private readonly primitive = viewChild.required(CalendarGridPrimitive);
  readonly state = computed(() => this.primitive().state());
  // A day template of the app is rendered with the injector of the weeks, so its day finds the grid.
  protected readonly weeksInjector = viewChild.required(CalendarWeeksPrimitive, { read: Injector });
  private readonly weeks = viewChild.required<CalendarWeeksPrimitive, ElementRef<HTMLElement>>(CalendarWeeksPrimitive, { read: ElementRef });

  constructor() {
    let shown: string | undefined;
    let changed = -Infinity;
    let stop = () => {};
    // ui-sdk keeps the table when the month changes and does not say which way it went.
    afterRenderEffect({
      mixedReadWrite: () => {
        const { month } = this.state();
        const before = shown;
        shown = month;
        if (before === undefined || before === month) return;
        const hurried = performance.now() - changed < HURRIED;
        changed = performance.now();
        stop();
        stop = untracked(() => this.#enter(month > before, hurried));
      },
    });
    inject(DestroyRef).onDestroy(() => stop());
  }

  #enter(forward: boolean, hurried: boolean): () => void {
    const weeks = this.weeks().nativeElement;
    const { direction } = getComputedStyle(weeks);
    weeks.setAttribute('data-activation-direction', forward === (direction !== 'rtl') ? 'right' : 'left');
    // Each entrance would begin again before the last one got anywhere, so the months that fly by are just drawn.
    if (hurried) for (const animation of weeks.getAnimations?.() ?? []) animation.finish();
    // At speed 0 the first frame of an enter would draw the weeks half visible.
    return hurried || motionOf(weeks).mode === 'instant' ? () => {} : animateIn(weeks);
  }

  protected readonly hostClasses = 'contents!';
  protected readonly classes = computed(() => override('w-full border-collapse', this.userClass()));
  protected readonly captionClasses = 'mb-4';
  protected readonly captionRowClasses = 'flex h-(--cell-size) w-full items-center justify-center px-(--cell-size)';
  protected readonly dropdownsClasses =
    'flex h-(--cell-size) w-full items-center justify-center gap-1.5 text-sm font-medium';
  protected readonly headingClasses = computed(() =>
    cn('cn-calendar-caption text-sm font-medium select-none', this.months() > 1 && 'sr-only'),
  );
  protected readonly labelClasses = 'cn-calendar-caption text-sm font-medium select-none';
  protected readonly weekdaysClasses = '[&>tr]:flex';
  protected readonly weekdayClasses =
    'flex-1 rounded-(--cell-radius) text-[0.8rem] font-normal text-muted-foreground select-none';
  // The weeks start half visible, so that the calendar is never empty.
  protected readonly weeksClasses = 'motion-presence motion-fade motion-slide [--motion-fade-from:0.5] [&>tr]:mt-2 [&>tr]:flex [&>tr]:w-full [&>tr>td]:flex-1 [&>tr>td]:aspect-square';
}

// Trade-off: the ui-sdk calendar is a component, which Angular cannot compose as a host
// directive. It renders one element below this part and takes the classes, and `contents!` keeps
// the extra element out of the layout.
@Component({
  selector: '[t0Calendar]',
  exportAs: 't0Calendar',
  imports: [CalendarGrid, CalendarNextPrimitive, CalendarPreviousPrimitive, CalendarPrimitive, LucideChevronLeft, LucideChevronRight],
  host: { '[class]': 'hostClasses', '[attr.aria-label]': 'null' },
  template: `
    <div
      uiCalendar
      [class]="classes()"
      [attr.aria-label]="ariaLabel()"
      [mode]="mode()"
      [value]="value()"
      [defaultValue]="defaultValue()"
      [month]="month()"
      [defaultMonth]="defaultMonth()"
      [min]="min()"
      [max]="max()"
      [unavailable]="unavailable()"
      [disabled]="disabled()"
      [readOnly]="readOnly()"
      [deselectable]="deselectable()"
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
      (focusedChange)="focusedChange.emit($event)"
      (beforeFocusedChange)="beforeFocusedChange.emit($event)"
      (anchorChange)="anchorChange.emit($event)"
      (beforeAnchorChange)="beforeAnchorChange.emit($event)"
    >
      <div [class]="monthsClasses">
        <div [class]="navClasses">
          <button uiCalendarPrevious [class]="previousClasses()"><svg lucideChevronLeft class="size-4 rtl:rotate-180" /></button>
          <button uiCalendarNext [class]="nextClasses()"><svg lucideChevronRight class="size-4 rtl:rotate-180" /></button>
        </div>
        @for (offset of offsets(); track offset) {
          <div
            t0CalendarGrid
            [offset]="offset"
            [months]="offsets().length"
            [captionLayout]="captionLayout()"
            [shortWeekdays]="weekdayFormat() === undefined"
            [day]="day()"
          ></div>
        }
      </div>
    </div>
  `,
})
export class Calendar {
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });
  readonly captionLayout = input<CalendarCaptionLayout>('label');
  readonly buttonVariant = input<ButtonVariant>('ghost');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly mode = input<CalendarOptions['mode']>();
  readonly value = input<CalendarValue | undefined>();
  readonly defaultValue = input<CalendarValue | undefined>();
  readonly month = input<CalendarOptions['month']>();
  readonly defaultMonth = input<CalendarOptions['defaultMonth']>();
  readonly min = input<CalendarOptions['min']>();
  readonly max = input<CalendarOptions['max']>();
  readonly unavailable = input<CalendarOptions['unavailable']>();
  readonly disabled = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
  readonly readOnly = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
  readonly deselectable = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
  readonly months = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
  readonly pageBy = input<CalendarOptions['pageBy']>();
  readonly locale = input<CalendarOptions['locale']>();
  readonly weekStartsOn = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
  readonly weekdayFormat = input<CalendarOptions['weekdayFormat']>();
  readonly monthFormat = input<CalendarOptions['monthFormat']>();
  readonly fixedWeeks = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
  readonly showOutsideDays = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
  readonly today = input<CalendarOptions['today']>();
  readonly timeZone = input<CalendarOptions['timeZone']>();
  readonly minDays = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
  readonly maxDays = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
  readonly allowUnavailable = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
  readonly controller = input<CalendarOptions['controller']>();
  readonly debug = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });

  readonly valueChange = output<CalendarValue>();
  readonly beforeValueChange = output<CalendarValueChange>();
  readonly monthChange = output<string>();
  readonly beforeMonthChange = output<CalendarMonthChange>();
  readonly focusedChange = output<string>();
  readonly beforeFocusedChange = output<CalendarFocusedChange>();
  readonly anchorChange = output<string | null>();
  readonly beforeAnchorChange = output<CalendarAnchorChange>();

  private readonly primitive = viewChild.required(CalendarPrimitive);
  readonly state = computed(() => this.primitive().state());

  // An `<ng-template let-cell>` inside the calendar draws each day in place of the default cell.
  protected readonly day = contentChild<TemplateRef<{ $implicit: CalendarGridCell }>>(TemplateRef);

  protected readonly offsets = computed(() =>
    Array.from({ length: Math.max(1, Math.floor(this.months() ?? 1)) }, (_, offset) => offset),
  );

  // The ui-sdk calendar one element below draws the box, so this part draws none.
  protected readonly hostClasses = 'contents!';
  protected readonly classes = computed(() =>
    override(
      'cn-calendar group/calendar w-fit bg-background in-data-[slot=card-content]:bg-transparent in-data-[slot=popover-content]:bg-transparent',
      this.userClass(),
    ),
  );
  protected readonly monthsClasses = 'relative flex flex-col gap-4 md:flex-row';
  protected readonly navClasses = 'absolute inset-x-0 top-0 flex w-full items-center justify-between gap-1';
  protected readonly previousClasses = computed(() =>
    cn(
      buttonVariants({ variant: this.buttonVariant() }),
      'z-10 size-(--cell-size) p-0 select-none data-disabled:opacity-50',
    ),
  );
  protected readonly nextClasses = computed(() =>
    cn(
      buttonVariants({ variant: this.buttonVariant() }),
      'z-10 size-(--cell-size) p-0 select-none data-disabled:opacity-50',
    ),
  );
}
