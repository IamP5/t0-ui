// K3 and K4 for date-picker.
//
// K3 property: for every combination of value, disabled, read-only and required on the root, each
// part renders with its name, data-slot, state attributes and classes. Two more products cover the
// open calendar, with one and two months, both captions and a preset, and the trigger in each
// variant. A user class wins on each part. Harm: a date a screen reader cannot name, a
// button that stays usable on a disabled picker, or a Clear button that shows with nothing to clear.
// K3 scope: `mode="range"` and the inputs that ui-sdk only hands to its calendar are not in a
// product. date-picker.spec.ts covers range, the limits, locale, forms and the controller.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model, and the invariants hold in each. Harm: a picker that keeps its calendar open
// after a pick, a close or a Clear that loses focus, or a key that goes past `min` or `max`.
// K4 scope: one picker of 2026-10-15 to 2026-10-17 with one preset and a Clear button, between two
// page buttons, in jsdom, where Tab also reaches a Clear that CSS hides. Tab is pressed only while the calendar is closed. Not covered: typing,
// range mode, the sheet, a controlled value and a field around it (date-picker.spec.ts), and what
// CSS hides and moves, such as Clear with nothing to clear (verification/motion/date-picker.test.ts).
import {
  DatePickerClear as DatePickerClearPrimitive,
  DatePickerPreset as DatePickerPresetPrimitive,
} from '@ui-sdk/angular/date-picker';
import { InputGroup, InputGroupAddon } from '@/components/ui/input-group/input-group';
import { click, clickOutside, explore, press, type Model, type Step } from '../../../testing/explore';
import { COMMON, isHidden, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withTemplate, withoutHostDirective } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { scaled } from '../../../testing/timeouts';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import {
  DatePicker,
  DatePickerClear,
  DatePickerContent,
  DatePickerHint,
  DatePickerInput,
  DatePickerPreset,
  DatePickerTrigger,
} from './date-picker';

const imports = [
  DatePicker,
  DatePickerClear,
  DatePickerContent,
  DatePickerHint,
  DatePickerInput,
  DatePickerPreset,
  DatePickerTrigger,
  InputGroup,
  InputGroupAddon,
];

// ---- K3 ----------------------------------------------------------------------------------

const list = (classes: string) => classes.split(' ');
const flag = (on: boolean) => (on ? '' : null);
const part = (name: string) => `[data-slot="date-picker-${name}"]`;

const INPUT = 'min-w-0 flex-1 border-0 bg-transparent px-2.5 tabular-nums outline-none placeholder:text-muted-foreground';
const ICON_BUTTON = 'motion-press size-6 p-0 hover:bg-muted data-disabled:pointer-events-none data-disabled:opacity-50';
const CONTENT =
  'flex flex-col gap-0 rounded-lg bg-popover p-0 text-sm text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-hidden motion-presence motion-fade motion-zoom motion-slide origin-(--transform-origin) max-h-(--available-height) w-auto overflow-y-auto data-[presentation=sheet]:rounded-b-none';
const PRESET =
  'block h-7 w-fit max-w-full truncate rounded-4xl border border-border px-2.5 text-xs font-medium text-foreground motion-press hover:bg-muted/50 data-selected:bg-secondary data-selected:text-secondary-foreground disabled:pointer-events-none disabled:opacity-50';
const CALENDAR = 'group/calendar relative mx-auto flex w-fit flex-col gap-4 p-2 [--cell-size:--spacing(7)] md:flex-row';
const STEP = 'z-10 size-(--cell-size) p-0 select-none data-disabled:opacity-50';
const ROW = 'flex w-0 min-w-full flex-wrap gap-1.5 border-t p-2 empty:hidden in-data-[presentation=sheet]:justify-center';

