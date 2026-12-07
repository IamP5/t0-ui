// K3 and K4 for input-otp.
//
// K3 property: for every combination of maxLength, first value, controlled value, disabled,
// readOnly, required and user class, the OTPInput renders the ui-sdk root with
// data-slot="otp-input" inside the t0 part, one textbox with its name and the native attributes of
// each state, and groups, slots and a separator that are hidden from assistive tech, each with its
// data-slot, the state attributes that match the inputs and the classes shadcn's input-otp.tsx
// gives it, with the user class on top. Three more products do the same for the inputs that reach
// the textbox (pattern, inputMode, autoComplete, name, form), for the three ways to name it, and
// for a user class and content on the inner parts.
// Harm: a code field that assistive tech and agents cannot name, a disabled or read-only field
// that looks editable, a slot that shows the wrong character, or a state a consumer cannot style.
// K3 scope: `textAlign` sets an inline style, which a contract does not read, and `controller` and
// `debug` take objects. input-otp.spec.ts covers the first two.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model, and the invariants hold in each. Harm: a code that changes while the field is
// read-only or disabled, a key that edits the wrong slot, a slot that shows a character the input
// does not hold, or a caret drawn where typing does not go.
// K4 scope: one fixture in jsdom, a form with an editable code of two digits, a read-only one, a
// disabled one and a Reset button. The typed characters are 1, 2 and the letter a, so the state
// space is finite. Not covered: paste, drop, autofill, undo and redo, a pattern other than digits,
// a controlled value, a canceled change, a controller, a Field around the input, right to left and
// what the form submits. jsdom has no layout, so a pointer lands on the input and not on one slot:
// where the caret goes after a click, and where focus lands after a press on a disabled input, are
// user-event's answers, not a browser's.
import { ariaSnapshot, click, explore, press, type Model } from '../../../testing/explore';
import { COMMON, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withTemplate } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { OTPInput, OTPInputGroup, OTPInputSeparator, OTPInputSlot } from './input-otp';

// A K3 test renders up to 192 inputs, and the K4 test mounts its fixture several hundred times.
// Beside other suites both pass the default five seconds, so they get more.
const RULE_TIMEOUT_MS = 120_000;

const imports = [OTPInput, OTPInputGroup, OTPInputSeparator, OTPInputSlot];

// ---- K3 ----------------------------------------------------------------------------------

// The classes of shadcn's input-otp.tsx with the `.cn-input-otp*` rules of style-nova.css, part by
// part, with the differences input-otp.meta.json records: `has-data-disabled:` for
// `data-disabled:` and `relative` on the root, `data-active:` for `data-[active=true]:` and the
// house motion tokens on the slot.
const ROOT = 'relative flex items-center has-disabled:opacity-50 has-data-disabled:cursor-not-allowed has-data-disabled:opacity-50 gap-2';
const GROUP =
  'flex items-center has-aria-invalid:ring-destructive/20 dark:has-aria-invalid:ring-destructive/40 has-aria-invalid:border-destructive rounded-lg has-aria-invalid:ring-3';
const SLOT =
  'relative flex items-center justify-center data-active:z-10 ' +
  'dark:bg-input/30 border-input data-active:border-ring data-active:ring-ring/50 data-active:aria-invalid:ring-destructive/20 dark:data-active:aria-invalid:ring-destructive/40 aria-invalid:border-destructive data-active:aria-invalid:border-destructive size-8 border-y border-r text-sm transition-all outline-none first:rounded-l-lg first:border-l last:rounded-r-lg data-active:ring-3 ' +
  'duration-motion-effects ease-motion-effects';
const SEPARATOR = "flex items-center [&_svg:not([class*='size-'])]:size-4";

const flag = (on: boolean | undefined) => (on ? '' : null);
const classes = (list: string, without?: string) => list.split(' ').filter((name) => name !== without);

