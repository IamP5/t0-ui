// K3 and K4 for questionnaire.
//
// K3 property: for every combination of each part's finite inputs, the part renders with its role,
// name, data-slot, attributes and classes. Harm: a choice that never shows as chosen, an action
// that stays on screen on an item it does not apply to, or an error an assistive technology never
// reads.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model, and the invariants hold in each. Harm: a required item a person can pass
// without an answer, a skip that is lost, a submit that reports the wrong answers, or a keyboard
// user whose focus stays in an item that is no longer shown.
// K4 scope: two fixtures in jsdom, each alone and again with its items in `t0QuestionnaireItems`,
// where an item that is not shown is inert and not `hidden`. Each has a required item of one answer and an optional item of
// several. The first is driven by the pointer and by the field: a radio, a typed answer, a
// checkbox, a skip, and Previous, Next and Submit. The second is driven by keys: Tab, the arrows,
// Enter, Space and a letter shortcut, with where focus is in every state. A submit ends a run.
// Not covered: the arrow keys while focus is on a radio, which ui-sdk's RadioGroup owns, a
// controlled `item`, a canceled move, a form reset, `items` as data, number shortcuts, Control+Enter,
// a disabled item or choice, right to left (questionnaire.spec.ts tests these), an IME, layout,
// and what the classes paint in each state.
import { JsonPipe } from '@angular/common';
import { buttonVariants, type ButtonSize, type ButtonVariant } from '@/components/ui/button/button';
import { cn, override } from '@/lib/utils';
import { click, explore, press, type Model, type Step } from '../../../testing/explore';
import { COMMON, isHidden } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withTemplate } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoiceDescription,
  QuestionnaireChoices,
  QuestionnaireChoicesMultiple,
  QuestionnaireDescription,
  QuestionnaireError,
  QuestionnaireInput,
  QuestionnaireItem,
  QuestionnaireItems,
  QuestionnaireNext,
  QuestionnairePrevious,
  QuestionnaireProgress,
  QuestionnaireSkip,
  QuestionnaireSubmit,
  QuestionnaireTitle,
  type QuestionnaireShortcuts,
} from './questionnaire';
import { scaled } from '../../../testing/timeouts';

const imports = [
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoiceDescription,
  QuestionnaireChoices,
  QuestionnaireChoicesMultiple,
  QuestionnaireDescription,
  QuestionnaireError,
  QuestionnaireInput,
  QuestionnaireItem,
  QuestionnaireItems,
  QuestionnaireNext,
  QuestionnairePrevious,
  QuestionnaireProgress,
  QuestionnaireSkip,
  QuestionnaireSubmit,
  QuestionnaireTitle,
];

const tokens = (classes: string) => classes.split(' ').filter(Boolean);
const SHORTCUTS = [undefined, ...allOf<QuestionnaireShortcuts>()(['letters', 'numbers'])] as const;
const shortcutAt = (shortcuts: QuestionnaireShortcuts | undefined, at: number) =>
  shortcuts === undefined ? null : shortcuts === 'letters' ? 'AB'[at]! : '12'[at]!;

// ---- K3 ----------------------------------------------------------------------------------

const singleAxes = {
  shortcuts: SHORTCUTS,
  required: [undefined, true],
  invalid: [undefined, true],
  defaultValue: [undefined, 'blue'],
  disabled: [undefined, true],
  userClass: [undefined, 'gap-6'],
} as const;
type SingleInputs = Combination<typeof singleAxes>;
const singleTemplate = ({ shortcuts, required, invalid, defaultValue, disabled, userClass }: SingleInputs) => `
  <form t0Questionnaire aria-label="Order" ${attrs({ shortcuts, class: userClass })}>
    <div t0QuestionnaireProgress ${attrs({ class: userClass })}></div>
    <fieldset t0QuestionnaireItem name="color" ${attrs({ required, invalid, class: userClass })}>
      <legend t0QuestionnaireTitle ${attrs({ class: userClass })}>Which color?</legend>
      <p t0QuestionnaireDescription ${attrs({ class: userClass })}>Pick one.</p>
      <div t0QuestionnaireChoices ${attrs({ defaultValue, class: userClass })}>
        <label t0QuestionnaireChoice value="red" ${attrs({ class: userClass })}>Red</label>
        <label t0QuestionnaireChoice value="blue" ${attrs({ disabled })}>
          Blue <span t0QuestionnaireChoiceDescription ${attrs({ class: userClass })}>Like the sea.</span>
        </label>
        <div t0QuestionnaireInput aria-label="Another color" ${attrs({ class: userClass, inputClass: userClass })}></div>
      </div>
      <p t0QuestionnaireError ${attrs({ class: userClass })}></p>
    </fieldset>
    <div t0QuestionnaireActions ${attrs({ class: userClass })}></div>
  </form>`;
