// K3 and K4 for mention-input.
//
// K3 property: for every combination of a highlight, the kind of field, a user class, and data or
// rows in the template, each part of an open list renders with its role, name, data-slot, the
// attributes of that combination and every class of the nova style. Harm: a list assistive tech
// cannot name, a highlighted row with no background or with two, or a user class that loses.
//
// K4 property: from the first render, every state the steps below can reach agrees with the reference
// model, and the invariants hold in each. Harm: a key that writes the wrong suggestion, a disabled
// row that gets written, Escape that loses text, or focus that leaves the field while the list is open.
// K4 scope: a textarea between two buttons with one trigger and three people, the middle one
// disabled, and at most one mention of at most one letter, in jsdom. ui-sdk opens the list by itself
// only for a trusted input event, which jsdom has none of, so Ctrl+Space opens it here. Not covered:
// opening by typing, several triggers, arguments, a loader, tokens and the place of the caret
// (verification/motion/mention-input.test.ts and mention-input.spec.ts test most of them).
import { settle } from '@ui-sdk/core/testing';
import userEvent from '@testing-library/user-event';
import {
  TriggerMenuItem as TriggerMenuItemPrimitive,
  type TriggerDefinition,
} from '@ui-sdk/angular/trigger-menu';
import { Input } from '@/components/ui/input/input';
import { Textarea } from '@/components/ui/textarea/textarea';
import { HighlightItem } from '@/lib/highlight';
import { override } from '@/lib/utils';
import { ariaSnapshot, click, clickOutside, explore, press, type Model, type Step } from '../../../testing/explore';
import { COMMON, isHidden, oneTabStop, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withTemplate, withoutHostDirective, withoutInput, type Mounted } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { scaled } from '../../../testing/timeouts';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import {
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuEmpty,
  TriggerMenuGroup,
  TriggerMenuGroupLabel,
  TriggerMenuHighlight,
  TriggerMenuHint,
  TriggerMenuInput,
  TriggerMenuItem,
  TriggerMenuItemIcon,
  TriggerMenuList,
  TriggerMenuLoading,
  TriggerMenuSeparator,
  TriggerMenuStatus,
} from './mention-input';

const CONTENT =
  'motion-presence motion-fade motion-zoom motion-slide ring-foreground/10 bg-popover text-popover-foreground min-w-32 rounded-lg p-1 shadow-md ring-1 cn-menu-target cn-menu-translucent max-h-[min(--spacing(72),var(--available-height))] w-64 max-w-[calc(100vw-1rem)] origin-(--transform-origin) overflow-x-hidden overflow-y-auto overscroll-contain border-0 outline-none data-closed:overflow-hidden';
const ITEM =
  "data-highlighted:bg-accent data-highlighted:text-accent-foreground gap-2 rounded-md py-1 text-sm [&_svg:not([class*='size-'])]:size-4 data-highlighted:[&_*:not([aria-hidden]_*)]:text-accent-foreground data-highlighted:[&_svg]:text-accent-foreground px-1.5 relative flex w-full cursor-default items-center outline-hidden select-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 data-highlight-target:bg-transparent! data-highlight-target:[&_*:not([aria-hidden]_*)]:text-inherit data-highlight-target:[&_svg]:text-inherit in-[[data-slot=trigger-menu-content][data-highlight]]:transition-[color] in-[[data-slot=trigger-menu-content][data-highlight]]:duration-motion-effects in-[[data-slot=trigger-menu-content][data-highlight]]:ease-motion-effects";
const LABEL = 'text-muted-foreground px-1.5 py-1 text-xs font-medium data-inset:ps-7';
const SEPARATOR = 'bg-border -mx-1 my-1 h-px';
const EMPTY = 'text-muted-foreground hidden w-full justify-center py-2 text-center text-sm data-empty:flex';
const LIST = 'transition-opacity duration-motion-effects ease-motion-effects aria-busy:opacity-50';
const HINT = 'text-muted-foreground text-base md:text-sm pointer-events-none overflow-hidden text-ellipsis whitespace-nowrap';