// Two groups of two slots with a separator between them. The ui-sdk root holds them in this order,
// then the input.
const UI_ROOT = '[t0OTPInput] > [data-slot="otp-input"]';
const groupAt = (index: 0 | 1) => `${UI_ROOT} > [data-slot="otp-input-group"]:nth-child(${index === 0 ? 1 : 3})`;
const slotAt = (index: number) => `${groupAt(index < 2 ? 0 : 1)} > [data-slot="otp-input-slot"]:nth-child(${(index % 2) + 1})`;
const SEPARATOR_AT = `${UI_ROOT} > [data-slot="otp-input-separator"]`;
const INPUT_AT = `${UI_ROOT} > input[data-slot="otp-input-control"]`;
const layout = (group = '', slot = '', separator = '', content = '') => `
  <ng-template>
    <div t0OTPInputGroup ${group}><div t0OTPInputSlot [index]="0" ${slot}></div><div t0OTPInputSlot [index]="1" ${slot}></div></div>
    <div t0OTPInputSeparator ${separator}>${content}</div>
    <div t0OTPInputGroup ${group}><div t0OTPInputSlot [index]="2" ${slot}></div><div t0OTPInputSlot [index]="3" ${slot}></div></div>
  </ng-template>`;

const axes = {
  maxLength: [undefined, 4],
  defaultValue: [undefined, '12', '1234'],
  value: [undefined, '345'],
  disabled: [false, true],
  readOnly: [false, true],
  required: [false, true],
  userClass: [undefined, 'gap-4'],
} as const;
type Inputs = Combination<typeof axes>;

const template = ({ maxLength, defaultValue, value, disabled, readOnly, required, userClass }: Inputs) =>
  `<div t0OTPInput aria-label="Code" ${attrs({ maxLength, defaultValue, value, disabled, readOnly, required, class: userClass })}>${layout()}</div>`;

const parts = ({ maxLength, defaultValue, value, disabled, readOnly, required, userClass }: Inputs): PartContract[] => {
  // A controlled value wins over the first value, and the code has six characters unless told.
  const code = value ?? defaultValue ?? '';
  const length = maxLength ?? 6;
  const state = { 'data-disabled': flag(disabled), 'data-filled': flag(code.length > 0), 'data-complete': flag(code.length === length) };
  return [
    {
      part: 'OTPInput',
      selector: '[t0OTPInput]',
      classes: [...classes(ROOT, userClass && 'gap-2'), ...(userClass ? [userClass] : [])],
      absent: userClass ? ['gap-2'] : [],
    },
    { part: 'the ui-sdk root', selector: UI_ROOT, slot: 'otp-input', attributes: state, classes: ['contents'] },
    {
      part: 'the input',
      selector: INPUT_AT,
      role: 'textbox',
      name: 'Code',
      attributes: {
        type: 'text',
        'aria-label': 'Code',
        maxlength: String(length),
        autocomplete: 'one-time-code',
        inputmode: 'numeric',
        // A disabled input is disabled natively and leaves the tab order.
        disabled: flag(disabled),
        readonly: flag(readOnly),
        required: flag(required),
      },
    },
    { part: 'every OTPInputGroup', selector: `${UI_ROOT} > [data-slot="otp-input-group"]`, count: 2 },
    ...([0, 1] as const).map(
      (index): PartContract => ({
        part: `OTPInputGroup ${index}`,
        selector: groupAt(index),
        slot: 'otp-input-group',
        attributes: { 'aria-hidden': 'true', ...state },
        classes: classes(GROUP),
      }),
    ),
    { part: 'every OTPInputSlot', selector: `${UI_ROOT} [data-slot="otp-input-slot"]`, count: 4 },
    ...[0, 1, 2, 3].map(
      (index): PartContract => ({
        part: `OTPInputSlot ${index}`,
        selector: slotAt(index),
        slot: 'otp-input-slot',
        attributes: {
          'aria-hidden': 'true',
          'data-filled': flag(index < code.length),
          'data-disabled': flag(disabled),
          // Nothing has focus in the first render, so typing goes to no slot.
          'data-active': null,
          'data-fake-caret': null,
        },
        classes: classes(SLOT),
      }),
    ),
    {
      part: 'OTPInputSeparator',
      selector: SEPARATOR_AT,
      slot: 'otp-input-separator',
      attributes: { 'aria-hidden': 'true', 'data-disabled': flag(disabled) },
      classes: classes(SEPARATOR),
    },
    { part: 'the dash of the separator', selector: `${SEPARATOR_AT} > svg.lucide-minus`, attributes: { 'aria-hidden': 'true' } },
  ];
};