const singleParts = ({ shortcuts, required, invalid, defaultValue, disabled, userClass }: SingleInputs): PartContract[] => {
  const user = userClass ? [userClass] : [];
  const replaced = (name: string) => (userClass ? [name] : []);
  const flag = (on: unknown) => (on ? '' : null);
  const blueShortcut = disabled ? null : shortcutAt(shortcuts, 1);
  return [
    {
      part: 'Questionnaire',
      selector: 'form',
      role: 'form',
      name: 'Order',
      slot: 'questionnaire',
      attributes: { novalidate: '', 'data-current': '1', 'data-total': '1', 'data-first': '', 'data-last': '', 'data-shortcuts': shortcuts ?? null },
      classes: ['flex', 'w-full', 'min-w-0', 'flex-col', ...user],
      absent: replaced('gap-4'),
    },
    {
      part: 'QuestionnaireProgress',
      selector: '[data-slot="questionnaire-progress"]',
      attributes: { 'data-current': '1', 'data-total': '1', 'data-first': '', 'data-last': '' },
      classes: ['min-h-[1lh]', 'w-fit', 'text-xs', 'font-medium', 'text-muted-foreground', 'tabular-nums', ...user],
    },
    {
      part: 'QuestionnaireProgress bar',
      selector: '[data-slot="questionnaire-progress"] > [data-slot="progress"]',
      role: 'progressbar',
      name: 'Questionnaire progress',
      attributes: { 'aria-valuenow': '1', 'aria-valuemin': '0', 'aria-valuemax': '1', 'aria-valuetext': 'Question 1 of 1' },
    },
    {
      part: 'QuestionnaireItem',
      selector: 'fieldset',
      role: 'group',
      name: 'Which color?',
      slot: 'questionnaire-item',
      attributes: {
        tabindex: '-1',
        hidden: null,
        inert: null,
        'data-active': '',
        'data-status': defaultValue ? 'answered' : 'unanswered',
        'data-required': flag(required),
        'data-invalid': flag(invalid),
        'aria-invalid': invalid ? 'true' : null,
        'data-multiple': null,
        'data-disabled': null,
      },
      classes: ['flex', 'min-w-0', 'flex-col', 'border-0', 'p-0', 'outline-none', ...user],
      absent: replaced('gap-4'),
    },
    {
      part: 'QuestionnaireTitle',
      selector: 'legend',
      slot: 'questionnaire-title',
      classes: ['font-heading', 'text-base', 'leading-snug', 'font-medium', 'text-pretty', ...user],
    },
    {
      part: 'QuestionnaireDescription',
      selector: '[data-slot="questionnaire-description"]',
      slot: 'questionnaire-description',
      classes: ['text-sm', 'text-pretty', 'text-muted-foreground', ...user],
    },
    {
      part: 'QuestionnaireChoices',
      selector: '[data-questionnaire="choices"]',
      role: 'radiogroup',
      name: 'Which color?',
      slot: 'radio-group',
      attributes: { 'data-shortcuts': shortcuts ?? null },
      classes: ['group/questionnaire-choices', 'grid', 'min-w-0', ...user],
      absent: replaced('gap-2'),
    },
    {
      part: 'QuestionnaireChoice',
      selector: 'label[value="red"]',
      slot: 'questionnaire-choice',
      attributes: {
        'data-type': 'radio',
        'data-checked': null,
        'data-unchecked': '',
        'data-disabled': null,
        'data-invalid': flag(invalid),
        'data-shortcut': shortcutAt(shortcuts, 0),
      },
      classes: [
        'group/questionnaire-choice',
        'relative',
        'flex',
        'min-h-11',
        'cursor-pointer',
        'rounded-lg',
        'border',
        'border-input',
        'duration-motion-effects',
        'has-[>button:focus-visible]:ring-3',
        'data-checked:bg-muted',
        'data-disabled:opacity-50',
        'data-invalid:border-destructive',
        ...user,
      ],
      absent: replaced('gap-2.5'),
    },
    {
      part: 'QuestionnaireChoice control',
      selector: 'label[value="red"] > [data-questionnaire="choice-input"]',
      role: 'radio',
      name: 'Red',
      slot: 'radio',
      attributes: { 'aria-checked': 'false', 'aria-keyshortcuts': shortcutAt(shortcuts, 0), 'aria-disabled': null },
      classes: ['absolute', 'inset-0', 'z-10', 'size-full', 'cursor-pointer', 'opacity-0'],
    },
    {
      part: 'QuestionnaireChoice indicator',
      selector: 'label[value="red"] > [data-slot="questionnaire-choice-indicator"]',
      attributes: { 'aria-hidden': 'true' },
      classes: [
        'pointer-events-none',
        'size-4',
        'shrink-0',
        'border',
        'border-input',
        'group-data-checked/questionnaire-choice:bg-primary',
        'group-data-checked/questionnaire-choice:text-primary-foreground',
        'group-data-[type=radio]/questionnaire-choice:rounded-full',
      ],
    },
    {
      part: 'QuestionnaireChoice dot',
      selector: 'label[value="red"] [data-slot="questionnaire-choice-indicator-dot"]',
      classes: ['hidden', 'size-2', 'rounded-full', 'bg-primary-foreground', 'group-data-checked/questionnaire-choice:block', 'group-data-[type=checkbox]/questionnaire-choice:hidden'],
    },
    {
      part: 'QuestionnaireChoice check',
      selector: 'label[value="red"] [data-slot="questionnaire-choice-indicator-check"]',
      classes: ['hidden', 'size-3.5', 'group-data-checked/questionnaire-choice:block', 'group-data-[type=radio]/questionnaire-choice:hidden'],
    },
    {
      part: 'QuestionnaireChoice shortcut',
      selector: 'label[value="red"] > [data-slot="questionnaire-choice-shortcut"]',
      classes: ['pointer-events-none', 'ms-auto', 'hidden', 'size-5', 'font-mono', 'text-muted-foreground', 'bg-background', 'group-data-[shortcut]/questionnaire-choice:inline-flex'],
    },
    {
      part: 'QuestionnaireChoice, second',
      selector: 'label[value="blue"]',
      slot: 'questionnaire-choice',
      attributes: {
        'data-type': 'radio',
        'data-checked': flag(defaultValue),
        'data-unchecked': flag(!defaultValue),
        'data-disabled': flag(disabled),
        'data-shortcut': blueShortcut,
      },
    },
    {
      part: 'QuestionnaireChoice control, second',
      selector: 'label[value="blue"] > [data-questionnaire="choice-input"]',
      role: 'radio',
      name: 'Blue Like the sea.',
      slot: 'radio',
      attributes: { 'aria-checked': defaultValue ? 'true' : 'false', 'aria-keyshortcuts': blueShortcut, 'aria-disabled': disabled ? 'true' : null },
    },
    {
      part: 'QuestionnaireChoiceDescription',
      selector: '[data-slot="questionnaire-choice-description"]',
      slot: 'questionnaire-choice-description',
      classes: ['text-muted-foreground', ...user],
    },
    {
      part: 'QuestionnaireInput',
      selector: '[data-slot="questionnaire-input-wrapper"]',
      slot: 'questionnaire-input-wrapper',
      classes: ['group/questionnaire-input', 'relative', 'w-full', 'min-w-0', ...user],
    },
    {
      part: 'QuestionnaireInput field',
      selector: '[data-slot="questionnaire-input-wrapper"] > [data-questionnaire="input"]',
      role: 'textbox',
      name: 'Another color',
      slot: 'input',
      attributes: { name: 'color', type: 'text', 'data-empty': '', 'data-filled': null, 'aria-invalid': invalid ? 'true' : null, 'data-invalid': flag(invalid) },
      classes: ['h-8', 'min-h-11', 'w-full', 'rounded-lg', 'border', 'border-input', 'text-base', 'duration-motion-effects', 'placeholder:text-muted-foreground', 'md:text-sm', ...user],
    },
    {
      part: 'QuestionnaireError',
      selector: '[data-slot="questionnaire-error"]',
      slot: 'questionnaire-error',
      ...(invalid ? { role: 'alert' } : {}),
      attributes: { role: 'alert', hidden: invalid ? null : '', 'data-invalid': flag(invalid) },
      classes: ['mt-2', 'text-sm', 'text-destructive', ...user],
    },
    {
      part: 'QuestionnaireActions',
      selector: '[data-slot="questionnaire-actions"]',
      slot: 'questionnaire-actions',
      classes: ['grid', 'min-h-11', 'w-full', 'grid-cols-[minmax(0,1fr)_auto_auto]', 'items-center', 'sm:min-h-8', ...user],
      absent: replaced('gap-2'),
    },
  ];
};

