// K3 and K4 for calendar.
//
// K3 property: for every combination of mode, caption layout, month count, disabled, readOnly and
// user class, the calendar renders the ui-sdk calendar one element below `t0Calendar` with the
// name, the state attributes and the classes shadcn's calendar.tsx gives it, Previous and Next as
// named buttons, one grid per month named by its month, a heading or the month and year selects,
// seven named weekday headers per grid, and days that are grid cells named by their full date.
// Three more products cover the button variant of Previous and Next, the state of a day under
// every mode with and without a selection, and the weekday header under every name format.
// Harm: a calendar a consumer cannot style or name, a range whose days look like single picks, a
// day or a month control that assistive tech and agents cannot name or tell disabled.
// K3 scope: `locale`, `monthFormat`, `timeZone`, `pageBy`, `minDays`, `maxDays`,
// `allowUnavailable`, `controller` and `debug` are in no product. The year select is read with
// one year, 2026: calendar.spec.ts reads its options over four years.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference models, and the invariants hold in each. Harm: a key that moves focus past `min` or
// `max` or to a day that is not shown, a press that picks on a read-only calendar or fails to
// clear with `deselectable`, a range whose marked days disagree with its value, or a caption that
// names another month than the grid shows.
// K4 scope: six fixtures in jsdom, each one calendar with `today` fixed at 2026-10-28 and the
// first month at October 2026, so no state reads the clock. `min` and `max` bound each search:
//   - keys and month buttons: 2026-10-26 to 2026-11-06, two months, twelve dates, no pick;
//   - single with `deselectable`, read-only and multiple: 2026-10-27 to 2026-10-29, one month;
//   - range: the same three dates, keys only, and a depth bound of 12 in place of 8, because the
//     deepest state (a range of three days, a new start in its middle, focus on an end) is 8 keys
//     from the first render;
//   - dropdown caption: 2026-09-28 to 2026-11-06, three months, the Month select and the buttons.
// Not covered: a disabled calendar, which has no tab stop by design while COMMON's `oneTabStop`
// asks every grid for one (calendar.spec.ts and K3 cover it); two months side by side, where the
// second grid has no tab stop for the same reason; a pointer pick in range mode, whose preview
// follows the pointer and jsdom has no layout to move it over; Shift+Page Up and Shift+Page Down,
// which leave every window above; the Year select beyond one year; `unavailable` dates; a
// controlled value; a canceled change; a controller; right to left; a custom day template. A
// press on Previous or Next at `min` or `max` lands on the button here, while in a browser
// `data-disabled:pointer-events-none` lets it through to what is behind.
import { click, explore, press, type Model, type Step } from '../../../testing/explore';
import { COMMON, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withTemplate, type Break } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import type { ButtonVariant } from '@/components/ui/button/button';
import { Calendar, CalendarDay, CalendarGrid } from './calendar';
import { scaled } from '../../../testing/timeouts';

// A K3 test renders up to 192 calendars of 35 to 70 days, and a K4 test mounts its fixture
// several hundred times. Beside other suites both pass the default five seconds, so they get more.
const RULE_TIMEOUT_MS = scaled(120_000);

const TODAY = '2026-10-28';
const FIXED = `today="${TODAY}" defaultMonth="2026-10"`;

// ---- K3 ----------------------------------------------------------------------------------

// The classes of shadcn's calendar.tsx with the `.cn-calendar*` rules of style-nova.css, part by part.
const ROOT =
  'group/calendar w-fit bg-background p-2 [--cell-radius:var(--radius-md)] [--cell-size:--spacing(7)] in-data-[slot=card-content]:bg-transparent in-data-[slot=popover-content]:bg-transparent';
const STEP = 'z-10 size-(--cell-size) p-0 select-none data-disabled:opacity-50';
const GRID = 'w-full border-collapse';
const WEEKS = 'motion-presence motion-fade motion-slide [--motion-fade-from:0.5] [&>tr]:mt-2 [&>tr]:flex [&>tr]:w-full [&>tr>td]:flex-1 [&>tr>td]:aspect-square';
const HEADING = 'text-sm font-medium select-none';
const WEEKDAY = 'flex-1 rounded-(--cell-radius) text-[0.8rem] font-normal text-muted-foreground select-none';
const SELECT = 'absolute inset-0 bg-popover opacity-0';
const DROPDOWN = 'relative rounded-(--cell-radius) border border-input has-focus:border-ring has-focus:ring-3 has-focus:ring-ring/50';
const DAY =
  'group/day relative aspect-square h-full w-full rounded-(--cell-radius) p-0 text-center select-none data-today:bg-muted data-today:text-foreground ' +
  'data-range-start:bg-muted data-range-start:after:bg-muted data-range-middle:rounded-none data-range-end:bg-muted data-range-end:after:bg-muted ' +
  'data-outside:text-muted-foreground data-unavailable:line-through data-disabled:text-muted-foreground data-disabled:opacity-50';
const DAY_BUTTON =
  'relative isolate z-10 flex aspect-square size-auto w-full min-w-(--cell-size) flex-col gap-1 border-0 leading-none font-normal hover:bg-muted ' +
  'data-[selected-single=true]:bg-primary data-[selected-single=true]:text-primary-foreground data-[range-start=true]:bg-primary data-[range-start=true]:text-primary-foreground ' +
  'data-[range-middle=true]:rounded-none data-[range-middle=true]:bg-muted data-[range-middle=true]:text-foreground data-[range-end=true]:bg-primary data-[range-end=true]:text-primary-foreground';

const flag = (on: boolean | undefined) => (on ? '' : null);
const classes = (list: string) => list.split(' ');
const calendar = '[t0Calendar] > [data-slot="calendar"]';
const gridOf = (month: string) => `[t0CalendarGrid] > table[aria-label="${month}"]`;
const dayAt = (date: string) => `[data-slot="calendar-day"][data-value="${date}"]`;