const DATE = '2026-10-16';
const stateAxes = {
  defaultValue: [undefined, DATE],
  disabled: [false, true],
  readOnly: [false, true],
  required: [false, true],
} as const;
type StateInputs = Combination<typeof stateAxes>;
const stateRule = {
  component: 'date-picker',
  axes: stateAxes,
  imports,
  template: (inputs: StateInputs) => `
    <div t0DatePicker today="${DATE}" ${attrs(inputs)}>
      <ng-template>
        <div t0InputGroup>
          <input t0DatePickerInput aria-label="Due date" />
          <div t0InputGroupAddon align="inline-end"><button t0DatePickerClear></button><button t0DatePickerTrigger></button></div>
        </div>
        <span t0DatePickerHint></span>
        <div t0DatePickerContent></div>
      </ng-template>
    </div>`,
  parts: ({ defaultValue, disabled, readOnly }: StateInputs): PartContract[] => [
    {
      part: 'DatePicker',
      selector: '[t0DatePicker] > [data-slot="date-picker"]',
      slot: 'date-picker',
      attributes: { 'data-disabled': flag(disabled), 'data-closed': '', 'data-mode': 'single' },
      classes: list('flex w-full min-w-0 flex-col gap-2'),
    },
    {
      part: 'DatePickerInput',
      selector: part('input'),
      role: 'textbox',
      name: 'Due date',
      attributes: { disabled: flag(disabled), readonly: flag(readOnly), 'aria-invalid': null },
      classes: list(INPUT),
    },
    {
      part: 'DatePickerClear',
      selector: part('clear'),
      role: 'button',
      name: 'Clear date',
      attributes: { type: 'button', 'data-empty': flag(defaultValue === undefined), 'data-invalid': null, disabled: flag(disabled || readOnly) },
      classes: [...list(ICON_BUTTON), 'data-empty:not-data-invalid:invisible', 'data-empty:not-data-invalid:opacity-0', 'disabled:opacity-50'],
    },
    {
      part: 'DatePickerTrigger',
      selector: part('trigger'),
      role: 'button',
      name: defaultValue ? 'Choose date, Friday, October 16, 2026' : 'Choose date',
      attributes: { type: 'button', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', disabled: flag(disabled) },
      classes: list(ICON_BUTTON),
    },
    { part: 'the icon of the trigger', selector: `${part('trigger')} > svg[lucideCalendar]`, attributes: { 'aria-hidden': 'true' } },
    { part: 'the icon of Clear', selector: `${part('clear')} > svg[lucideX]`, attributes: { 'aria-hidden': 'true' } },
    { part: 'DatePickerHint', selector: part('hint'), slot: 'date-picker-hint', classes: list('text-sm leading-normal font-normal text-muted-foreground') },
    { part: 'DatePickerContent', selector: part('content'), slot: 'date-picker-content', attributes: { hidden: '', align: null }, classes: list(CONTENT) },
  ],
};

const openAxes = { months: [undefined, 2], captionLayout: [undefined, 'label', 'dropdown'], presets: [false, true] } as const;
type OpenInputs = Combination<typeof openAxes>;
const openRule = {
  component: 'date-picker',
  axes: openAxes,
  imports,
  template: ({ months, captionLayout, presets }: OpenInputs) => `
    <div t0DatePicker defaultOpen today="${DATE}" defaultValue="${DATE}" ${attrs({ months })}>
      <ng-template>
        <input t0DatePickerInput aria-label="Due date" />
        <div t0DatePickerContent ${attrs({ captionLayout })}>${
          presets ? `<button t0DatePickerPreset value="${DATE}">Today</button><button t0DatePickerPreset value="2026-10-17">Tomorrow</button>` : ''
        }</div>
      </ng-template>
    </div>`,
  parts: ({ months, captionLayout, presets }: OpenInputs): PartContract[] => [
    { part: 'DatePickerContent', selector: part('content'), role: 'dialog', name: 'Choose date', attributes: { hidden: null, 'data-presentation': 'popover' }, classes: list(CONTENT) },
    { part: 'the calendar', selector: `${part('content')} > div:has([data-slot="calendar-grid"])`, classes: list(CALENDAR) },
    { part: 'Previous', selector: '[data-slot="calendar-previous"]', role: 'button', name: 'Previous month', attributes: { type: 'button' }, classes: list(STEP) },
    { part: 'Next', selector: '[data-slot="calendar-next"]', role: 'button', name: 'Next month', attributes: { type: 'button' }, classes: list(STEP) },
    ...['October 2026', ...(months ? ['November 2026'] : [])].map((name) => ({
      part: `the grid of ${name}`,
      selector: `[data-slot="calendar-grid"][aria-label="${name}"]`,
      role: 'grid',
      name,
    })),
    {
      part: 'the chosen day',
      selector: `[data-slot="calendar-day"][data-value="${DATE}"]`,
      role: 'gridcell',
      name: 'Friday, October 16, 2026',
      attributes: { 'data-selected': '' },
    },
    ...(captionLayout === 'dropdown'
      ? [{ part: 'the month select', selector: '[data-slot="calendar-month-select"]', role: 'combobox', name: 'Month' }]
      : [{ part: 'the heading', selector: '[data-slot="calendar-heading"]', role: 'heading', name: months ? /^October.*November 2026$/ : 'October 2026' }]),
    ...(presets
      ? [
          { part: 'the row of presets', selector: `${part('content')} > div:has(${part('preset')})`, classes: list(ROW) },
          { part: 'DatePickerPreset', selector: `${part('preset')}:first-child`, role: 'button', name: 'Today', attributes: { type: 'button', 'aria-pressed': 'true', 'data-selected': '' }, classes: list(PRESET) },
          { part: 'DatePickerPreset', selector: `${part('preset')}:last-child`, role: 'button', name: 'Tomorrow', attributes: { 'aria-pressed': 'false', 'data-selected': null } },
        ]
      : []),
  ],
};

const triggerAxes = { variant: [undefined, 'ghost', 'outline'] } as const;
const triggerRule = {
  component: 'date-picker',
  axes: triggerAxes,
  imports,
  template: (inputs: Combination<typeof triggerAxes>) => `<div t0DatePicker><ng-template><button t0DatePickerTrigger ${attrs(inputs)}></button></ng-template></div>`,
  parts: ({ variant }: Combination<typeof triggerAxes>): PartContract[] => [
    {
      part: 'DatePickerTrigger',
      selector: part('trigger'),
      role: 'button',
      name: 'Choose date',
      attributes: { 'data-empty': flag(variant === 'outline') },
      classes: list(variant === 'outline' ? 'motion-press h-8 border border-border bg-background px-2.5 justify-between font-normal data-empty:text-[color:color-mix(in_oklab,var(--muted-foreground),var(--foreground)_20%)]' : ICON_BUTTON),
      absent: variant === 'outline' ? ['size-6', 'justify-center', 'font-medium'] : ['h-8'],
    },
  ],
};

const lookAxes = { own: [false, true] } as const;
const LOOKS = [
  ['DatePicker', '[data-slot="date-picker"]', 'gap-2', 'gap-5'],
  ['DatePickerInput', part('input'), 'px-2.5', 'px-6'],
  ['DatePickerClear', part('clear'), 'size-6', 'size-8'],
  ['DatePickerTrigger', part('trigger'), 'size-6', 'size-8'],
  ['DatePickerHint', part('hint'), 'text-sm', 'text-xs'],
  ['DatePickerContent', part('content'), 'p-0', 'p-3'],
  ['DatePickerPreset', part('preset'), 'h-7', 'h-9'],
] as const;
const lookRule = {
  component: 'date-picker',
  axes: lookAxes,
  imports,
  template: ({ own }: Combination<typeof lookAxes>) => {
    const look = (name: string) => attrs({ class: own ? LOOKS.find(([part]) => part === name)![3] : undefined });
    return `
      <div t0DatePicker ${look('DatePicker')}>
        <ng-template>
          <input t0DatePickerInput aria-label="Due date" ${look('DatePickerInput')} />
          <button t0DatePickerClear ${look('DatePickerClear')}></button><button t0DatePickerTrigger ${look('DatePickerTrigger')}></button>
          <span t0DatePickerHint ${look('DatePickerHint')}></span>
          <div t0DatePickerContent ${look('DatePickerContent')}><button t0DatePickerPreset value="${DATE}" ${look('DatePickerPreset')}>Today</button></div>
        </ng-template>
      </div>`;
  },
  parts: ({ own }: Combination<typeof lookAxes>): PartContract[] =>
    LOOKS.map(([name, selector, ours, theirs]) => ({ part: name, selector, classes: [own ? theirs : ours], absent: own ? [ours] : [] })),
};

describe('DatePicker rules: K3', { timeout: scaled(60_000) }, () => {
  it('K3: every part holds its contract for every combination of value and state inputs', async ({ task }) => {
    holds(task, await checkVariants(stateRule));
  });

  it('K3: the open calendar is named and drawn for every number of months, caption and presets', async ({ task }) => {
    holds(task, await checkVariants(openRule));
  });

  it('K3: the trigger is an icon button, or a button with a border', async ({ task }) => {
    holds(task, await checkVariants(triggerRule));
  });

  it('K3: a user class wins on each part', async ({ task }) => {
    holds(task, await checkVariants(lookRule));
  });

  it('catches a broken name: a DatePickerClear with no `aria-label`', async ({ task }) => {
    const Broken = forkPart(DatePickerClear, withHost('aria-label', undefined));
    const result = await checkVariants({ ...stateRule, imports: swap(imports, DatePickerClear, Broken) });
    catches(task, result, /DatePickerClear .*Clear date/);
  });

  it('catches a broken calendar: a DatePickerContent that draws one month whatever `months` is', async ({ task }) => {
    const Broken = forkPart(
      DatePickerContent,
      withTemplate((template) => template.replace('of offsets()', 'of [0]')),
    );
    const result = await checkVariants({ ...openRule, imports: swap(imports, DatePickerContent, Broken) });
    catches(task, result, /the grid of November 2026 \[months=2, /);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const fixture = `
  <button>Before</button>
  <div t0DatePicker today="${DATE}" min="2026-10-15" max="2026-10-17" defaultValue="${DATE}">
    <ng-template>
      <input t0DatePickerInput aria-label="Due date" />
      <button t0DatePickerClear></button>
      <button t0DatePickerTrigger aria-label="Choose"></button>
      <div t0DatePickerContent><button t0DatePickerPreset value="2026-10-17">Tomorrow</button></div>
    </ng-template>
  </div>
  <button>After</button>`;

const at = (name: string) => (body: HTMLElement) => body.querySelector(part(name));
const isOpen = (body: HTMLElement) => !isHidden(at('content')(body)!);
const active = (body: HTMLElement) => body.ownerDocument.activeElement!;

// The reference model, from the date picker page of ui-sdk and the WAI-ARIA date picker dialog
// pattern. The trigger opens the calendar with focus on the chosen day, or on today. The arrows move
// between the days of the window and stop at its ends. A pick, a preset and Escape close it with
// focus on the trigger. Clear empties the field and takes focus to it.
type Focus = 'page' | 'Before' | 'Due date' | 'Clear date' | 'Choose' | 'After' | '15' | '16' | '17';
type Day = '15' | '16' | '17';
interface State {
  readonly value: Day | '';
  readonly open: boolean;
  readonly focus: Focus;
}
const ORDER: readonly Focus[] = ['page', 'Before', 'Due date', 'Clear date', 'Choose', 'After'];
const tab = (focus: Focus, by: 1 | -1): Focus => ORDER[(ORDER.indexOf(focus) + by + ORDER.length) % ORDER.length]!;
const isDay = (focus: Focus): focus is Day => /^\d/.test(focus);
const move = (focus: Day, by: 1 | -1) => String(Math.min(17, Math.max(15, Number(focus) + by))) as Day;

const model: Model<State> = {
  initial: { value: '16', open: false, focus: 'Before' },
  next(state, step) {
    const opened: State = { ...state, open: true, focus: state.value || '16' };
    const closed: State = { ...state, open: false, focus: 'Choose' };
    if (step === 'click the trigger') return state.open ? closed : opened;
    if (step === 'click Tomorrow') return { ...closed, value: '17' };
    if (step === 'click Clear') return { value: '', open: false, focus: 'Due date' };
    if (step === 'press Tab') return { ...state, focus: tab(state.focus, 1) };
    if (step === 'press Shift+Tab') return { ...state, focus: tab(state.focus, -1) };
    if (step === 'click outside') return state.open ? closed : { ...state, focus: 'page' };
    if (step === 'press Escape') return state.open ? closed : state;
    if (step === 'press Enter') {
      if (isDay(state.focus)) return { ...closed, value: state.focus };
      if (state.focus === 'Choose') return opened;
      return state.focus === 'Clear date' ? { ...state, value: '', focus: 'Due date' } : state;
    }
    return isDay(state.focus) ? { ...state, focus: move(state.focus, step === 'press ArrowRight' ? 1 : -1) } : state;
  },
  view(body) {
    const focus = active(body);
    const name = focus.getAttribute('data-value')?.slice(-2) ?? focus.getAttribute('aria-label') ?? focus.textContent!.trim();
    return {
      value: (at('input')(body) as HTMLInputElement).value.slice(3, 5) as Day | '',
      open: isOpen(body),
      focus: (focus === body ? 'page' : name) as Focus,
    };
  },
};

const partsSayTheValue: Invariant = {
  name: 'the calendar, the preset and Clear agree with the field',
  check: ({ body }) => {
    const text = (at('input')(body) as HTMLInputElement).value;
    const days = [...body.querySelectorAll('[data-slot="calendar-day"][data-selected]')].map((day) => day.getAttribute('data-value')!.slice(-2));
    if (body.querySelector('[data-slot="calendar-grid"]') && days.join() !== text.slice(3, 5)) return `the field holds "${text}" and the calendar marks "${days.join()}"`;
    if (at('clear')(body)!.hasAttribute('data-empty') !== (text === '')) return `the field holds "${text}" and Clear says ${text ? 'there is nothing to clear' : 'there is a date'}`;
    const pressed = at('preset')(body)!.getAttribute('aria-pressed');
    return pressed === String(text.slice(3, 5) === '17') ? undefined : `the field holds "${text}" and the preset has aria-pressed ${pressed}`;
  },
};

const whileClosed = (step: Step): Step => ({ ...step, enabled: (body) => !isOpen(body) });
const exploration = (parts: readonly unknown[]) => ({
  component: 'date-picker',
  mount: () => mount(fixture, parts),
  start: [press('Tab')],
  steps: [
    ...['Tab', 'Shift+Tab'].map((key) => whileClosed(press(key))),
    ...['ArrowRight', 'ArrowLeft', 'Enter', 'Escape'].map(press),
    click('the trigger', at('trigger')),
    { ...click('Tomorrow', at('preset')), enabled: isOpen },
    // With nothing to clear the button is not there to press.
    { ...click('Clear', at('clear')), enabled: (body: HTMLElement) => !isOpen(body) && !at('clear')(body)!.hasAttribute('data-empty') },
    clickOutside(),
  ],
  model,
  invariants: [...COMMON, partsSayTheValue],
});

describe('DatePicker rules: K4', { timeout: scaled(120_000) }, () => {
  it('K4: every reachable state agrees with the model, and every part says the same date', async ({ task }) => {
    holds(task, await explore(exploration(imports)));
  });

  it('catches a broken Clear: a DatePickerClear that does not host the ui-sdk one', async ({ task }) => {
    const Broken = forkPart(DatePickerClear, (config) => ({
      ...withoutHostDirective(DatePickerClearPrimitive)(config),
      host: { ...config.host, 'data-slot': 'date-picker-clear', type: 'button' },
      providers: [{ provide: DatePickerClearPrimitive, useValue: {} }],
    }));
    const result = await explore(exploration(swap(imports, DatePickerClear, Broken)));
    catches(task, result, /reference model: the model expects \{"value":"",[\s\S]*click Clear/);
  });

  it('catches a broken preset: a DatePickerPreset that does not host the ui-sdk one', async ({ task }) => {
    const Broken = forkPart(DatePickerPreset, (config) => ({
      ...withoutHostDirective(DatePickerPresetPrimitive)(config),
      host: { ...config.host, 'data-slot': 'date-picker-preset', type: 'button', 'aria-pressed': 'false' },
      providers: [{ provide: DatePickerPresetPrimitive, useValue: {} }],
    }));
    const result = await explore(exploration(swap(imports, DatePickerPreset, Broken)));
    catches(task, result, /reference model: the model expects \{"value":"17",[\s\S]*click Tomorrow/);
  });
});