const imports = [
  Input,
  Textarea,
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuEmpty,
  TriggerMenuGroup,
  TriggerMenuGroupLabel,
  TriggerMenuHighlight,
  TriggerMenuHint,
  TriggerMenuInput,
  TriggerMenuItem,
  TriggerMenuItemIcon,
  TriggerMenuList,
  TriggerMenuLoading,
  TriggerMenuSeparator,
  TriggerMenuStatus,
];
const classes = (base: string, userClass: string | undefined) => override(base, userClass).split(' ');

const axes = {
  field: ['textarea', 'input'],
  rows: ['data', 'template'],
  highlight: [false, true],
  userClass: [undefined, 'px-9 py-9 w-96 h-3 opacity-90'],
} as const;
type Inputs = Combination<typeof axes>;
// The same list, once as the data of the trigger and once as rows in the template.
const DATA: TriggerDefinition[] = [
  {
    char: '@',
    items: [
      { type: 'group', label: 'People', items: [{ value: 'ada', label: 'Ada' }, { value: 'bob', label: 'Bob', disabled: true }] },
      { type: 'separator' },
      { value: 'all', label: 'Everyone' },
    ],
  },
];
const template = ({ field, rows, highlight, userClass }: Inputs) => {
  const own = attrs({ class: userClass });
  return `
  <ng-container t0TriggerMenu [triggers]='${JSON.stringify(rows === 'data' ? DATA : [{ char: '@' }])}'>
    ${field === 'textarea' ? `<textarea t0Textarea t0TriggerMenuInput aria-label="Comment"></textarea>` : `<input t0Input t0TriggerMenuInput aria-label="Comment" />`}
    <span t0TriggerMenuHint ${own}></span>
    <div t0TriggerMenuStatus ${own}></div>
    <div t0TriggerMenuContent align="start" ${own}>
      ${highlight ? `<span t0TriggerMenuHighlight ${own}></span>` : ''}
      <div t0TriggerMenuLoading ${own}>Loading</div>
      <div t0TriggerMenuEmpty ${own}>No one found</div>
      <div t0TriggerMenuList ${own}>${
        rows === 'data'
          ? ''
          : `<div t0TriggerMenuGroup>
              <div t0TriggerMenuGroupLabel ${own}>People</div>
              <div t0TriggerMenuItem value="ada" label="Ada" ${own}><span t0TriggerMenuItemIcon ${own}>A</span>Ada</div>
              <div t0TriggerMenuItem value="bob" label="Bob" disabled ${own}>Bob</div>
            </div>
            <div t0TriggerMenuSeparator ${own}></div>
            <div t0TriggerMenuItem value="all" label="Everyone" ${own}>Everyone</div>`
      }</div>
    </div>
  </ng-container>`;
};
const item = (name: string, at: number, { highlight, rows, userClass }: Inputs): PartContract => ({
  part: `TriggerMenuItem ${name}`,
  selector: `[id$="-option-${['ada', 'bob', 'all'][at]}"]`,
  role: 'option',
  name,
  slot: 'trigger-menu-item',
  attributes: {
    'aria-selected': at === 0 ? 'true' : 'false',
    'data-highlighted': at === 0 ? '' : null,
    'data-highlight-target': highlight && at === 0 ? '' : null,
    'data-disabled': at === 1 ? '' : null,
    'aria-disabled': at === 1 ? 'true' : null,
  },
  classes: classes(ITEM, rows === 'template' ? userClass : undefined),
  absent: rows === 'template' && userClass ? ['px-1.5', 'py-1', 'w-full'] : [],
});
const parts = (inputs: Inputs): PartContract[] => {
  const { field, rows, highlight, userClass } = inputs;
  const inRow = rows === 'template' ? userClass : undefined;
  return [
    {
      part: 'TriggerMenuInput',
      selector: '[t0TriggerMenuInput]',
      role: field === 'textarea' ? 'textbox' : 'combobox',
      name: 'Comment',
      attributes: { 'aria-autocomplete': 'list', 'aria-haspopup': 'listbox', 'aria-expanded': field === 'input' ? 'true' : null },
    },
    {
      part: 'TriggerMenuContent',
      selector: '[t0TriggerMenuContent]',
      slot: 'trigger-menu-content',
      attributes: { 'data-open': '', 'data-trigger': '@', 'data-highlight': highlight ? '' : null, align: null, hidden: null },
      classes: classes(CONTENT, userClass),
      absent: userClass ? ['w-64', 'p-1 '] : [],
    },
    {
      part: 'TriggerMenuHighlight',
      selector: '[data-slot="trigger-menu-highlight-item"]',
      count: highlight ? 1 : 0,
      attributes: { 'aria-hidden': 'true', 'data-highlighted': '', 'data-visible': '' },
      classes: ['-z-1', 'bg-accent', ...(userClass ? ['opacity-90'] : [])],
    },
    { part: 'TriggerMenuList', selector: '[t0TriggerMenuList]', role: 'listbox', name: 'Comment', slot: 'trigger-menu-list', classes: classes(LIST, userClass) },
    { part: 'TriggerMenuGroup', selector: '[t0TriggerMenuGroup]', role: 'group', name: 'People', slot: 'trigger-menu-group' },
    { part: 'TriggerMenuGroupLabel', selector: '[t0TriggerMenuGroupLabel]', slot: 'trigger-menu-group-label', classes: classes(LABEL, inRow) },
    { part: 'TriggerMenuSeparator', selector: '[t0TriggerMenuSeparator]', slot: 'trigger-menu-separator', attributes: { 'aria-hidden': 'true' }, classes: classes(SEPARATOR, inRow) },
    item('Ada', 0, inputs),
    item('Bob', 1, inputs),
    item('Everyone', 2, inputs),
    {
      part: 'TriggerMenuItemIcon',
      selector: '[t0TriggerMenuItemIcon]',
      count: rows === 'template' ? 1 : 0,
      slot: 'trigger-menu-item-icon',
      attributes: { 'aria-hidden': 'true' },
      classes: classes('flex shrink-0 items-center justify-center', userClass),
    },
    { part: 'TriggerMenuEmpty', selector: '[t0TriggerMenuEmpty]', slot: 'trigger-menu-empty', attributes: { 'data-empty': null }, classes: classes(EMPTY, userClass) },
    { part: 'TriggerMenuLoading', selector: '[t0TriggerMenuLoading]', slot: 'trigger-menu-loading', attributes: { 'data-empty': null }, classes: classes(EMPTY, userClass) },
    { part: 'TriggerMenuStatus', selector: '[t0TriggerMenuStatus]', role: 'status', slot: 'trigger-menu-status', classes: classes('sr-only', userClass) },
    { part: 'TriggerMenuHint', selector: '[t0TriggerMenuHint]', slot: 'trigger-menu-hint', classes: classes(HINT, userClass) },
  ];
};
const prepare = async ({ root }: Mounted) => {
  const user = userEvent.setup();
  await user.click(root.querySelector('[t0TriggerMenuInput]')!);
  await user.keyboard('@{Control>} {/Control}');
  await settle();
};
const rule = { component: 'mention-input', axes, template, parts, prepare };