const axes = {
  mode: [undefined, 'single', 'multiple', 'range'],
  captionLayout: [undefined, 'label', 'dropdown'],
  months: [undefined, 2],
  disabled: [false, true],
  readOnly: [false, true],
  userClass: [undefined, 'rounded-lg'],
} as const;
type Inputs = Combination<typeof axes>;

const template = ({ mode, captionLayout, months, disabled, readOnly, userClass }: Inputs) =>
  `<div t0Calendar aria-label="Trip" ${FIXED} ${attrs({ mode, captionLayout, months, disabled, readOnly, class: userClass })}></div>`;

const parts = ({ mode = 'single', captionLayout = 'label', months: shown, disabled, readOnly, userClass }: Inputs): PartContract[] => {
  const months: number = shown ?? 1;
  const dropdown = captionLayout === 'dropdown';
  const off = { 'data-disabled': flag(disabled) };
  // Without `min` and `max` the months turn both ways, unless the calendar is disabled.
  const step = { type: 'button', 'aria-disabled': disabled ? 'true' : null, ...off };
  return [
    // The host stays out of the layout and leaves the name to the ui-sdk calendar below it.
    { part: 'the t0Calendar host', selector: '[t0Calendar]', attributes: { 'aria-label': null, 'data-slot': null }, classes: ['contents!'] },
    {
      part: 'Calendar',
      selector: calendar,
      slot: 'calendar',
      attributes: { 'aria-label': 'Trip', 'data-mode': mode, 'data-readonly': flag(readOnly), ...off },
      classes: [...classes(ROOT), ...(userClass ? [userClass] : [])],
    },
    { part: 'CalendarPrevious', selector: `${calendar} [data-slot="calendar-previous"]`, role: 'button', name: 'Previous month', attributes: step, classes: [...classes(STEP), 'hover:bg-muted'] },
    { part: 'CalendarNext', selector: `${calendar} [data-slot="calendar-next"]`, role: 'button', name: 'Next month', attributes: step, classes: [...classes(STEP), 'hover:bg-muted'] },
    { part: 'every CalendarMonth', selector: '[t0CalendarGrid] > [data-slot="calendar-grid"]', count: months },
    // The first grid host is the second child of the months wrapper, after Previous and Next.
    { part: 'the t0CalendarGrid host', selector: '[t0CalendarGrid]:nth-child(2)', classes: ['contents!'] },
    {
      part: 'CalendarMonth',
      selector: gridOf('October 2026'),
      role: 'grid',
      name: 'October 2026',
      slot: 'calendar-grid',
      attributes: { 'aria-multiselectable': mode === 'single' ? null : 'true', ...off },
      classes: classes(GRID),
    },
    // The month it opens on is drawn at once: nothing says it came from a side.
    {
      part: 'the weeks of the CalendarMonth',
      selector: `${gridOf('October 2026')} > tbody`,
      attributes: { 'data-activation-direction': null, 'data-starting-style': null },
      classes: classes(WEEKS),
    },
    { part: 'the second CalendarMonth', selector: gridOf('November 2026'), count: months - 1 },
    // One heading names every month shown. With two months it is for screen readers only, and
    // each grid shows its own label, hidden from them.
    ...(dropdown
      ? ([
          { part: 'CalendarHeading', selector: '[data-slot="calendar-heading"]', count: 0 },
          { part: 'every CalendarDropdown', selector: '[t0CalendarDropdown]', count: 2 },
          { part: 'the month CalendarDropdown', selector: '[t0CalendarDropdown][kind="month"]', classes: classes(DROPDOWN) },
          {
            part: 'CalendarMonthSelect',
            selector: 'select[data-slot="calendar-month-select"]',
            role: 'combobox',
            name: 'Month',
            attributes: { disabled: flag(disabled), ...off },
            classes: classes(SELECT),
          },
          {
            part: 'CalendarYearSelect',
            selector: 'select[data-slot="calendar-year-select"]',
            role: 'combobox',
            name: 'Year',
            attributes: { disabled: flag(disabled), ...off },
            classes: classes(SELECT),
          },
          { part: 'the labels of the selects', selector: '[t0CalendarDropdown] > span[aria-hidden="true"]', count: 2 },
          { part: 'the month labels', selector: 'caption > div > span[aria-hidden="true"]', count: months - 1 },
        ] satisfies PartContract[])
      : ([
          {
            part: 'CalendarHeading',
            selector: '[data-slot="calendar-heading"]',
            role: 'heading',
            name: months === 2 ? 'October – November 2026' : 'October 2026',
            attributes: { 'aria-live': 'polite' },
            classes: classes(HEADING),
            ...(months === 2 ? { classes: [...classes(HEADING), 'sr-only'] } : { absent: ['sr-only'] }),
          },
          { part: 'every CalendarDropdown', selector: '[t0CalendarDropdown]', count: 0 },
          { part: 'the month labels', selector: 'caption > div > span[aria-hidden="true"]', count: months === 2 ? 2 : 0 },
        ] satisfies PartContract[])),
    { part: 'every CalendarWeekday', selector: '[data-slot="calendar-grid"] th', count: 7 * months },
    {
      part: 'the first CalendarWeekday',
      selector: `${gridOf('October 2026')} th:first-child`,
      role: 'columnheader',
      name: 'Sunday',
      slot: 'calendar-weekday',
      classes: classes(WEEKDAY),
    },
    // October 2026 is five weeks. With two months November follows, five weeks too.
    { part: 'every CalendarDay', selector: '[data-slot="calendar-day"]', count: 35 * months },
    {
      part: 'the CalendarDay of today',
      selector: `${gridOf('October 2026')} ${dayAt(TODAY)}`,
      role: 'gridcell',
      name: 'Wednesday, October 28, 2026',
      slot: 'calendar-day',
      attributes: {
        'aria-current': 'date',
        'data-today': '',
        'aria-selected': 'false',
        // Today holds the tab stop while nothing is selected. A disabled calendar has none.
        tabindex: disabled ? null : '0',
        'aria-disabled': disabled ? 'true' : null,
        ...off,
      },
      classes: classes(DAY),
    },
    {
      part: 'the button of today',
      selector: `${gridOf('October 2026')} ${dayAt(TODAY)} > span`,
      attributes: { 'data-selected-single': 'false', 'data-range-start': 'false', 'data-range-middle': 'false', 'data-range-end': 'false' },
      classes: classes(DAY_BUTTON),
    },
  ];
};