const multipleAxes = {
  shortcuts: SHORTCUTS,
  defaultChecked: [undefined, true],
  disabled: [undefined, true],
  invalid: [undefined, true],
  userClass: [undefined, 'gap-6'],
} as const;
type MultipleInputs = Combination<typeof multipleAxes>;
const multipleTemplate = ({ shortcuts, defaultChecked, disabled, invalid, userClass }: MultipleInputs) => `
  <form t0Questionnaire aria-label="Order" ${attrs({ shortcuts })}>
    <fieldset t0QuestionnaireItem name="extras" ${attrs({ invalid })}>
      <legend t0QuestionnaireTitle>Which extras?</legend>
      <div t0QuestionnaireChoicesMultiple ${attrs({ class: userClass })}>
        <label t0QuestionnaireChoice value="gift" ${attrs({ defaultChecked })}>Gift</label>
        <label t0QuestionnaireChoice value="wrap" ${attrs({ disabled })}>Wrap</label>
      </div>
    </fieldset>
  </form>`;
const multipleParts = ({ shortcuts, defaultChecked, disabled, invalid, userClass }: MultipleInputs): PartContract[] => {
  const flag = (on: unknown) => (on ? '' : null);
  const wrapShortcut = disabled ? null : shortcutAt(shortcuts, 1);
  return [
    {
      part: 'QuestionnaireItem',
      selector: 'fieldset',
      role: 'group',
      name: 'Which extras?',
      attributes: { 'data-multiple': '', 'data-status': defaultChecked ? 'answered' : 'unanswered', 'data-required': null, 'aria-describedby': null },
    },
    {
      part: 'QuestionnaireChoicesMultiple',
      selector: '[data-multiple-choices]',
      role: 'group',
      name: 'Which extras?',
      slot: 'questionnaire-choices',
      attributes: { 'data-shortcuts': shortcuts ?? null },
      classes: ['group/questionnaire-choices', 'grid', 'min-w-0', ...(userClass ? [userClass] : [])],
      absent: userClass ? ['gap-2'] : [],
    },
    {
      part: 'QuestionnaireChoice',
      selector: 'label[value="gift"]',
      slot: 'questionnaire-choice',
      attributes: {
        'data-type': 'checkbox',
        'data-checked': flag(defaultChecked),
        'data-unchecked': flag(!defaultChecked),
        'data-invalid': flag(invalid),
        'data-shortcut': shortcutAt(shortcuts, 0),
      },
    },
    {
      part: 'QuestionnaireChoice control',
      selector: 'label[value="gift"] > [data-questionnaire="choice-input"]',
      role: 'checkbox',
      name: 'Gift',
      slot: 'checkbox',
      attributes: { 'aria-checked': defaultChecked ? 'true' : 'false', 'aria-keyshortcuts': shortcutAt(shortcuts, 0) },
      classes: ['absolute', 'inset-0', 'z-10', 'size-full', 'cursor-pointer', 'opacity-0'],
    },
    {
      part: 'QuestionnaireChoice, second',
      selector: 'label[value="wrap"]',
      attributes: { 'data-type': 'checkbox', 'data-disabled': flag(disabled), 'data-shortcut': wrapShortcut },
    },
    {
      part: 'QuestionnaireChoice control, second',
      selector: 'label[value="wrap"] > [data-questionnaire="choice-input"]',
      role: 'checkbox',
      name: 'Wrap',
      attributes: { 'aria-checked': 'false', 'aria-keyshortcuts': wrapShortcut, 'aria-disabled': disabled ? 'true' : null },
    },
  ];
};