// What reaches the textbox. A first value of a letter and a digit shows which characters the
// pattern keeps: the ui-sdk OTP Input page says a value is filtered by the pattern like typing is.
// The `pattern` input is the axis `characters`: the pattern-check convention reads an axis named
// `pattern` as the option that runs ui-sdk's checkPattern, which this spec must not pass.
const fieldAxes = {
  characters: [undefined, 'digits', 'letters', 'alphanumeric'],
  inputMode: [undefined, 'text', 'tel'],
  autoComplete: [undefined, 'off'],
  name: [undefined, 'code'],
  form: [undefined, 'sign-in'],
} as const;
type FieldInputs = Combination<typeof fieldAxes>;
const fieldTemplate = ({ characters: pattern, ...rest }: FieldInputs) =>
  `<div t0OTPInput aria-label="Code" [maxLength]="4" defaultValue="a1" ${attrs({ ...rest, pattern })}>${layout()}</div>`;
const fieldParts = ({ characters: pattern = 'digits', inputMode, autoComplete, name, form }: FieldInputs): PartContract[] => {
  const kept = pattern === 'alphanumeric' ? 2 : 1;
  return [
    {
      part: 'the input',
      selector: INPUT_AT,
      role: 'textbox',
      name: 'Code',
      attributes: {
        // Digits ask for the numeric keyboard, and letters need the full one.
        inputmode: inputMode ?? (pattern === 'digits' ? 'numeric' : 'text'),
        autocomplete: autoComplete ?? 'one-time-code',
        name: name ?? null,
        form: form ?? null,
      },
    },
    ...[0, 1].map(
      (index): PartContract => ({
        part: `OTPInputSlot ${index}`,
        selector: slotAt(index),
        attributes: { 'data-filled': flag(index < kept) },
      }),
    ),
  ];
};

// The three inputs that name and describe the textbox.
const nameAxes = {
  ariaLabel: [undefined, 'Code'],
  ariaLabelledby: [undefined, 'title'],
  ariaDescribedby: [undefined, 'hint'],
} as const;
type NameInputs = Combination<typeof nameAxes>;
const nameTemplate = ({ ariaLabel, ariaLabelledby, ariaDescribedby }: NameInputs) =>
  `<h2 id="title">Door PIN</h2><p id="hint">Four digits.</p>
   <div t0OTPInput [maxLength]="4" ${attrs({ 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby, 'aria-describedby': ariaDescribedby })}>${layout()}</div>`;
const nameParts = ({ ariaLabel, ariaLabelledby, ariaDescribedby }: NameInputs): PartContract[] => [
  {
    part: 'the input',
    selector: INPUT_AT,
    role: 'textbox',
    // `aria-labelledby` wins over `aria-label` when a control has both.
    ...(ariaLabelledby ? { name: 'Door PIN' } : ariaLabel ? { name: 'Code' } : {}),
    attributes: {
      'aria-label': ariaLabel ?? null,
      'aria-labelledby': ariaLabelledby ?? null,
      'aria-describedby': ariaDescribedby ?? null,
    },
  },
  // The names go to the input, so the element the author wrote them on is not a second control.
  { part: 'the ui-sdk root', selector: UI_ROOT, attributes: { 'aria-label': null, 'aria-labelledby': null, 'aria-describedby': null } },
];

// A user class on each inner part, and content given to the separator in place of its dash.
const innerAxes = {
  groupClass: [undefined, 'rounded-none'],
  slotClass: [undefined, 'size-10'],
  separatorClass: [undefined, 'px-2'],
  separatorContent: [undefined, 'to'],
} as const;
type InnerInputs = Combination<typeof innerAxes>;
const innerTemplate = ({ groupClass, slotClass, separatorClass, separatorContent }: InnerInputs) =>
  `<div t0OTPInput aria-label="Code" [maxLength]="4">${layout(attrs({ class: groupClass }), attrs({ class: slotClass }), attrs({ class: separatorClass }), separatorContent)}</div>`;