// Previous and Next take a button variant. One class tells each variant apart.
const variants = allOf<ButtonVariant>()(['default', 'secondary', 'outline', 'ghost', 'destructive', 'link']);
const MARK: Readonly<Record<ButtonVariant, string>> = {
  default: 'bg-primary',
  secondary: 'bg-secondary',
  outline: 'border-border',
  ghost: 'hover:bg-muted',
  destructive: 'bg-destructive/10',
  link: 'underline-offset-4',
};
const stepAxes = { buttonVariant: [undefined, ...variants], atMin: [false, true] } as const;
type StepInputs = Combination<typeof stepAxes>;
const stepTemplate = ({ buttonVariant, atMin }: StepInputs) =>
  `<div t0Calendar aria-label="Trip" ${FIXED} ${attrs({ buttonVariant, min: atMin ? '2026-10-05' : undefined })}></div>`;
const stepParts = ({ buttonVariant = 'ghost', atMin }: StepInputs): PartContract[] => {
  const others = variants.filter((variant) => variant !== buttonVariant).map((variant) => MARK[variant]);
  // `hover:bg-muted` is in the outline variant too.
  const absent = others.filter((name) => !(buttonVariant === 'outline' && name === MARK.ghost));
  return [
    {
      part: 'CalendarPrevious',
      selector: '[data-slot="calendar-previous"]',
      role: 'button',
      name: 'Previous month',
      attributes: { 'aria-disabled': atMin ? 'true' : null, 'data-disabled': flag(atMin) },
      classes: [...classes(STEP), MARK[buttonVariant]],
      absent,
    },
    {
      part: 'CalendarNext',
      selector: '[data-slot="calendar-next"]',
      role: 'button',
      name: 'Next month',
      attributes: { 'aria-disabled': null, 'data-disabled': null },
      classes: [...classes(STEP), MARK[buttonVariant]],
      absent,
    },
  ];
};

// The state of a day: selected, the ends and the middle of a range, before `min`, unavailable,
// outside the month. The custom day template renders the same part from the app's own template.
const PICKED_BINDING = { single: "'2026-10-13'", multiple: "['2026-10-13', '2026-10-15']", range: "['2026-10-13', '2026-10-15']" } as const;
const dayAxes = {
  mode: ['single', 'multiple', 'range'],
  picked: [false, true],
  showOutsideDays: [undefined, false],
  dayTemplate: [false, true],
} as const;
type DayInputs = Combination<typeof dayAxes>;
const dayTemplate = ({ mode, picked, showOutsideDays, dayTemplate: custom }: DayInputs) =>
  `<div t0Calendar aria-label="Trip" ${FIXED} min="2026-10-05" [unavailable]="['2026-10-20']" ${attrs({ mode, showOutsideDays })} ${picked ? `[defaultValue]="${PICKED_BINDING[mode]}"` : ''}>` +
  (custom ? `<ng-template let-cell><td t0CalendarDay [value]="cell.date"></td></ng-template>` : '') +
  `</div>`;
const dayParts = ({ mode, picked, showOutsideDays }: DayInputs): PartContract[] => {
  const range = picked && mode === 'range';
  const yes = (on: boolean) => String(on);
  const marks = (start: boolean, middle: boolean, end: boolean, selected: boolean): Pick<PartContract, 'attributes'> => ({
    attributes: {
      'data-selected-single': yes(selected && !start && !middle && !end),
      'data-range-start': yes(start),
      'data-range-middle': yes(middle),
      'data-range-end': yes(end),
    },
  });
  const day = (date: string, name: string, selected: boolean, more: Record<string, string | null> = {}): PartContract => ({
    part: `the CalendarDay of ${date}`,
    selector: dayAt(date),
    role: 'gridcell',
    name,
    slot: 'calendar-day',
    attributes: { 'aria-selected': yes(selected), 'data-selected': flag(selected), ...more },
    classes: classes(DAY),
  });
  const button = (date: string, mark: Pick<PartContract, 'attributes'>): PartContract => ({
    part: `the button of ${date}`,
    selector: `${dayAt(date)} > span`,
    classes: classes(DAY_BUTTON),
    ...mark,
  });
  return [
    // The first picked day holds the tab stop, and today does while nothing is picked.
    day('2026-10-13', 'Tuesday, October 13, 2026', picked, { tabindex: picked ? '0' : '-1', 'data-range-start': flag(range), 'data-range-end': null }),
    button('2026-10-13', marks(range, false, false, picked)),
    day('2026-10-14', 'Wednesday, October 14, 2026', range, { 'data-range-middle': flag(range), 'data-range-start': null }),
    button('2026-10-14', marks(false, range, false, range)),
    day('2026-10-15', 'Thursday, October 15, 2026', picked && mode !== 'single', { 'data-range-end': flag(range) }),
    button('2026-10-15', marks(false, false, range, picked && mode !== 'single')),
    day(TODAY, 'Wednesday, October 28, 2026', false, { tabindex: picked ? '-1' : '0', 'aria-current': 'date', 'data-today': '' }),
    // A day before `min` cannot be picked or focused. An unavailable day can be focused only.
    day('2026-10-04', 'Sunday, October 4, 2026', false, { 'aria-disabled': 'true', 'data-disabled': '', 'data-unavailable': null }),
    day('2026-10-20', 'Tuesday, October 20, 2026', false, { 'aria-disabled': 'true', 'data-disabled': '', 'data-unavailable': '' }),
    day('2026-10-21', 'Wednesday, October 21, 2026', false, { 'aria-disabled': null, 'data-disabled': null, 'data-unavailable': null, 'data-outside': null }),
    // September 29 is in the first week of October's grid.
    ...(showOutsideDays === false
      ? [{ part: 'the CalendarDay of 2026-09-29', selector: dayAt('2026-09-29'), count: 0 }]
      : // A day outside the month is shown and cannot be picked, so it says nothing about selection.
        [day('2026-09-29', 'Tuesday, September 29, 2026', false, { 'data-outside': '', 'aria-disabled': 'true', 'aria-selected': null })]),
  ];
};