const VARIANTS = [undefined, ...allOf<ButtonVariant>()(['default', 'secondary', 'outline', 'ghost', 'destructive', 'link'])] as const;
const SIZES = [undefined, ...allOf<ButtonSize>()(['default', 'xs', 'sm', 'lg', 'icon', 'icon-xs', 'icon-sm', 'icon-lg'])] as const;
const actionAxes = {
  // The first item is required, the second can be skipped, and the third is the last.
  at: ['first', 'second', 'last'],
  variant: VARIANTS,
  size: SIZES,
  userClass: [undefined, 'px-6'],
} as const;
type ActionInputs = Combination<typeof actionAxes>;
const actionTemplate = ({ at, variant, size, userClass }: ActionInputs) => {
  const look = attrs({ variant, size, class: userClass });
  return `
  <form t0Questionnaire aria-label="Order" defaultItem="${at}">
    <fieldset t0QuestionnaireItem name="first" required><legend t0QuestionnaireTitle>First</legend></fieldset>
    <fieldset t0QuestionnaireItem name="second"><legend t0QuestionnaireTitle>Second</legend></fieldset>
    <fieldset t0QuestionnaireItem name="last" required><legend t0QuestionnaireTitle>Last</legend></fieldset>
    <div t0QuestionnaireActions>
      <button t0QuestionnairePrevious ${look}></button>
      <button t0QuestionnaireSkip ${look}></button>
      <button t0QuestionnaireNext ${look}></button>
      <button t0QuestionnaireSubmit ${look}></button>
    </div>
  </form>`;
};
const ACTIONS = [
  { part: 'QuestionnairePrevious', name: 'previous', text: 'Previous', variant: 'outline', place: 'col-start-1 row-start-1 min-h-11 justify-self-start sm:min-h-0', on: ['second', 'last'] },
  { part: 'QuestionnaireSkip', name: 'skip', text: 'Skip', variant: 'outline', place: 'col-start-2 row-start-1 min-h-11 justify-self-end sm:min-h-0', on: ['second'] },
  { part: 'QuestionnaireNext', name: 'next', text: 'Next', variant: 'default', place: 'col-start-3 row-start-1 min-h-11 justify-self-end sm:min-h-0', on: ['first', 'second'] },
  { part: 'QuestionnaireSubmit', name: 'submit', text: 'Submit', variant: 'default', place: 'col-start-3 row-start-1 min-h-11 justify-self-end sm:min-h-0', on: ['last'] },
] as const;
const actionParts = ({ at, variant, size = 'default', userClass }: ActionInputs): PartContract[] =>
  ACTIONS.map((action): PartContract => {
    const visible = (action.on as readonly string[]).includes(at);
    const look = variant ?? action.variant;
    return {
      part: action.part,
      selector: `[data-questionnaire="${action.name}"]`,
      // A hidden button has no role in the accessibility tree.
      ...(visible ? { role: 'button', name: action.text } : {}),
      slot: 'button',
      attributes: {
        type: 'button',
        hidden: visible ? null : '',
        'data-visible': visible ? '' : null,
        'data-hidden': visible ? null : '',
        'data-variant': look,
        'data-size': size,
        'data-status': 'unanswered',
        ...(action.name === 'next' || action.name === 'submit' ? { 'data-shortcut': visible ? 'Enter' : null } : {}),
      },
      classes: tokens(override(cn(buttonVariants({ variant: look, size }), action.place), userClass)),
      absent: userClass && size !== 'icon' && size !== 'icon-xs' && size !== 'icon-sm' && size !== 'icon-lg' ? ['px-2.5'] : [],
    };
  });

// The items in `t0QuestionnaireItems`, and the same items outside it.
const ITEMS =
  'group/questionnaire-items motion-morph -m-1 grid min-w-0 grid-cols-1 items-start overflow-clip [--motion-duration:var(--motion-duration-moderate)] [--motion-ease:var(--motion-ease-effects)]';