const innerParts = ({ groupClass, slotClass, separatorClass, separatorContent }: InnerInputs): PartContract[] => [
  {
    part: 'OTPInputGroup 0',
    selector: groupAt(0),
    classes: [...classes(GROUP, groupClass && 'rounded-lg'), ...(groupClass ? [groupClass] : [])],
    absent: groupClass ? ['rounded-lg'] : [],
  },
  {
    part: 'OTPInputSlot 0',
    selector: slotAt(0),
    classes: [...classes(SLOT, slotClass && 'size-8'), ...(slotClass ? [slotClass] : [])],
    absent: slotClass ? ['size-8'] : [],
  },
  { part: 'OTPInputSeparator', selector: SEPARATOR_AT, classes: [...classes(SEPARATOR), ...(separatorClass ? [separatorClass] : [])] },
  { part: 'the dash of the separator', selector: `${SEPARATOR_AT} > svg.lucide-minus`, count: separatorContent ? 0 : 1 },
];

describe('OTPInput rules: K3', { timeout: RULE_TIMEOUT_MS }, () => {
  it('K3: holds its contract for every combination of length, value and state', async ({ task }) => {
    holds(task, await checkVariants({ component: 'input-otp', axes, imports, template, parts }));
  });

  it('K3: holds its contract for every combination of the inputs that reach the textbox', async ({ task }) => {
    holds(task, await checkVariants({ component: 'input-otp', axes: fieldAxes, imports, template: fieldTemplate, parts: fieldParts }));
  });

  it('K3: holds its contract for every combination of the inputs that name it', async ({ task }) => {
    holds(task, await checkVariants({ component: 'input-otp', axes: nameAxes, imports, template: nameTemplate, parts: nameParts }));
  });

  it('K3: holds its contract for every combination of a user class and content on the inner parts', async ({ task }) => {
    holds(task, await checkVariants({ component: 'input-otp', axes: innerAxes, imports, template: innerTemplate, parts: innerParts }));
  });

  it('catches a broken class binding: an OTPInputSlot that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(OTPInputSlot, withHost('[class]', undefined));
    const result = await checkVariants({ component: 'input-otp', axes, imports: swap(imports, OTPInputSlot, Broken), template, parts });
    catches(task, result, /OTPInputSlot 0 .*lacks the class border-input/);
  });

  it('catches a broken disabled input: an OTPInput that does not pass `disabled` to the ui-sdk root', async ({ task }) => {
    const Broken = forkPart(OTPInput, withTemplate((source) => source.replace('[disabled]="disabled()"', '')));
    const result = await checkVariants({ component: 'input-otp', axes, imports: swap(imports, OTPInput, Broken), template, parts });
    catches(task, result, /disabled=true, .*data-disabled is null, expected ""/);
  });

  it('catches a broken name: an OTPInput that does not pass `aria-label` to the ui-sdk root', async ({ task }) => {
    const Broken = forkPart(OTPInput, withTemplate((source) => source.replace('[aria-label]="ariaLabel()"', '')));
    const result = await checkVariants({
      component: 'input-otp',
      axes: nameAxes,
      imports: swap(imports, OTPInput, Broken),
      template: nameTemplate,
      parts: nameParts,
    });
    catches(task, result, /ariaLabel=Code, .*aria-label is null, expected "Code"/);
  });

  it('catches a broken separator: an OTPInputSeparator that draws no dash', async ({ task }) => {
    const Broken = forkPart(OTPInputSeparator, withTemplate(() => '<ng-content />'));
    const result = await checkVariants({
      component: 'input-otp',
      axes: innerAxes,
      imports: swap(imports, OTPInputSeparator, Broken),
      template: innerTemplate,
      parts: innerParts,
    });
    catches(task, result, /the dash of the separator \[.*separatorContent=unset\]: 0 elements match .*, expected 1/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const MAX = 2;
const two = `<ng-template><div t0OTPInputGroup><div t0OTPInputSlot [index]="0"></div><div t0OTPInputSlot [index]="1"></div></div></ng-template>`;
const fixture = `
  <form>
    <div t0OTPInput aria-label="Code" name="code" [maxLength]="${MAX}">${two}</div>
    <div t0OTPInput aria-label="Serial" [maxLength]="${MAX}" defaultValue="12" readOnly>${two}</div>
    <div t0OTPInput aria-label="Voucher" [maxLength]="${MAX}" defaultValue="12" disabled>${two}</div>
    <button type="reset">Reset</button>
  </form>`;

type Focus = 'page' | 'Code' | 'Serial' | 'Reset';
interface State {
  readonly focus: Focus;
  readonly code: string;
  readonly serial: string;
  readonly voucher: string;
  /** The slots of the focused input that typing goes to. */
  readonly active: readonly number[];
}

// The reference model is a native text field of at most two characters, with the two rules of the
// ui-sdk OTP Input page on top. A slot is active when it holds a selected character, or when it is
// the empty slot after the last character. And the selection is always one slot: an arrow, Home or
// End selects the character it lands on, so typing replaces it.
const slotAfter = (value: string, caret: number): number[] => [caret < value.length ? caret : Math.min(value.length, MAX - 1)];
// Tab into a text field selects all of its text.
const allOf = (value: string): number[] => (value.length ? [...value].map((_, index) => index) : [0]);
// The selection the active slots stand for, as the start and the end of a range of characters.
const rangeOf = (value: string, active: readonly number[]): [number, number] => {
  const start = active[0]!;
  const last = active.at(-1)!;
  return [start, last < value.length ? last + 1 : start];
};

const ORDER = ['Code', 'Serial', 'Reset'] as const;
const tabFrom = (focus: Focus, by: 1 | -1): Focus => {
  if (focus === 'page') return by === 1 ? ORDER[0] : ORDER.at(-1)!;
  return ORDER[ORDER.indexOf(focus) + by] ?? 'page';
};
const valueAt = (state: State, focus: Focus): string | undefined => (focus === 'Code' ? state.code : focus === 'Serial' ? state.serial : undefined);
const focusOn = (state: State, focus: Focus, select: (value: string) => number[]): State => {
  const value = valueAt(state, focus);
  return { ...state, focus, active: value === undefined ? [] : select(value) };
};

const model: Model<State> = {
  initial: { focus: 'Code', code: '', serial: '12', voucher: '12', active: [0] },
  next(state, step) {
    if (step === 'press Tab') return focusOn(state, tabFrom(state.focus, 1), allOf);
    if (step === 'press Shift+Tab') return focusOn(state, tabFrom(state.focus, -1), allOf);
    // A press puts the caret at the end of the text.
    if (step === 'click the Code input') return focusOn(state, 'Code', (value) => slotAfter(value, value.length));
    if (step === 'click the Serial input') return focusOn(state, 'Serial', (value) => slotAfter(value, value.length));
    // A press on a disabled input lands on the page.
    if (step === 'click the Voucher input') return focusOn(state, 'page', allOf);
    // A form reset returns the code to its first value. The other two never left theirs.
    if (step === 'click Reset') return { ...focusOn(state, 'Reset', allOf), code: '' };

    const value = valueAt(state, state.focus);
    if (value === undefined) return state;
    const [start, end] = rangeOf(value, state.active);
    const key = step.replace(/^press /, '');
    if (key === 'ArrowLeft') return { ...state, active: slotAfter(value, Math.max(0, start - 1)) };
    if (key === 'ArrowRight') return { ...state, active: slotAfter(value, end) };
    if (key === 'Home') return { ...state, active: slotAfter(value, 0) };
    if (key === 'End') return { ...state, active: slotAfter(value, value.length) };
    // The rest edit the text, which a read-only input refuses.
    if (state.focus !== 'Code') return state;
    if (key === '1' || key === '2') {
      const code = value.slice(0, start) + key + value.slice(end);
      return { ...state, code, active: slotAfter(code, start + 1) };
    }
    if (key === 'Backspace') {
      const from = start < end ? start : Math.max(0, start - 1);
      const code = value.slice(0, from) + value.slice(end);
      return code === value ? state : { ...state, code, active: slotAfter(code, from) };
    }
    // The letter a, which a code of digits ignores.
    return state;
  },
  view(body) {
    const field = (name: string) => body.querySelector<HTMLInputElement>(`input[aria-label="${name}"]`)!;
    const focused = body.ownerDocument.activeElement;
    const focus = (!focused || focused === body ? 'page' : (focused.getAttribute('aria-label') ?? focused.textContent?.trim())) as Focus;
    return {
      focus,
      code: field('Code').value,
      serial: field('Serial').value,
      voucher: field('Voucher').value,
      active: [...(focused?.parentElement?.querySelectorAll('[data-slot="otp-input-slot"]') ?? [])].flatMap((slot, index) =>
        slot.hasAttribute('data-active') ? [index] : [],
      ),
    };
  },
};

const slotsShowTheCode: Invariant = {
  name: 'the slots show the code the input holds, and a caret only where typing goes',
  check: ({ body }) => {
    for (const root of body.querySelectorAll('[data-slot="otp-input"]')) {
      const field = root.querySelector('input')!;
      const name = field.getAttribute('aria-label');
      for (const [index, slot] of [...root.querySelectorAll('[data-slot="otp-input-slot"]')].entries()) {
        const character = field.value[index] ?? '';
        const text = slot.textContent?.trim() ?? '';
        if (text !== character) return `${name} holds "${field.value}" and its slot ${index} shows "${text}"`;
        if (slot.hasAttribute('data-filled') !== (character !== '')) return `slot ${index} of ${name} shows "${text}" and its data-filled says otherwise`;
        const active = slot.hasAttribute('data-active');
        if (active && body.ownerDocument.activeElement !== field) return `slot ${index} of ${name} is active while the input has no focus`;
        const caret = slot.querySelector('div') !== null;
        if (caret !== (active && character === '')) return `slot ${index} of ${name} ${caret ? 'draws' : 'draws no'} caret, and it is ${active ? 'active' : 'not active'} and shows "${text}"`;
      }
    }
    return undefined;
  },
};

const search = (parts: readonly unknown[]) => ({
  component: 'input-otp',
  mount: () => mount(fixture, parts),
  // Focus starts on the code, as it would for someone who tabbed to it.
  start: [press('Tab')],
  steps: [
    press('Tab'),
    press('Shift+Tab'),
    // The keys the ui-sdk OTP Input page names, two digits and a character the pattern refuses.
    ...['1', '2', 'a', 'Backspace', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].map(press),
    ...['Code', 'Serial', 'Voucher'].map((name) => click(`the ${name} input`, (body) => body.querySelector(`input[aria-label="${name}"]`))),
    click('Reset', (body) => body.querySelector('button[type="reset"]')),
  ],
  model,
  invariants: [...COMMON, slotsShowTheCode],
  // The slots are hidden from assistive tech, so the default snapshot leaves out which is active.
  observe: (body: HTMLElement) => `${ariaSnapshot(body)}\nactive slots ${model.view(body).active.join(',')}`,
});

describe('OTPInput rules: K4', { timeout: RULE_TIMEOUT_MS }, () => {
  it('K4: every reachable state of a code, a read-only code and a disabled code in a form agrees with the model and keeps the invariants', async ({ task }) => {
    holds(task, await explore(search(imports)));
  });

  it('catches a broken read-only input: an OTPInput that does not pass `readOnly` to the ui-sdk root', async ({ task }) => {
    const Broken = forkPart(OTPInput, withTemplate((source) => source.replace('[readOnly]="readOnly()"', '')));
    catches(
      task,
      await explore(search(swap(imports, OTPInput, Broken))),
      /reference model: the model expects \{[^}]*"serial":"12"[^}]*\}, the page shows \{[^}]*"serial":"(?!12")/,
    );
  });

  it('catches a broken caret: an OTPInputSlot that draws its caret in every slot', async ({ task }) => {
    const Broken = forkPart(OTPInputSlot, withTemplate((source) => source.replace('@if (state().hasFakeCaret)', '@if (true)')));
    catches(task, await explore(search(swap(imports, OTPInputSlot, Broken))), /a caret only where typing goes: .* draws caret/);
  });
});