// The header shows two letters of the short name, or the name in the format that is asked for.
// The contract compares attributes, so the text is written on the header first.
const SHOWN = { undefined: ['Su', 'Mo', 'Sa'], short: ['Sun', 'Mon', 'Sat'], narrow: ['S', 'M', 'S'], long: ['Sunday', 'Monday', 'Saturday'] } as const;
const FIRST = { undefined: 0, 0: 0, 1: 1, 6: 2 } as const;
const NAMES = ['Sunday', 'Monday', 'Saturday'] as const;
const weekdayAxes = { weekdayFormat: [undefined, 'short', 'narrow', 'long'], weekStartsOn: [undefined, 0, 1, 6] } as const;
type WeekdayInputs = Combination<typeof weekdayAxes>;
const weekdayTemplate = (inputs: WeekdayInputs) => `<div t0Calendar aria-label="Trip" ${FIXED} ${attrs(inputs)}></div>`;
const firstHeader = '[data-slot="calendar-grid"] th:first-child';
const markText = async () => {
  const header = document.body.querySelector(firstHeader);
  header?.setAttribute('data-shown', header.textContent?.trim() ?? '');
};
const weekdayParts = ({ weekdayFormat, weekStartsOn }: WeekdayInputs): PartContract[] => {
  const first = FIRST[`${weekStartsOn}` as keyof typeof FIRST];
  return [
    {
      part: 'the first CalendarWeekday',
      selector: firstHeader,
      role: 'columnheader',
      name: NAMES[first],
      attributes: { 'data-shown': SHOWN[`${weekdayFormat}` as keyof typeof SHOWN][first] },
      classes: classes(WEEKDAY),
    },
  ];
};

// A part the calendar renders inside another part reaches the page only through that part's
// imports, so a break of an inner part takes a fork of each part above it.
const inside = (real: unknown, fork: unknown): Break => (config) => ({ ...config, imports: swap(config.imports ?? [], real, fork) });
const calendarWith = (grid: unknown) => forkPart(Calendar, inside(CalendarGrid, grid));