describe('TriggerMenu rules: K3', { timeout: scaled(60_000) }, () => {
  it('K3: every part of an open list holds its contract for every field, source of rows, highlight and class', async ({ task }) => {
    holds(task, await checkVariants({ ...rule, imports }));
  });

  it('catches a broken row: a TriggerMenuItem that does not host HighlightItem', async ({ task }) => {
    const Broken = forkPart(TriggerMenuItem, withoutHostDirective(HighlightItem));
    catches(task, await checkVariants({ ...rule, imports: swap(imports, TriggerMenuItem, Broken) }), /TriggerMenuItem Ada \[.*highlight=true, .*data-highlight-target is null, expected ""/);
  });

  it('catches a broken disabled row: a TriggerMenuItem that does not forward `disabled`', async ({ task }) => {
    const Broken = forkPart(TriggerMenuItem, withoutInput(TriggerMenuItemPrimitive, 'disabled'));
    catches(task, await checkVariants({ ...rule, imports: swap(imports, TriggerMenuItem, Broken) }), /TriggerMenuItem Bob \[.*data-disabled is null, expected ""/);
  });

  it('catches a broken content: a TriggerMenuContent that leaves `align` on the page', async ({ task }) => {
    const Broken = forkPart(TriggerMenuContent, withHost('[attr.align]', undefined));
    catches(task, await checkVariants({ ...rule, imports: swap(imports, TriggerMenuContent, Broken) }), /TriggerMenuContent \[.*align is "?start"?, expected null/);
  });

  it('catches a broken class binding: a TriggerMenuGroupLabel that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(TriggerMenuGroupLabel, withHost('[class]', undefined));
    catches(task, await checkVariants({ ...rule, imports: swap(imports, TriggerMenuGroupLabel, Broken) }), /TriggerMenuGroupLabel \[.*lacks the class/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const fixture = `
  <button>Before</button>
  <ng-container t0TriggerMenu [triggers]="triggers">
    <textarea t0Textarea t0TriggerMenuInput aria-label="Comment"></textarea>
    <div t0TriggerMenuContent>
      <span t0TriggerMenuHighlight></span>
      <div t0TriggerMenuList></div>
    </div>
  </ng-container>
  <button>After</button>`;
const triggers: TriggerDefinition[] = [
  { char: '@', items: [{ value: 'ada', label: 'Ada' }, { value: 'bob', label: 'Bob', disabled: true }, { value: 'cleo', label: 'Cleo' }] },
];

const field = (body: HTMLElement) => body.querySelector('textarea')!;
const isOpen = (body: HTMLElement) => {
  const content = body.querySelector('[data-slot="trigger-menu-content"]');
  return !!content && !isHidden(content);
};
const focused = (body: HTMLElement) => body.ownerDocument.activeElement === field(body);
const option = (name: string) => (body: HTMLElement) => [...body.querySelectorAll('[role="option"]')].find((one) => one.textContent!.trim() === name);
const when = (step: Step, ready: (body: HTMLElement) => boolean): Step => ({ ...step, enabled: (body) => focused(body) && ready(body) });

const steps: Step[] = [
  // One mention of one letter keeps the search finite.
  when(press('@'), (body) => field(body).value === ''),
  when(press('c'), (body) => field(body).value === '@'),
  when(press('Backspace'), (body) => /^@c?$/.test(field(body).value)),
  when({ name: 'press Ctrl+Space', run: (user) => user.keyboard('{Control>} {/Control}') }, () => true),
  press('ArrowDown'),
  press('ArrowUp'),
  // With the list closed Enter starts a line, as in any textarea.
  when(press('Enter'), isOpen),
  press('Escape'),
  press('Tab'),
  press('Shift+Tab'),
  click('Ada', option('Ada')),
  click('Bob', option('Bob')),
  click('Cleo', option('Cleo')),
  clickOutside(),
];

type Name = 'Ada' | 'Bob' | 'Cleo';
interface State {
  readonly focus: 'page' | 'Before' | 'Comment' | 'After';
  readonly text: string;
  readonly open: boolean;
  readonly highlight: Name | null;
}
const ORDER: readonly State['focus'][] = ['page', 'Before', 'Comment', 'After'];
/** The people a text lists. */
const matching = (text: string): Name[] => (text === '@' ? ['Ada', 'Bob', 'Cleo'] : ['Cleo']);

// The reference model, from the keyboard table and the tested behaviour of ui-sdk's trigger-menu.md.
// The first person that can be chosen is highlighted. Arrows move over every row and wrap, and the
// pointer highlights the row it is on. Enter, Tab and a press write the label and a space, and do
// nothing on a disabled row. Escape closes and keeps the text. Leaving the field closes too.
const model: Model<State> = {
  initial: { focus: 'Comment', text: '', open: false, highlight: null },
  next(state, step) {
    const { text, open, highlight } = state;
    const closed = { ...state, open: false, highlight: null };
    const listing = (next: string): State => ({ ...state, text: next, open: true, highlight: matching(next)[0]! });
    const write = (name: Name): State => ({ ...closed, focus: 'Comment', text: `@${name} ` });
    if (step === 'click outside') return { ...closed, focus: 'page' };
    if (step === 'click Bob') return { ...state, highlight: 'Bob' };
    if (step === 'click Ada' || step === 'click Cleo') return write(step.slice(6) as Name);
    if (open && (step === 'press Enter' || step === 'press Tab')) return highlight === 'Bob' ? state : write(highlight!);
    if (step === 'press Tab' || step === 'press Shift+Tab') return { ...closed, focus: ORDER[(ORDER.indexOf(state.focus) + (step === 'press Tab' ? 1 : 3)) % 4]! };
    if (state.focus !== 'Comment') return state;
    switch (step) {
      case 'press @':
        return { ...state, text: '@' };
      case 'press c':
        return open ? listing('@c') : { ...state, text: '@c' };
      case 'press Backspace':
        return open && text === '@c' ? listing('@') : { ...closed, text: text.slice(0, -1) };
      case 'press Ctrl+Space':
        return /^@c?$/.test(text) ? listing(text) : state;
      case 'press Escape':
        return closed;
      case 'press ArrowDown':
      case 'press ArrowUp': {
        if (!open) return state;
        const names = matching(text);
        return { ...state, highlight: names[(names.indexOf(highlight!) + (step === 'press ArrowDown' ? 1 : names.length - 1)) % names.length]! };
      }
    }
    return state;
  },
  view(body) {
    const active = body.ownerDocument.activeElement;
    const open = isOpen(body);
    const highlighted = open ? body.querySelector('[role="option"][data-highlighted]') : null;
    return {
      focus: active === body || !active ? 'page' : active === field(body) ? 'Comment' : (active.textContent as State['focus']),
      text: field(body).value,
      open,
      highlight: (highlighted?.textContent!.trim() as Name | undefined) ?? null,
    };
  },
};

const anOpenListBelongsToTheField: Invariant = {
  name: 'an open list keeps focus in the field, which names the list and never a row that is gone',
  check: ({ body }) => {
    if (!isOpen(body)) return undefined;
    if (!focused(body)) return 'the list is open and focus is not in the field';
    const list = body.querySelector('[role="listbox"]');
    if (field(body).getAttribute('aria-controls') !== list?.id) return 'aria-controls does not name the list';
    const highlighted = [...body.querySelectorAll('[role="option"][data-highlighted]')];
    if (highlighted.length !== 1) return `${highlighted.length} rows are highlighted`;
    const named = field(body).getAttribute('aria-activedescendant');
    return named === null || named === highlighted[0]!.id ? undefined : `aria-activedescendant is ${named}, and the highlighted row is ${highlighted[0]!.id}`;
  },
};

// What ui-sdk said last stays in its live region for a while, so the same list can be open under two texts.
const withoutSpeech = (body: HTMLElement) =>
  ariaSnapshot(body)
    .split('\n')
    .filter((line) => !/^(status|alert)\b/.test(line))
    .join('\n');

const exploration = (withImports: readonly unknown[]) => ({
  component: 'mention-input',
  mount: () => mount(fixture, withImports, { triggers }),
  start: [press('Tab'), press('Tab')],
  steps,
  model,
  observe: withoutSpeech,
  // `oneTabStop` is left out. It asks a listbox for an option with tabindex 0. Here the focus stays in the
  // field, and `anOpenListBelongsToTheField` checks what the field names in its place.
  invariants: [...COMMON.filter((invariant) => invariant !== oneTabStop), anOpenListBelongsToTheField],
});

describe('TriggerMenu rules: K4', { timeout: scaled(60_000) }, () => {
  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(exploration(imports)));
  });

  it('catches a broken list: a TriggerMenuList that draws the value of an item and not its label', async ({ task }) => {
    const Broken = forkPart(TriggerMenuList, withTemplate((template) => template.replace('{{ item.label }}', '{{ item.value }}')));
    catches(task, await explore(exploration(swap(imports, TriggerMenuList, Broken))), /reference model/);
  });
});