const itemsAxes = {
  inside: [true, false],
  defaultItem: [undefined, 'color', 'extras'],
  userClass: [undefined, 'items-center'],
} as const;
type ItemsInputs = Combination<typeof itemsAxes>;
const itemsTemplate = ({ inside, defaultItem, userClass }: ItemsInputs) => `
  <form t0Questionnaire aria-label="Order" ${attrs({ defaultItem })}>
    <div ${inside ? `t0QuestionnaireItems ${attrs({ class: userClass })}` : ''}>
      <fieldset t0QuestionnaireItem name="color"><legend t0QuestionnaireTitle>Which color?</legend></fieldset>
      <fieldset t0QuestionnaireItem name="extras"><legend t0QuestionnaireTitle>Which extras?</legend></fieldset>
    </div>
  </form>`;
const itemsParts = ({ inside, defaultItem = 'color', userClass }: ItemsInputs): PartContract[] => [
  {
    part: 'QuestionnaireItems',
    selector: '[t0QuestionnaireItems]',
    count: inside ? 1 : 0,
    slot: 'questionnaire-items',
    // No direction before the first move, so nothing plays when the page loads.
    attributes: { role: null, 'data-direction': null },
    classes: [...tokens(ITEMS).filter((token) => !userClass || token !== 'items-start'), ...tokens(userClass ?? '')],
    absent: userClass ? ['items-start'] : [],
  },
  ...['color', 'extras'].map((name): PartContract => {
    const active = name === defaultItem;
    return {
      part: `QuestionnaireItem ${name}`,
      selector: `fieldset[name="${name}"]`,
      slot: 'questionnaire-item',
      attributes: {
        'data-active': active ? '' : null,
        inert: active ? null : '',
        // An item that fades out is not `hidden`, so it says to a screen reader that it is not shown.
        hidden: active || inside ? null : '',
        'aria-hidden': !active && inside ? 'true' : null,
      },
    };
  }),
];