describe('Calendar rules: K3', { timeout: RULE_TIMEOUT_MS }, () => {
  it('K3: holds its contract for every combination of mode, caption layout, month count and state', async ({ task }) => {
    holds(task, await checkVariants({ component: 'calendar', axes, imports: [Calendar], template, parts }));
  });

  it('K3: Previous and Next take every button variant, at `min` and away from it', async ({ task }) => {
    holds(task, await checkVariants({ component: 'calendar', axes: stepAxes, imports: [Calendar], template: stepTemplate, parts: stepParts }));
  });

  it('K3: a day shows its state for every combination of mode, selection, outside days and day template', async ({ task }) => {
    holds(task, await checkVariants({ component: 'calendar', axes: dayAxes, imports: [Calendar, CalendarDay], template: dayTemplate, parts: dayParts }));
  });

  it('K3: a weekday header shows its name for every combination of weekdayFormat and weekStartsOn', async ({ task }) => {
    holds(
      task,
      await checkVariants({ component: 'calendar', axes: weekdayAxes, imports: [Calendar], template: weekdayTemplate, parts: weekdayParts, prepare: markText }),
    );
  });

  it('catches a broken class binding: a Calendar that does not bind its classes to the ui-sdk calendar', async ({ task }) => {
    const Broken = forkPart(
      Calendar,
      withTemplate((source) => source.replace('[class]="classes()"', '')),
    );
    const result = await checkVariants({ component: 'calendar', axes, imports: [Broken], template, parts });
    catches(task, result, /Calendar \[.*lacks the class w-fit/);
  });

  it('catches a broken mode input: a Calendar that does not pass `mode` to the ui-sdk calendar', async ({ task }) => {
    const Broken = forkPart(
      Calendar,
      withTemplate((source) => source.replace('[mode]="mode()"', '')),
    );
    const result = await checkVariants({ component: 'calendar', axes, imports: [Broken], template, parts });
    catches(task, result, /mode=range, .*data-mode is "single", expected "range"/);
  });

  it('catches a broken caption: a Calendar that does not pass `captionLayout` to its grids', async ({ task }) => {
    const Broken = forkPart(
      Calendar,
      withTemplate((source) => source.replace('[captionLayout]="captionLayout()"', '')),
    );
    const result = await checkVariants({ component: 'calendar', axes, imports: [Broken], template, parts });
    catches(task, result, /CalendarMonthSelect \[.*captionLayout=dropdown, .*0 elements match/);
  });

  it('catches a broken grid: a CalendarGrid that does not bind its classes to the table', async ({ task }) => {
    const BrokenGrid = forkPart(
      CalendarGrid,
      withTemplate((source) => source.replace(' [class]="classes()"', '')),
    );
    const result = await checkVariants({ component: 'calendar', axes, imports: [calendarWith(BrokenGrid)], template, parts });
    catches(task, result, /CalendarMonth \[.*lacks the class border-collapse/);
  });

  it('catches a broken button variant: a Calendar whose Next button does not bind its classes', async ({ task }) => {
    const Broken = forkPart(
      Calendar,
      withTemplate((source) => source.replace(' [class]="nextClasses()"', '')),
    );
    const result = await checkVariants({ component: 'calendar', axes: stepAxes, imports: [Broken], template: stepTemplate, parts: stepParts });
    catches(task, result, /CalendarNext \[buttonVariant=outline, .*lacks the class border-border/);
  });

  it('catches a broken day: a CalendarDay that does not bind its classes to the cell', async ({ task }) => {
    const Broken = forkPart(CalendarDay, withHost('[class]', undefined));
    const result = await checkVariants({ component: 'calendar', axes: dayAxes, imports: [Calendar, Broken], template: dayTemplate, parts: dayParts });
    catches(task, result, /the CalendarDay of 2026-10-13 \[.*dayTemplate=true\]: lacks the class group\/day/);
  });

  it('catches a broken range: a CalendarDay whose button marks the ends of a range as its middle', async ({ task }) => {
    const Broken = forkPart(
      CalendarDay,
      withTemplate((source) => source.replace('"state().inRange && !state().rangeStart && !state().rangeEnd"', '"state().inRange"')),
    );
    const result = await checkVariants({ component: 'calendar', axes: dayAxes, imports: [Calendar, Broken], template: dayTemplate, parts: dayParts });
    catches(task, result, /the button of 2026-10-13 \[mode=range, picked=true, .*dayTemplate=true\]: data-range-middle is "true", expected "false"/);
  });

  it('catches a broken weekday: a CalendarGrid that always shows two letters', async ({ task }) => {
    const BrokenGrid = forkPart(
      CalendarGrid,
      withTemplate((source) => source.replace('shortWeekdays() ?', 'true ?')),
    );
    const result = await checkVariants({
      component: 'calendar',
      axes: weekdayAxes,
      imports: [calendarWith(BrokenGrid)],
      template: weekdayTemplate,
      parts: weekdayParts,
      prepare: markText,
    });
    catches(task, result, /weekdayFormat=long, .*data-shown is "Su", expected "Sunday"/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

// Dates are ISO strings, as in ui-sdk. The model does its own arithmetic in UTC.
const at = (date: string) => new Date(`${date}T00:00:00Z`);
const iso = (date: Date) => date.toISOString().slice(0, 10);
const addDays = (date: string, days: number) => iso(new Date(at(date).getTime() + days * 86_400_000));
const addMonths = (date: string, months: number) => {
  const [year, month, dayOfMonth] = date.split('-').map(Number) as [number, number, number];
  const last = new Date(Date.UTC(year, month + months, 0)).getUTCDate();
  return iso(new Date(Date.UTC(year, month - 1 + months, Math.min(dayOfMonth, last))));
};
const monthOf = (date: string) => date.slice(0, 7);
const between = (from: string, to: string) => {
  const dates: string[] = [];
  for (let date = from; date <= to; date = addDays(date, 1)) dates.push(date);
  return dates;
};

// The keys of the grid, from the Keyboard table of ui-sdk's Calendar page: an arrow moves a day
// or a week, Home and End go to the ends of the week, Page Up and Page Down move a month and keep
// the day. `min` and `max` stop each of them.
const MOVES: Readonly<Record<string, (date: string) => string>> = {
  ArrowLeft: (date) => addDays(date, -1),
  ArrowRight: (date) => addDays(date, 1),
  ArrowUp: (date) => addDays(date, -7),
  ArrowDown: (date) => addDays(date, 7),
  Home: (date) => addDays(date, -at(date).getUTCDay()),
  End: (date) => addDays(date, 6 - at(date).getUTCDay()),
  PageUp: (date) => addMonths(date, -1),
  PageDown: (date) => addMonths(date, 1),
};
const keyOf = (step: string) => step.replace(/^press /, '');
const isMove = (step: string) => keyOf(step) in MOVES && step.startsWith('press ');
const moved = (date: string, step: string, min: string, max: string) => {
  const to = MOVES[keyOf(step)]!(date);
  return to < min ? min : to > max ? max : to;
};

const isDate = (focus: string) => /^\d{4}-\d\d-\d\d$/.test(focus);
const days = (body: HTMLElement) => [...body.querySelectorAll<HTMLElement>('[data-slot="calendar-day"]')];
const focusOf = (body: HTMLElement): string => {
  const active = body.ownerDocument.activeElement;
  if (!active || active === body) return 'page';
  return active.getAttribute('data-value') ?? active.getAttribute('aria-label') ?? active.tagName;
};
const stopOf = (body: HTMLElement) => days(body).find((cell) => cell.tabIndex === 0)?.getAttribute('data-value') ?? null;
const MONTHS: Readonly<Record<string, string>> = { 'September 2026': '2026-09', 'October 2026': '2026-10', 'November 2026': '2026-11' };
const monthShown = (body: HTMLElement) => {
  const label = body.querySelector('[data-slot="calendar-grid"]')?.getAttribute('aria-label') ?? '';
  return MONTHS[label] ?? label;
};
const selectedOf = (body: HTMLElement) =>
  days(body)
    .filter((cell) => cell.hasAttribute('data-selected'))
    .map((cell) => cell.getAttribute('data-value')!);
const dayNamed = (date: string) => (body: HTMLElement) => body.querySelector(dayAt(date));
const button = (slot: 'previous' | 'next') => (body: HTMLElement) => body.querySelector(`[data-slot="calendar-${slot}"]`);

/** Tab and Shift+Tab through `order`, the controls in the order of the page. Past either end is the page. */
const tabFrom = (order: readonly string[], focus: string, by: 1 | -1): string => {
  if (focus === 'page') return by === 1 ? order[0]! : order.at(-1)!;
  return order[order.indexOf(focus) + by] ?? 'page';
};

// What every calendar keeps, whatever its mode.
const theDaysAgree: Invariant = {
  name: 'each day, its button and the grid agree on the selection and the tab stop',
  check: ({ body }) => {
    const stops = days(body).filter((cell) => cell.tabIndex === 0);
    for (const stop of stops) {
      if (stop.getAttribute('aria-disabled') === 'true') return `the tab stop ${stop.getAttribute('data-value')} cannot be picked`;
    }
    const active = body.ownerDocument.activeElement;
    if (active?.matches('[data-slot="calendar-day"]') && active !== stops[0])
      return `focus is on ${active.getAttribute('data-value')} and the tab stop is ${stops[0]?.getAttribute('data-value') ?? 'nowhere'}`;
    for (const cell of days(body)) {
      const date = cell.getAttribute('data-value');
      const selected = cell.hasAttribute('data-selected');
      if ((cell.getAttribute('aria-selected') === 'true') !== selected) return `${date} has aria-selected="${cell.getAttribute('aria-selected')}" and ${selected ? 'has' : 'lacks'} data-selected`;
      if ((cell.getAttribute('aria-current') === 'date') !== (date === TODAY)) return `${date} ${date === TODAY ? 'is today and lacks' : 'is not today and has'} aria-current="date"`;
      const [start, middle, end] = ['start', 'middle', 'end'].map((place) => cell.hasAttribute(`data-range-${place}`)) as [boolean, boolean, boolean];
      const drawn = cell.querySelector(':scope > span');
      const expected = { 'data-selected-single': selected && !start && !middle && !end, 'data-range-start': start, 'data-range-middle': middle, 'data-range-end': end };
      for (const [name, on] of Object.entries(expected)) {
        if (drawn?.getAttribute(name) !== String(on)) return `the button of ${date} has ${name}="${drawn?.getAttribute(name)}", and its cell says ${on}`;
      }
    }
    return undefined;
  },
};

const theCaptionNamesTheMonth: Invariant = {
  name: 'the caption names the month the grid shows',
  check: ({ body }) => {
    const label = body.querySelector('[data-slot="calendar-grid"]')?.getAttribute('aria-label');
    const heading = body.querySelector('[data-slot="calendar-heading"]');
    if (heading && heading.textContent?.trim() !== label) return `the heading says ${heading.textContent?.trim()} and the grid shows ${label}`;
    const selects = [...body.querySelectorAll<HTMLSelectElement>('[t0CalendarDropdown] > select')];
    for (const select of selects) {
      const chosen = select.selectedOptions[0]?.text;
      const shown = select.nextElementSibling?.textContent?.trim();
      if (shown !== chosen) return `the ${select.getAttribute('aria-label')} select holds ${chosen} and its label shows ${shown}`;
    }
    if (selects.length === 2) {
      const [month, year] = selects.map((select) => select.value) as [string, string];
      if (MONTHS[label ?? ''] !== `${year}-${month.padStart(2, '0')}`) return `the selects hold ${year}-${month} and the grid shows ${label}`;
    }
    for (const day of days(body)) {
      if (!day.hasAttribute('data-outside') && MONTHS[label ?? ''] !== monthOf(day.getAttribute('data-value')!))
        return `${day.getAttribute('data-value')} is in the grid of ${label} and is not marked as outside it`;
    }
    return undefined;
  },
};
const INVARIANTS = [...COMMON, theDaysAgree, theCaptionNamesTheMonth];

// Where the tab stop goes when the months turn without a day in focus, from "Keyboard" on
// ui-sdk's Calendar page: the selected date when visible, otherwise today, otherwise the first
// available date.
const stopIn = (month: string, min: string) => (monthOf(TODAY) === month ? TODAY : monthOf(min) === month ? min : `${month}-01`);

// ---- Keys and month buttons, over two months ----

const NAV = { min: '2026-10-26', max: '2026-11-06' } as const;
const navFixture = `<div t0Calendar aria-label="Trip" ${FIXED} min="${NAV.min}" max="${NAV.max}"></div>`;

interface NavState {
  readonly focus: string;
  readonly month: string;
  readonly stop: string | null;
}
const turn = (state: NavState, by: 1 | -1, name: string, first: string, last: string, min: string): NavState => {
  const month = monthOf(addMonths(`${state.month}-01`, by));
  // At the first or the last month the button is disabled and takes the press only.
  if (month < first || month > last) return { ...state, focus: name };
  return { focus: name, month, stop: stopIn(month, min) };
};
const navModel: Model<NavState> = {
  initial: { focus: 'page', month: '2026-10', stop: TODAY },
  next(state, step) {
    const order = ['Previous month', 'Next month', state.stop!];
    if (step === 'press Tab') return { ...state, focus: tabFrom(order, state.focus, 1) };
    if (step === 'press Shift+Tab') return { ...state, focus: tabFrom(order, state.focus, -1) };
    if (step === 'click Previous') return turn(state, -1, 'Previous month', '2026-10', '2026-11', NAV.min);
    if (step === 'click Next') return turn(state, 1, 'Next month', '2026-10', '2026-11', NAV.min);
    // A key moves the day in focus, and the months turn to show it.
    if (!isMove(step) || !isDate(state.focus)) return state;
    const to = moved(state.focus, step, NAV.min, NAV.max);
    return { focus: to, month: monthOf(to), stop: to };
  },
  view: (body) => ({ focus: focusOf(body), month: monthShown(body), stop: stopOf(body) }),
};
const stepButtons = [click('Previous', button('previous')), click('Next', button('next'))];
const nav = (part: unknown) => ({
  component: 'calendar',
  mount: () => mount(navFixture, [part]),
  steps: [press('Tab'), press('Shift+Tab'), ...Object.keys(MOVES).map(press), ...stepButtons],
  model: navModel,
  invariants: INVARIANTS,
});

// ---- Picking one date ----

const PICK = { min: '2026-10-27', max: '2026-10-29' } as const;
const PICK_DATES = between(PICK.min, PICK.max);
const pickSteps = [
  press('Tab'),
  press('Shift+Tab'),
  press('ArrowLeft'),
  press('ArrowRight'),
  press('Enter'),
  press('Space'),
  ...[PICK.min, PICK.max].map((date) => click(date, dayNamed(date))),
];
const isPress = (step: string) => step === 'press Enter' || step === 'press Space';

interface PickState {
  readonly focus: string;
  readonly stop: string | null;
  readonly selected: readonly string[];
}
/** What a press on a day does to the selection. Everything else is the same in every mode. */
const pickModel = (initial: readonly string[], pick: (selected: readonly string[], date: string) => readonly string[]): Model<PickState> => ({
  initial: { focus: 'page', stop: initial[0] ?? TODAY, selected: initial },
  next(state, step) {
    const order = ['Previous month', 'Next month', state.stop!];
    if (step === 'press Tab') return { ...state, focus: tabFrom(order, state.focus, 1) };
    if (step === 'press Shift+Tab') return { ...state, focus: tabFrom(order, state.focus, -1) };
    if (step.startsWith('click ')) {
      const date = step.slice('click '.length);
      return { focus: date, stop: date, selected: pick(state.selected, date) };
    }
    // The months hold one window, so Previous and Next are disabled and a key on them does nothing.
    if (!isDate(state.focus)) return state;
    if (isPress(step)) return { ...state, selected: pick(state.selected, state.focus) };
    const to = moved(state.focus, step, PICK.min, PICK.max);
    return { ...state, focus: to, stop: to };
  },
  view: (body) => ({ focus: focusOf(body), stop: stopOf(body), selected: selectedOf(body) }),
});
const pickExploration = (fixture: string, model: Model<PickState>) => (part: unknown) => ({
  component: 'calendar',
  mount: () => mount(fixture, [part]),
  steps: pickSteps,
  model,
  invariants: INVARIANTS,
});
const BOUNDS = `${FIXED} min="${PICK.min}" max="${PICK.max}"`;

// `deselectable`: a second press on the selected date clears it.
const single = pickExploration(
  `<div t0Calendar aria-label="Appointment" ${BOUNDS} deselectable></div>`,
  pickModel([], (selected, date) => (selected[0] === date ? [] : [date])),
);
// Read-only: focus moves and the selection stays.
const readOnly = pickExploration(
  `<div t0Calendar aria-label="Payday" ${BOUNDS} defaultValue="${TODAY}" readOnly></div>`,
  pickModel([TODAY], (selected) => selected),
);
// Multiple: a press adds a date or takes it out, and the value stays sorted.
const multiple = pickExploration(
  `<div t0Calendar aria-label="Holidays" ${BOUNDS} mode="multiple"></div>`,
  pickModel([], (selected, date) => (selected.includes(date) ? selected.filter((other) => other !== date) : [...selected, date].sort())),
);

// ---- A range, by keys ----

// The fixture writes the value and the start being picked beside the calendar, so the model is
// compared with what the calendar holds as well as with the days it marks.
const rangeFixture = `
  <div t0Calendar #trip="t0Calendar" aria-label="Trip" ${BOUNDS} mode="range"></div>
  <p id="held">{{ trip.state().value?.toString() ?? 'none' }} from {{ trip.state().anchor ?? 'none' }}</p>`;

interface RangeState {
  readonly stop: string;
  /** The range the calendar holds, as `start,end`. */
  readonly value: string;
  /** The start while an end is being picked. */
  readonly anchor: string;
  /** The days marked as selected, from the first to the last. */
  readonly marked: readonly string[];
}
const span = (a: string, b: string) => (a < b ? between(a, b) : between(b, a));
// A range being picked is previewed from its start to the day in focus.
const markedBy = (stop: string, value: string, anchor: string) =>
  anchor !== 'none' ? span(anchor, stop) : value === 'none' ? [] : between(...(value.split(',') as [string, string]));
const ranged = (stop: string, value: string, anchor: string): RangeState => ({ stop, value, anchor, marked: markedBy(stop, value, anchor) });
const rangeModel: Model<RangeState> = {
  initial: ranged(TODAY, 'none', 'none'),
  next({ stop, value, anchor }, step) {
    // Escape drops the start and keeps the range that was there.
    if (step === 'press Escape') return ranged(stop, value, 'none');
    if (step === 'press Enter') {
      if (anchor === 'none') return ranged(stop, value, stop);
      const picked = span(anchor, stop);
      return ranged(stop, `${picked[0]},${picked.at(-1)}`, 'none');
    }
    return ranged(moved(stop, step, PICK.min, PICK.max), value, anchor);
  },
  view: (body) => {
    const [value, anchor] = body.querySelector('#held')!.textContent!.trim().split(' from ') as [string, string];
    const marked = selectedOf(body);
    const ends = days(body).filter((cell) => cell.hasAttribute('data-range-start') || cell.hasAttribute('data-range-end'));
    // The ends are the first and the last marked day, or the page is wrong and the lists differ.
    const framed =
      marked.length === 0
        ? ends.length === 0
        : days(body).find((cell) => cell.hasAttribute('data-range-start'))?.getAttribute('data-value') === marked[0] &&
          days(body).find((cell) => cell.hasAttribute('data-range-end'))?.getAttribute('data-value') === marked.at(-1);
    return { stop: focusOf(body), value, anchor, marked: framed ? marked : ['the ends are not the first and last marked day', ...marked] };
  },
};
const range = (part: unknown) => ({
  component: 'calendar',
  mount: () => mount(rangeFixture, [part]),
  // Focus starts on today, as it would for someone who tabbed back into the grid.
  start: [press('Shift+Tab')],
  steps: [press('ArrowLeft'), press('ArrowRight'), press('Enter'), press('Escape')],
  model: rangeModel,
  invariants: INVARIANTS,
  bound: { depth: 12 },
});

// ---- The dropdown caption ----

const DROP = { min: '2026-09-28', max: '2026-11-06' } as const;
const dropFixture = `<div t0Calendar aria-label="Birthday" captionLayout="dropdown" ${FIXED} min="${DROP.min}" max="${DROP.max}"></div>`;
const CHOICES = { September: '2026-09', October: '2026-10', November: '2026-11' } as const;
const monthSelect = (body: HTMLElement) => body.querySelector<HTMLSelectElement>('select[aria-label="Month"]');
const choose = (name: keyof typeof CHOICES): Step => ({
  name: `choose ${name}`,
  run: async (user, body) => void (await user.selectOptions(monthSelect(body)!, String(Number(CHOICES[name].slice(5))))),
});
const dropModel: Model<NavState> = {
  initial: { focus: 'page', month: '2026-10', stop: TODAY },
  next(state, step) {
    const order = ['Previous month', 'Next month', 'Month', 'Year', state.stop!];
    if (step === 'press Tab') return { ...state, focus: tabFrom(order, state.focus, 1) };
    if (step === 'press Shift+Tab') return { ...state, focus: tabFrom(order, state.focus, -1) };
    if (step === 'click Previous') return turn(state, -1, 'Previous month', '2026-09', '2026-11', DROP.min);
    if (step === 'click Next') return turn(state, 1, 'Next month', '2026-09', '2026-11', DROP.min);
    const month = CHOICES[step.slice('choose '.length) as keyof typeof CHOICES];
    return month === state.month ? { ...state, focus: 'Month' } : { focus: 'Month', month, stop: stopIn(month, DROP.min) };
  },
  view: (body) => ({ focus: focusOf(body), month: monthShown(body), stop: stopOf(body) }),
};
const dropdown = (part: unknown) => ({
  component: 'calendar',
  mount: () => mount(dropFixture, [part]),
  steps: [press('Tab'), press('Shift+Tab'), ...(Object.keys(CHOICES) as (keyof typeof CHOICES)[]).map(choose), ...stepButtons],
  model: dropModel,
  invariants: INVARIANTS,
});

const without = (binding: string) =>
  forkPart(
    Calendar,
    withTemplate((source) => source.replace(binding, '')),
  );

describe('Calendar rules: K4', { timeout: RULE_TIMEOUT_MS }, () => {
  it('K4: every state the keys and the month buttons reach over two months agrees with the model and keeps the invariants', async ({ task }) => {
    holds(task, await explore(nav(Calendar)));
  });

  it('K4: every reachable state of a single calendar with `deselectable` agrees with the model and keeps the invariants', async ({ task }) => {
    holds(task, await explore(single(Calendar)));
  });

  it('K4: every reachable state of a read-only calendar agrees with the model and keeps the invariants', async ({ task }) => {
    holds(task, await explore(readOnly(Calendar)));
  });

  it('K4: every reachable state of a multiple calendar agrees with the model and keeps the invariants', async ({ task }) => {
    holds(task, await explore(multiple(Calendar)));
  });

  it('K4: every state the keys reach in a range calendar agrees with the model and keeps the invariants', async ({ task }) => {
    holds(task, await explore(range(Calendar)));
  });

  it('K4: every state the Month select and the month buttons reach agrees with the model and keeps the invariants', async ({ task }) => {
    holds(task, await explore(dropdown(Calendar)));
  });

  it('catches a broken min: a Calendar that does not pass `min` to the ui-sdk calendar', async ({ task }) => {
    // Previous turns to September, which `min` forbids.
    catches(task, await explore(nav(without('[min]="min()"'))), /reference model: the model expects \{[^}]*"month":"2026-10"[^}]*\}, the page shows \{[^}]*"month":"2026-09"/);
  });

  it('catches a broken deselect: a Calendar that does not pass `deselectable` to the ui-sdk calendar', async ({ task }) => {
    catches(task, await explore(single(without('[deselectable]="deselectable()"'))), /reference model: the model expects \{[^}]*"selected":\[\]\}, the page shows \{[^}]*"selected":\["2026-10-2\d"\]/);
  });

  it('catches a broken read-only calendar: a Calendar that does not pass `readOnly` to the ui-sdk calendar', async ({ task }) => {
    catches(task, await explore(readOnly(without('[readOnly]="readOnly()"'))), /reference model: the model expects \{[^}]*"selected":\["2026-10-28"\]\}, the page shows \{[^}]*"selected":\["2026-10-2[79]"\]/);
  });

  it('catches a broken range: a CalendarDay whose button marks every selected day as the start of a range', async ({ task }) => {
    const BrokenDay = forkPart(
      CalendarDay,
      withTemplate((source) => source.replace('[attr.data-range-start]="state().rangeStart"', '[attr.data-range-start]="state().selected"')),
    );
    const BrokenGrid = forkPart(CalendarGrid, inside(CalendarDay, BrokenDay));
    catches(task, await explore(range(calendarWith(BrokenGrid))), /each day, its button and the grid agree.*the button of 2026-10-2\d has data-range-start="true", and its cell says false/);
  });
});