describe('Questionnaire rules: K3', { timeout: scaled(120_000) }, () => {
  it('K3: the parts of an item with one answer hold their contract for every shortcut, required, invalid, first answer, disabled choice and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'questionnaire', axes: singleAxes, imports, template: singleTemplate, parts: singleParts }));
  });

  it('catches a broken shortcut: a QuestionnaireChoice whose control does not say which key chooses it', async ({ task }) => {
    const Broken = forkPart(
      QuestionnaireChoice,
      withTemplate((template) => template.replaceAll('[attr.aria-keyshortcuts]="state().shortcut"', '')),
    );
    const result = await checkVariants({
      component: 'questionnaire',
      axes: singleAxes,
      imports: swap(imports, QuestionnaireChoice, Broken),
      template: singleTemplate,
      parts: singleParts,
    });
    catches(task, result, /QuestionnaireChoice control \[shortcuts=letters, .*aria-keyshortcuts is null, expected "A"/);
  });

  it('K3: the parts of an item with several answers hold their contract for every shortcut, first answer, disabled choice, invalid and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'questionnaire', axes: multipleAxes, imports, template: multipleTemplate, parts: multipleParts }));
  });

  it('K3: Previous, Skip, Next and Submit hold their contract on every kind of item, for every variant, size and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'questionnaire', axes: actionAxes, imports, template: actionTemplate, parts: actionParts }));
  });

  it('catches a broken action: a QuestionnaireNext that stays on the last item', async ({ task }) => {
    const Broken = forkPart(QuestionnaireNext, withHost('[attr.hidden]', undefined));
    const result = await checkVariants({
      component: 'questionnaire',
      axes: actionAxes,
      imports: swap(imports, QuestionnaireNext, Broken),
      template: actionTemplate,
      parts: actionParts,
    });
    catches(task, result, /QuestionnaireNext \[at=last, .*hidden is null, expected ""/);
  });

  it('K3: QuestionnaireItems and the items in it and outside it hold their contract for every first item and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'questionnaire', axes: itemsAxes, imports, template: itemsTemplate, parts: itemsParts }));
  });

  it('catches a broken class binding: a QuestionnaireItems that does not bind its classes to the host, so its height jumps', async ({ task }) => {
    const Broken = forkPart(QuestionnaireItems, withHost('[class]', undefined));
    const result = await checkVariants({
      component: 'questionnaire',
      axes: itemsAxes,
      imports: swap(imports, QuestionnaireItems, Broken),
      template: itemsTemplate,
      parts: itemsParts,
    });
    catches(task, result, /QuestionnaireItems \[inside=true.*motion-morph/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const ITEM = (name: string) => `fieldset[name="${name}"]`;
const CONTROL = (value: string) => `label[value="${value}"] > [data-questionnaire="choice-input"]`;
const ACTION = (name: string) => `[data-questionnaire="${name}"]`;
const FIELD = '[data-questionnaire="input"]';
const find = (selector: string) => (body: HTMLElement) => body.querySelector(selector);
const checked = (body: HTMLElement, value: string) => body.querySelector(CONTROL(value))?.getAttribute('aria-checked') === 'true';
const invalid = (body: HTMLElement, name: string) => body.querySelector(ITEM(name))?.getAttribute('aria-invalid') === 'true';
const activeItem = (body: HTMLElement) => body.querySelector('fieldset[data-active]')?.getAttribute('name') as 'color' | 'extras';
// The fixture prints the answers it was sent. The json pipe breaks them over lines.
const sentOf = (body: HTMLElement): string | null => {
  const text = body.querySelector('output')?.textContent?.trim();
  return text ? JSON.stringify(JSON.parse(text)) : null;
};
// A submit ends a run: no step is possible after it, so the answers sent are not one more state to multiply.
const untilSent = (step: Step): Step => ({ ...step, enabled: (body) => sentOf(body) === null && (step.enabled?.(body) ?? true) });
const OUTPUT = `<output>{{ sent ? (sent.answers | json) : '' }}</output>`;

// The reference model of the steps, from shadcn's questionnaire docs: a required item needs an
// answer before Next, an optional one needs an answer or a skip before Submit, one answer means a
// typed one replaces a chosen one and the other way round, a change of answer takes back a skip
// and an error, and Submit sends only when every item is valid and marks the others.
const pointerFixture = `
  <form t0Questionnaire aria-label="Order" (submitted)="sent = $event">
    <fieldset t0QuestionnaireItem name="color" required>
      <legend t0QuestionnaireTitle>Which color?</legend>
      <div t0QuestionnaireChoices>
        <label t0QuestionnaireChoice value="red">Red</label>
        <div t0QuestionnaireInput aria-label="Another color"></div>
      </div>
      <p t0QuestionnaireError></p>
    </fieldset>
    <fieldset t0QuestionnaireItem name="extras">
      <legend t0QuestionnaireTitle>Which extras?</legend>
      <div t0QuestionnaireChoicesMultiple><label t0QuestionnaireChoice value="gift">Gift</label></div>
      <p t0QuestionnaireError></p>
    </fieldset>
    <div t0QuestionnaireActions>
      <button t0QuestionnairePrevious></button>
      <button t0QuestionnaireSkip></button>
      <button t0QuestionnaireNext></button>
      <button t0QuestionnaireSubmit></button>
    </div>
  </form>
  ${OUTPUT}`;

interface Flow {
  readonly item: 'color' | 'extras';
  readonly color: 'none' | 'red' | 'text';
  readonly colorFailed: boolean;
  readonly gift: boolean;
  readonly skipped: boolean;
  readonly extrasFailed: boolean;
  /** The actions on screen, in their order. */
  readonly actions: string;
  readonly sent: string | null;
}
const SHOWN = { color: 'next', extras: 'previous skip submit' } as const;
const at = (state: Flow, item: Flow['item']): Flow => ({ ...state, item, actions: SHOWN[item] });
const field = (body: HTMLElement) => body.querySelector<HTMLInputElement>(FIELD)!;
const fieldShown = (body: HTMLElement) => !isHidden(field(body));

const flowModel: Model<Flow> = {
  initial: { item: 'color', color: 'none', colorFailed: false, gift: false, skipped: false, extrasFailed: false, actions: 'next', sent: null },
  next(state, step) {
    if (step === 'click Red') return { ...state, color: 'red', colorFailed: false };
    if (step === 'type x in the field') return { ...state, color: 'text', colorFailed: false };
    if (step === 'clear the field') return { ...state, color: 'none', colorFailed: false };
    // Enter in an empty field does nothing. In a filled one it is Next.
    if (step === 'press Enter in the field') return state.color === 'text' ? at(state, 'extras') : state;
    if (step === 'click Next') return state.color === 'none' ? { ...state, colorFailed: true } : at(state, 'extras');
    if (step === 'click Previous') return at(state, 'color');
    if (step === 'click Gift') return { ...state, gift: !state.gift, skipped: false, extrasFailed: false };
    // The last item has nowhere to go on, so a skip only records itself. An answered item is not skipped.
    if (step === 'click Skip') return state.gift ? state : { ...state, skipped: true, extrasFailed: false };
    if (step === 'click Submit') {
      if (!state.gift && !state.skipped) return { ...state, extrasFailed: true };
      return { ...state, sent: JSON.stringify({ color: state.color === 'red' ? 'red' : 'x', extras: state.gift ? ['gift'] : [] }) };
    }
    return state;
  },
  view(body) {
    return {
      item: activeItem(body),
      color: checked(body, 'red') ? 'red' : field(body).value ? 'text' : 'none',
      colorFailed: invalid(body, 'color'),
      gift: checked(body, 'gift'),
      skipped: body.querySelector(ITEM('extras'))?.getAttribute('data-status') === 'skipped',
      extrasFailed: invalid(body, 'extras'),
      actions: ['previous', 'skip', 'next', 'submit'].filter((name) => !body.querySelector(ACTION(name))!.hasAttribute('hidden')).join(' '),
      sent: sentOf(body),
    };
  },
};

const typeInTheField: Step = {
  name: 'type x in the field',
  enabled: (body) => fieldShown(body) && field(body).value === '',
  run: async (user, body) => {
    await user.click(field(body));
    await user.keyboard('x');
  },
};
const clearTheField: Step = {
  name: 'clear the field',
  enabled: (body) => fieldShown(body) && field(body).value !== '',
  run: (user, body) => user.clear(field(body)),
};
const enterInTheField: Step = {
  name: 'press Enter in the field',
  enabled: fieldShown,
  run: async (user, body) => {
    await user.click(field(body));
    await user.keyboard('{Enter}');
  },
};

// The same fixture with its items in `t0QuestionnaireItems`.
const inItems = (fixture: string) =>
  fixture.replace('<fieldset', '<div t0QuestionnaireItems><fieldset').replace('<div t0QuestionnaireActions>', '</div><div t0QuestionnaireActions>');

const byPointer = (parts: readonly unknown[], fixture = pointerFixture) => ({
  component: 'questionnaire',
  mount: () => mount(fixture, [...parts, JsonPipe], { sent: null }),
  steps: [
    click('Red', find(CONTROL('red'))),
    typeInTheField,
    clearTheField,
    enterInTheField,
    click('Gift', find(CONTROL('gift'))),
    click('Previous', find(ACTION('previous'))),
    click('Skip', find(ACTION('skip'))),
    click('Next', find(ACTION('next'))),
    click('Submit', find(ACTION('submit'))),
  ].map(untilSent),
  model: flowModel,
  observe: (body: HTMLElement) => JSON.stringify(flowModel.view(body)),
  invariants: COMMON,
});

// The reference model of the keys, from the keyboard table of shadcn's questionnaire docs and the
// WAI-ARIA radio and checkbox patterns: Tab goes through the answers of the item on screen and the
// actions that apply to it, never into an item that is not shown. The vertical arrows move between
// the answers, the horizontal ones between the items, forward only past an answer or a skip.
// Space chooses. Enter on an answer is Next, or Submit on the last item, as Enter on a native radio
// or checkbox submits its form, so it is refused while the item has no answer. A letter chooses the
// answer it names from anywhere in the form. A move puts focus on the item it shows, and a refused
// one on the first answer.
const keyFixture = `
  <form t0Questionnaire aria-label="Order" shortcuts="letters" (submitted)="sent = $event">
    <fieldset t0QuestionnaireItem name="color" required>
      <legend t0QuestionnaireTitle>Which color?</legend>
      <div t0QuestionnaireChoices><label t0QuestionnaireChoice value="red">Red</label></div>
      <p t0QuestionnaireError></p>
    </fieldset>
    <fieldset t0QuestionnaireItem name="extras">
      <legend t0QuestionnaireTitle>Which extras?</legend>
      <div t0QuestionnaireChoicesMultiple>
        <label t0QuestionnaireChoice value="gift">Gift</label>
        <label t0QuestionnaireChoice value="wrap">Wrap</label>
      </div>
      <p t0QuestionnaireError></p>
    </fieldset>
    <div t0QuestionnaireActions>
      <button t0QuestionnairePrevious></button>
      <button t0QuestionnaireSkip></button>
      <button t0QuestionnaireNext></button>
      <button t0QuestionnaireSubmit></button>
    </div>
  </form>
  ${OUTPUT}`;

type Focus = 'page' | 'item' | 'red' | 'gift' | 'wrap' | 'previous' | 'skip' | 'next' | 'submit';
const focusOf = (body: HTMLElement): Focus => {
  const active = body.ownerDocument.activeElement;
  if (!active || active === body) return 'page';
  if (active.matches('fieldset')) return 'item';
  return (active.getAttribute('data-questionnaire') === 'choice-input'
    ? active.closest('label')!.getAttribute('value')
    : active.getAttribute('data-questionnaire')) as Focus;
};

interface Keys {
  readonly item: 'color' | 'extras';
  readonly red: boolean;
  readonly colorFailed: boolean;
  readonly gift: boolean;
  readonly wrap: boolean;
  readonly skipped: boolean;
  readonly extrasFailed: boolean;
  readonly focus: Focus;
  readonly sent: string | null;
}
// The tab order of each item: its answers, then the actions that are shown. A radio group is one stop.
const TAB_ORDER: Readonly<Record<Keys['item'], readonly Focus[]>> = {
  color: ['red', 'next'],
  extras: ['gift', 'wrap', 'previous', 'skip', 'submit'],
};
const ANSWERS: Readonly<Record<Keys['item'], readonly Focus[]>> = { color: ['red'], extras: ['gift', 'wrap'] };
const tabFrom = (state: Keys, by: 1 | -1): Focus => {
  const order = TAB_ORDER[state.item];
  if (state.focus === 'page') return by === 1 ? order[0]! : order.at(-1)!;
  // The item is before its answers and takes no place in the order.
  if (state.focus === 'item') return by === 1 ? order[0]! : 'page';
  return order[order.indexOf(state.focus) + by] ?? 'page';
};
const forward = (state: Keys): Keys => ({ ...state, item: 'extras', focus: 'item' });
const back = (state: Keys): Keys => ({ ...state, item: 'color', focus: 'item' });
const toggle = (state: Keys, answer: 'gift' | 'wrap'): Keys => ({ ...state, [answer]: !state[answer], skipped: false, extrasFailed: false });
const pressNext = (state: Keys): Keys => (state.red ? forward(state) : { ...state, colorFailed: true, focus: 'red' });
const pressSubmit = (state: Keys): Keys => {
  if (!state.gift && !state.wrap && !state.skipped) return { ...state, extrasFailed: true, focus: 'gift' };
  const extras = [...(state.gift ? ['gift'] : []), ...(state.wrap ? ['wrap'] : [])];
  return { ...state, sent: JSON.stringify({ color: 'red', extras }) };
};

const keyModel: Model<Keys> = {
  // Focus starts on the radio, as it would for someone who tabbed to it.
  initial: { item: 'color', red: false, colorFailed: false, gift: false, wrap: false, skipped: false, extrasFailed: false, focus: 'red', sent: null },
  next(state, step) {
    const { focus, item } = state;
    if (step === 'press Tab') return { ...state, focus: tabFrom(state, 1) };
    if (step === 'press Shift+Tab') return { ...state, focus: tabFrom(state, -1) };
    // A key pressed on the page outside the form is not the questionnaire's.
    if (focus === 'page') return state;
    if (step === 'press a') return item === 'color' ? { ...state, red: true, colorFailed: false } : toggle(state, 'gift');
    if (step === 'press ArrowDown' || step === 'press ArrowUp') {
      // The actions keep the arrows a button has: none.
      if (focus !== 'item' && !ANSWERS[item].includes(focus)) return state;
      const answers = ANSWERS[item];
      const from = answers.indexOf(focus);
      const down = step === 'press ArrowDown';
      const to = from === -1 ? (down ? 0 : answers.length - 1) : Math.min(Math.max(from + (down ? 1 : -1), 0), answers.length - 1);
      return { ...state, focus: answers[to]! };
    }
    if (step === 'press ArrowLeft') return item === 'extras' ? back(state) : state;
    // The last item has nothing after it.
    if (step === 'press ArrowRight') return item === 'color' && state.red ? forward(state) : state;
    if (step === 'press Enter' || step === 'press Space') {
      const enter = step === 'press Enter';
      if (focus === 'red') return enter ? pressNext(state) : { ...state, red: true, colorFailed: false };
      if (focus === 'gift' || focus === 'wrap') return enter ? pressSubmit(state) : toggle(state, focus);
      if (focus === 'next') return pressNext(state);
      if (focus === 'previous') return back(state);
      if (focus === 'skip') return state.gift || state.wrap ? state : { ...state, skipped: true, extrasFailed: false };
      if (focus === 'submit') return pressSubmit(state);
    }
    return state;
  },
  view(body) {
    return {
      item: activeItem(body),
      red: checked(body, 'red'),
      colorFailed: invalid(body, 'color'),
      gift: checked(body, 'gift'),
      wrap: checked(body, 'wrap'),
      skipped: body.querySelector(ITEM('extras'))?.getAttribute('data-status') === 'skipped',
      extrasFailed: invalid(body, 'extras'),
      focus: focusOf(body),
      sent: sentOf(body),
    };
  },
};

// ui-sdk's RadioGroup owns the arrow keys on a radio, and its own tests cover them.
const offTheRadio = (step: Step): Step => ({ ...step, enabled: (body) => focusOf(body) !== 'red' });
const byKeys = (parts: readonly unknown[], fixture = keyFixture) => ({
  component: 'questionnaire',
  mount: () => mount(fixture, [...parts, JsonPipe], { sent: null }),
  start: [press('Tab')],
  steps: [
    press('Tab'),
    press('Shift+Tab'),
    press('Enter'),
    press('Space'),
    press('a'),
    offTheRadio(press('ArrowDown')),
    offTheRadio(press('ArrowUp')),
    offTheRadio(press('ArrowLeft')),
    offTheRadio(press('ArrowRight')),
  ].map(untilSent),
  model: keyModel,
  observe: (body: HTMLElement) => JSON.stringify(keyModel.view(body)),
  invariants: COMMON,
  bound: { depth: 12, states: 400 },
});

// `motion-swap` hides an inert item with `visibility`, and user-event asks for that before it tabs.
// jsdom loads no stylesheet and gives `inert` no effect of its own.
const swapped = Object.assign(document.createElement('style'), {
  textContent: '[data-slot="questionnaire-items"] [inert] { visibility: hidden }',
});

describe('Questionnaire rules: K4', { timeout: scaled(120_000) }, () => {
  beforeAll(() => document.head.append(swapped));
  afterAll(() => swapped.remove());

  it('K4: by pointer and by the field, every reachable state agrees with the model of the steps, the answers, the errors and what is sent', async ({ task }) => {
    holds(task, await explore(byPointer(imports)));
  });

  it('K4: in `t0QuestionnaireItems`, by pointer and by the field, every reachable state agrees with the same model', async ({ task }) => {
    holds(task, await explore(byPointer(imports, inItems(pointerFixture))));
  });

  it('K4: in `t0QuestionnaireItems`, by keyboard, every reachable state agrees with the same model', async ({ task }) => {
    holds(task, await explore(byKeys(imports, inItems(keyFixture))));
  });

  it('catches a broken action: a QuestionnaireNext that stays on the last item', async ({ task }) => {
    const Broken = forkPart(QuestionnaireNext, withHost('[attr.hidden]', undefined));
    const result = await explore(byPointer(swap(imports, QuestionnaireNext, Broken)));
    catches(task, result, /reference model: the model expects \{[^}]*"actions":"previous skip submit"[\s\S]*"actions":"previous skip next submit"/);
  });

  it('K4: by keyboard, every reachable state agrees with the model of the steps, the answers and focus', async ({ task }) => {
    holds(task, await explore(byKeys(imports)));
  });

  it('catches a broken tab order: a QuestionnaireSkip that a required item still offers', async ({ task }) => {
    const Broken = forkPart(QuestionnaireSkip, withHost('[attr.hidden]', undefined));
    const result = await explore(byKeys(swap(imports, QuestionnaireSkip, Broken)));
    catches(task, result, /reference model: the model expects \{[^}]*"focus":"next"[\s\S]*"focus":"skip"[\s\S]*press Tab$/);
  });
});
