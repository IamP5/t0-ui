// K3 and K4 for command.
//
// K3 property: for every combination of each part's finite inputs, the part renders with its role,
// name, data-slot, attributes and classes. Harm: a search field or a palette that assistive tech
// cannot name, a disabled command that runs, a heading or a close button that an input should draw
// and does not.
//
// K3 also holds the marks of a CommandHighlight: the highlighted row is `data-highlight-target`, and a list
// without a highlight has no mark. Harm: a highlighted row with no background, or with two. Where the
// highlight is drawn is in `verification/motion/command.test.ts`.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model `model`, and the invariants hold in each. Harm: the highlight and
// `aria-activedescendant` part ways, so Enter runs a command other than the one a screen reader
// names; a disabled command runs; typing leaves a stale list; a key drops focus out of the field.
// K4 scope: one Command on the page with three commands, a disabled one, two groups and an empty
// message, in jsdom. Typing is one character into an empty field, `b` for one match and `z` for
// none, so the search stays finite. Not covered: longer text, pages, shortcuts, items as data,
// async results, a controlled value or query, `loop` and `autoHighlight` set to false, and
// CommandDialog, whose open and close states are the dialog's own K4.
import { Command as CommandPrimitive, CommandItem as CommandItemPrimitive } from '@ui-sdk/angular/command';
import { settle } from '@ui-sdk/core/testing';
import { HighlightItem } from '@/lib/highlight';
import { click, explore, hover, press, type Model, type Step } from '../../../testing/explore';
import {
  COMMON,
  describe as describeElement,
  expandedMatchesOpen,
  isHidden,
  oneTabStop,
  type Invariant,
} from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withoutHostDirective, withoutInput, withoutOutput, withTemplate } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandHighlight,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from './command';
import { scaled } from '../../../testing/timeouts';

const imports = [
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandHighlight,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
];

// ---- K3 ----------------------------------------------------------------------------------

const listAxes = {
  heading: [undefined, 'Suggestions'],
  disabled: [undefined, true, false],
  shortcut: [undefined, 'alt+shift+p'],
  userClass: [undefined, 'px-9'],
} as const;
type ListInputs = Combination<typeof listAxes>;
const listTemplate = ({ heading, disabled, shortcut, userClass }: ListInputs) => `
  <div t0Command ${attrs({ class: userClass })}>
    <div t0CommandInput placeholder="Search commands"></div>
    <div t0CommandEmpty ${attrs({ class: userClass })}>No results found.</div>
    <div t0CommandList ${attrs({ class: userClass })}>
      <div t0CommandGroup ${attrs({ heading, class: userClass })}>
        <div t0CommandItem value="calendar" ${attrs({ disabled, shortcut, class: userClass })}>
          Calendar <span t0CommandShortcut ${attrs({ class: userClass })}></span>
        </div>
        <div t0CommandItem value="billing">Billing</div>
      </div>
      <div t0CommandSeparator ${attrs({ class: userClass })}></div>
    </div>
  </div>`;
const CALENDAR = '[data-slot="command-item"][id$="-option-calendar"]';
const listParts = ({ heading, disabled = false, shortcut, userClass }: ListInputs): PartContract[] => [
  {
    part: 'Command',
    selector: '[data-slot="command"]',
    slot: 'command',
    classes: ['flex', 'size-full', 'flex-col', 'overflow-hidden', 'rounded-xl!', 'bg-popover', 'text-popover-foreground', 'p-1', ...(userClass ? [userClass] : [])],
  },
  {
    part: 'CommandList',
    selector: '[data-slot="command-list"]',
    role: 'listbox',
    name: 'Search commands',
    slot: 'command-list',
    classes: ['max-h-72', 'scroll-py-1', 'overflow-x-hidden', 'overflow-y-auto', 'outline-none', 'no-scrollbar', ...(userClass ? [userClass] : [])],
  },
  {
    part: 'CommandEmpty',
    selector: '[data-slot="command-empty"]',
    role: 'status',
    slot: 'command-empty',
    attributes: { 'data-empty': null },
    classes: ['text-center', 'text-sm', 'py-6', 'not-data-empty:py-0', ...(userClass ? [userClass] : [])],
  },
  {
    part: 'CommandGroup',
    selector: '[data-slot="command-group"]',
    role: 'group',
    ...(heading ? { name: heading } : {}),
    slot: 'command-group',
    attributes: heading ? {} : { 'aria-labelledby': null },
    classes: ['overflow-hidden', 'text-foreground', '**:[[cmdk-group-heading]]:text-muted-foreground', 'p-1', ...(userClass ? [userClass] : [])],
  },
  {
    part: 'CommandGroup heading',
    selector: '[data-slot="command-group"] > [data-slot="command-group-label"]',
    count: heading ? 1 : 0,
    slot: 'command-group-label',
    attributes: { 'cmdk-group-heading': '' },
  },
  {
    part: 'CommandItem',
    selector: CALENDAR,
    role: 'option',
    name: /^Calendar/,
    slot: 'command-item',
    attributes: {
      'aria-disabled': disabled ? 'true' : null,
      'data-disabled': disabled ? '' : null,
      // The first command that can run is highlighted, so a disabled one hands the highlight on.
      'aria-selected': disabled ? 'false' : 'true',
      'data-highlighted': disabled ? null : '',
      'aria-keyshortcuts': shortcut ? 'Alt+Shift+P' : null,
    },
    classes: [
      'group/command-item', 'relative', 'flex', 'cursor-default', 'items-center', 'gap-2', 'rounded-sm', 'py-1.5', 'text-sm',
      'data-highlighted:bg-muted', 'data-highlighted:text-foreground', 'data-disabled:pointer-events-none', 'data-disabled:opacity-50',
      userClass ?? 'px-2',
    ],
    absent: userClass ? ['px-2'] : [],
  },
  {
    part: 'CommandItem indicator',
    selector: `${CALENDAR} > svg:last-child`,
    attributes: { 'aria-hidden': 'true' },
    classes: ['ms-auto', 'opacity-0', 'group-has-data-[slot=command-shortcut]/command-item:hidden', 'group-data-[checked=true]/command-item:opacity-100'],
  },
  {
    part: 'CommandShortcut',
    selector: '[data-slot="command-shortcut"]',
    slot: 'command-shortcut',
    attributes: { 'aria-hidden': 'true' },
    classes: [
      'ms-auto', 'text-xs', 'tracking-widest', 'text-muted-foreground', 'group-data-highlighted/command-item:text-foreground',
      ...(userClass ? [userClass] : []),
    ],
  },
  {
    part: 'CommandSeparator',
    selector: '[data-slot="command-separator"]',
    slot: 'command-separator',
    attributes: { role: 'none' },
    classes: ['-mx-1', 'h-px', 'bg-border', ...(userClass ? [userClass] : [])],
  },
];

const inputAxes = {
  placeholder: [undefined, 'Find'],
  ariaLabel: [undefined, 'Search pages'],
  disabled: [undefined, true, false],
  userClass: [undefined, 'text-base'],
} as const;
type InputInputs = Combination<typeof inputAxes>;
const inputTemplate = ({ placeholder, ariaLabel, disabled, userClass }: InputInputs) => `
  <div t0Command>
    <div t0CommandInput ${attrs({ placeholder, 'aria-label': ariaLabel, disabled, class: userClass })}></div>
    <div t0CommandList><div t0CommandItem value="calendar">Calendar</div></div>
  </div>`;
const inputParts = ({ placeholder, ariaLabel, disabled = false, userClass }: InputInputs): PartContract[] => [
  {
    part: 'CommandInput wrapper',
    selector: '[data-slot="command-input-wrapper"]',
    slot: 'command-input-wrapper',
    attributes: { placeholder: null, 'aria-label': null },
    classes: ['p-1', 'pb-0'],
  },
  {
    part: 'CommandInput group',
    selector: '[data-slot="command-input-wrapper"] > [data-slot="input-group"]',
    slot: 'input-group',
    classes: ['h-8!', 'rounded-lg!', 'border-input/30', 'bg-input/30', 'shadow-none!', '*:data-[slot=input-group-addon]:ps-2!'],
  },
  {
    part: 'CommandInput field',
    selector: '[data-slot="input-group"] > input[data-slot="command-input"]',
    role: 'combobox',
    name: ariaLabel ?? placeholder ?? 'Search',
    slot: 'command-input',
    attributes: {
      placeholder: placeholder ?? null,
      disabled: disabled ? '' : null,
      'aria-expanded': 'true',
      'aria-autocomplete': 'list',
    },
    classes: ['w-full', 'outline-hidden', 'disabled:cursor-not-allowed', 'disabled:opacity-50', userClass ?? 'text-sm'],
    absent: userClass ? ['text-sm'] : [],
  },
  {
    part: 'CommandInput icon',
    selector: '[data-slot="input-group"] > [data-slot="input-group-addon"] > svg',
    attributes: { 'aria-hidden': 'true' },
    classes: ['size-4', 'shrink-0', 'opacity-50'],
  },
];

const dialogAxes = {
  title: [undefined, 'Go to'],
  description: [undefined, 'Find a page.'],
  showCloseButton: [undefined, true, false],
  userClass: [undefined, 'p-6'],
} as const;
type DialogInputs = Combination<typeof dialogAxes>;
const dialogTemplate = ({ title, description, showCloseButton, userClass }: DialogInputs) => `
  <div t0CommandDialog [defaultOpen]="true" ${attrs({ title, description, showCloseButton, class: userClass })}>
    <div t0Command>
      <div t0CommandInput placeholder="Search commands"></div>
      <div t0CommandList><div t0CommandItem value="calendar">Calendar</div></div>
    </div>
  </div>`;
const CONTENT = '[t0CommandDialog] > [data-slot="dialog-content"]';
const dialogParts = ({ title, description, showCloseButton = false, userClass }: DialogInputs): PartContract[] => [
  { part: 'CommandDialog', selector: '[t0CommandDialog]', attributes: { title: null }, classes: ['contents'] },
  { part: 'CommandDialog backdrop', selector: '[t0CommandDialog] > [data-slot="dialog-backdrop"]', slot: 'dialog-backdrop', attributes: { hidden: null } },
  {
    part: 'CommandDialog content',
    selector: CONTENT,
    role: 'dialog',
    name: title ?? 'Command Palette',
    slot: 'dialog-content',
    attributes: { 'aria-modal': 'true', hidden: null },
    classes: ['top-1/3', 'translate-y-0', 'overflow-hidden', 'rounded-xl!', 'bg-popover', userClass ?? 'p-0'],
    absent: ['top-1/2', '-translate-y-1/2', 'p-4', ...(userClass ? ['p-0'] : [])],
  },
  { part: 'CommandDialog header', selector: `${CONTENT} > [data-slot="dialog-header"]`, slot: 'dialog-header', classes: ['sr-only'] },
  { part: 'CommandDialog title', selector: `${CONTENT} [data-slot="dialog-title"]`, role: 'heading', name: title ?? 'Command Palette', slot: 'dialog-title' },
  {
    part: 'CommandDialog description',
    selector: `${CONTENT} [data-slot="dialog-description"]`,
    slot: 'dialog-description',
    // The text itself is in command.spec.ts, since a contract reads attributes and not text.
    attributes: { 'data-text': null },
  },
  { part: 'CommandDialog close button', selector: `${CONTENT} > [data-slot="dialog-close"]`, count: showCloseButton ? 1 : 0, role: 'button', name: 'Close' },
  { part: 'Command in the dialog', selector: `${CONTENT} > [data-slot="command"]`, slot: 'command' },
];

// A list with a CommandHighlight, and the same list without one. Its first row is highlighted.
const highlightAxes = {
  highlight: [true, undefined],
  userClass: [undefined, 'bg-primary'],
} as const;
type HighlightInputs = Combination<typeof highlightAxes>;
const highlightTemplate = ({ highlight, userClass }: HighlightInputs) => `
  <div t0Command>
    <div t0CommandInput placeholder="Search commands"></div>
    <div t0CommandList>
      ${highlight ? `<span t0CommandHighlight ${attrs({ class: userClass })}></span>` : ''}
      <div t0CommandItem value="calendar">Calendar</div>
      <div t0CommandItem value="billing">Billing</div>
    </div>
  </div>`;
const highlightParts = ({ highlight, userClass }: HighlightInputs): PartContract[] => [
  {
    part: 'CommandHighlight',
    selector: '[data-slot="command-highlight"]',
    count: highlight ? 1 : 0,
    slot: 'command-highlight',
    attributes: { 'aria-hidden': 'true', 'data-visible': '' },
    classes: ['-z-10', userClass ?? 'bg-muted'],
    absent: userClass ? ['bg-muted'] : [],
  },
  { part: 'CommandList', selector: '[data-slot="command-list"]', classes: ['data-highlight:relative', 'data-highlight:isolate'], attributes: { 'data-highlight': highlight ? '' : null } },
  {
    part: 'the highlighted row',
    selector: '[data-slot="command-item"][id$="-option-calendar"]',
    attributes: { 'data-highlighted': '', 'data-highlight-target': highlight ? '' : null },
    classes: ['data-highlight-target:bg-transparent!'],
  },
  { part: 'another row', selector: '[data-slot="command-item"][id$="-option-billing"]', attributes: { 'data-highlighted': null, 'data-highlight-target': null } },
];

describe('Command rules: K3', { timeout: scaled(120_000) }, () => {
  it('K3: the list parts hold their contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkVariants({ component: 'command', axes: listAxes, imports, template: listTemplate, parts: listParts }));
  });

  it('K3: CommandInput holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkVariants({ component: 'command', axes: inputAxes, imports, template: inputTemplate, parts: inputParts }));
  });

  it('K3: CommandDialog holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkVariants({ component: 'command', axes: dialogAxes, imports, template: dialogTemplate, parts: dialogParts }));
  });

  it('K3: a CommandHighlight marks the highlighted command, and a list without one marks nothing', async ({ task }) => {
    holds(
      task,
      await checkVariants({ component: 'command', axes: highlightAxes, imports, template: highlightTemplate, parts: highlightParts, prepare: () => settle() }),
    );
  });

  it('catches a broken row: a CommandItem that does not host HighlightItem', async ({ task }) => {
    const Broken = forkPart(CommandItem, withoutHostDirective(HighlightItem));
    const result = await checkVariants({
      component: 'command',
      axes: highlightAxes,
      imports: swap(imports, CommandItem, Broken),
      template: highlightTemplate,
      parts: highlightParts,
      prepare: () => settle(),
    });
    catches(task, result, /the highlighted row \[highlight=true, .*data-highlight-target is null, expected ""/);
  });

  it('catches a broken disabled input: a CommandItem that does not forward `disabled`', async ({ task }) => {
    const Broken = forkPart(CommandItem, withoutInput(CommandItemPrimitive, 'disabled'));
    const result = await checkVariants({ component: 'command', axes: listAxes, imports: swap(imports, CommandItem, Broken), template: listTemplate, parts: listParts });
    catches(task, result, /CommandItem \[heading=unset, disabled=true, .*aria-disabled is null, expected "true"/);
  });

  it('catches a broken heading: a CommandGroup that never draws its heading', async ({ task }) => {
    const Broken = forkPart(CommandGroup, withTemplate((template) => template.replace('@if (heading())', '@if (false)')));
    const result = await checkVariants({ component: 'command', axes: listAxes, imports: swap(imports, CommandGroup, Broken), template: listTemplate, parts: listParts });
    catches(task, result, /CommandGroup \[heading=Suggestions, .*its accessible name is not Suggestions/);
  });

  it('catches a broken name: a CommandInput that ignores `aria-label`', async ({ task }) => {
    const Broken = forkPart(CommandInput, withTemplate((template) => template.replace('ariaLabel() || placeholder()', 'placeholder()')));
    const result = await checkVariants({ component: 'command', axes: inputAxes, imports: swap(imports, CommandInput, Broken), template: inputTemplate, parts: inputParts });
    catches(task, result, /CommandInput field \[placeholder=Find, ariaLabel=Search pages, .*its accessible name is not Search pages/);
  });

  it('catches a broken close button input: a CommandDialog that ignores `showCloseButton`', async ({ task }) => {
    const Broken = forkPart(CommandDialog, withTemplate((template) => template.replace('[showCloseButton]="showCloseButton()"', '[showCloseButton]="false"')));
    const result = await checkVariants({ component: 'command', axes: dialogAxes, imports: swap(imports, CommandDialog, Broken), template: dialogTemplate, parts: dialogParts });
    catches(task, result, /CommandDialog close button \[.*showCloseButton=true, .*0 elements match .*, expected 1/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const fixture = `
  <div t0Command (action)="ran = $event.value">
    <div t0CommandInput placeholder="Search commands"></div>
    <div t0CommandEmpty>No results found.</div>
    <div t0CommandList>
      <div t0CommandGroup heading="Suggestions">
        <div t0CommandItem value="calendar">Calendar</div>
        <div t0CommandItem value="calculator" disabled>Calculator</div>
        <div t0CommandItem value="emoji">Emoji</div>
      </div>
      <div t0CommandSeparator></div>
      <div t0CommandGroup heading="Settings">
        <div t0CommandItem value="billing">Billing</div>
      </div>
    </div>
  </div>
  <button>After</button>
  <output>{{ ran }}</output>`;

const field = (body: HTMLElement) => body.querySelector<HTMLInputElement>('[data-slot="command-input"]');
const options = (body: HTMLElement) => [...body.querySelectorAll('[role=option]')].filter((option) => !isHidden(option));
const command = (name: string) => (body: HTMLElement) => options(body).find((option) => option.textContent?.trim() === name);
/** A character typed into the field while it is empty, so the text never grows past one character. */
const type = (key: string): Step => ({ ...press(key), enabled: (body) => field(body)?.value === '' });

// What the pointer rests on. The page does not show it, so the steps that move the pointer note it.
let pointer: State['pointer'] = null;
const at = (place: State['pointer'], step: Step): Step => ({
  ...step,
  run: async (user, body) => {
    await step.run(user, body);
    pointer = place;
  },
});

const steps = [
  press('ArrowDown'),
  press('ArrowUp'),
  press('Home'),
  press('End'),
  press('Enter'),
  press('Escape'),
  press('Tab'),
  press('Shift+Tab'),
  type('b'),
  type('z'),
  at('emoji', click('Emoji', command('Emoji'))),
  at('calculator', click('Calculator', command('Calculator'))),
  at('calendar', hover('Calendar', command('Calendar'))),
];

// The reference model, from the WAI-ARIA combobox pattern with a listbox that is always shown, and
// from ui-sdk's command docs: focus stays in the field and the highlight is the active descendant;
// the first command that can run is highlighted from the start and again when the text changes;
// arrow keys move the highlight, skip a disabled command and wrap; Home and End move the caret
// only; Enter and a click run a command and a disabled one never runs; the pointer highlights the
// command it moves onto, so a press on the command it already rests on runs it and leaves the
// highlight where the keys put it; Escape clears the text. `page` is focus outside every control.
type Value = 'calendar' | 'emoji' | 'billing';
type Focus = 'page' | 'field' | 'After';
interface State {
  readonly focus: Focus;
  readonly query: string;
  /** What the pointer rests on. It highlights a command only when it moves onto it. */
  readonly pointer: 'calendar' | 'calculator' | 'emoji' | null;
  readonly highlight: Value | null;
  readonly ran: Value | null;
}
const TAB_ORDER: readonly Focus[] = ['page', 'field', 'After'];
const tab = (focus: Focus, by: 1 | -1): Focus => TAB_ORDER[(TAB_ORDER.indexOf(focus) + by + TAB_ORDER.length) % TAB_ORDER.length]!;
/** The commands a query leaves that can run, in order. `b` is in Billing only, `z` in none. */
const matches = (query: string): readonly Value[] => (query === '' ? ['calendar', 'emoji', 'billing'] : query === 'b' ? ['billing'] : []);
const searched = (state: State, query: string): State => ({ ...state, query, highlight: matches(query)[0] ?? null });
const moved = (state: State, by: 1 | -1): State => {
  const list = matches(state.query);
  if (list.length === 0) return state;
  const at = state.highlight === null ? (by === 1 ? -1 : 0) : list.indexOf(state.highlight);
  return { ...state, highlight: list[(at + by + list.length) % list.length]! };
};

const model: Model<State> = {
  initial: { focus: 'field', query: '', pointer: null, highlight: 'calendar', ran: null },
  next(state, step) {
    if (step === 'press Tab') return { ...state, focus: tab(state.focus, 1) };
    if (step === 'press Shift+Tab') return { ...state, focus: tab(state.focus, -1) };
    if (step === 'click Calculator') return { ...state, pointer: 'calculator' };
    if (step === 'click Emoji') return { ...state, pointer: 'emoji', highlight: state.pointer === 'emoji' ? state.highlight : 'emoji', ran: 'emoji' };
    if (step === 'hover Calendar') return state.pointer === 'calendar' ? state : { ...state, pointer: 'calendar', highlight: 'calendar' };
    // The keys below act on the command only while its field has focus. The buttons ignore them.
    if (state.focus !== 'field') return state;
    if (step === 'press ArrowDown') return moved(state, 1);
    if (step === 'press ArrowUp') return moved(state, -1);
    // Home and End move the caret in the text and leave the highlight alone.
    if (step === 'press Enter') return state.highlight ? { ...state, ran: state.highlight } : state;
    if (step === 'press Escape') return state.query === '' ? state : searched(state, '');
    if (step === 'press b') return searched(state, 'b');
    if (step === 'press z') return searched(state, 'z');
    return state;
  },
  view(body) {
    const active = body.ownerDocument.activeElement;
    const input = field(body)!;
    const highlighted = options(body).find((option) => option.hasAttribute('data-highlighted'));
    return {
      focus: !active || active === body ? 'page' : active === input ? 'field' : (active.textContent?.trim() as Focus),
      query: input.value,
      pointer,
      highlight: (highlighted?.textContent?.trim().toLowerCase() as Value | undefined) ?? null,
      ran: ((body.querySelector('output')?.textContent?.trim() || null) as Value | null),
    };
  },
};

// Two of the common invariants describe another kind of widget, so they are left out, and the two
// below say the same things for this one.
// `oneTabStop` asks a listbox for an item with tabindex 0 or `aria-activedescendant` on the listbox.
// Here the field is the one tab stop and carries `aria-activedescendant`, as the combobox pattern has it.
// `expandedMatchesOpen` asks an element with `aria-expanded="true"` for `data-open`, which a
// trigger of a popup has. The list of a command is always shown and no part opens or closes.
const invariants: readonly Invariant[] = COMMON.filter((invariant) => invariant !== oneTabStop && invariant !== expandedMatchesOpen);

const fieldNamesTheHighlightedCommand: Invariant = {
  name: 'the field names the one highlighted command as its active descendant',
  check: ({ body }) => {
    const input = field(body)!;
    const highlighted = options(body).filter((option) => option.hasAttribute('data-highlighted'));
    const selected = options(body).filter((option) => option.getAttribute('aria-selected') === 'true');
    if (highlighted.length > 1) return `${highlighted.length} commands are highlighted`;
    if (highlighted.length !== selected.length || highlighted[0] !== selected[0])
      return `data-highlighted is on ${describeElement(highlighted[0] ?? null)} and aria-selected="true" on ${describeElement(selected[0] ?? null)}`;
    const id = input.getAttribute('aria-activedescendant');
    const active = id ? body.ownerDocument.getElementById(id) : null;
    if (active !== (highlighted[0] ?? null))
      return `aria-activedescendant names ${describeElement(active)}, and ${describeElement(highlighted[0] ?? null)} is highlighted`;
    return highlighted[0]?.getAttribute('aria-disabled') === 'true' ? `${describeElement(highlighted[0])} is disabled and highlighted` : undefined;
  },
};

const fieldControlsAShownList: Invariant = {
  name: 'the field controls a list that is always shown, and the empty message shows only with no command',
  check: ({ body }) => {
    const input = field(body)!;
    const list = body.ownerDocument.getElementById(input.getAttribute('aria-controls') ?? '');
    if (input.getAttribute('role') !== 'combobox' || input.getAttribute('aria-expanded') !== 'true')
      return 'the field is not a combobox with aria-expanded="true"';
    if (!list || list.getAttribute('role') !== 'listbox' || isHidden(list)) return 'the field controls no listbox that is shown';
    const message = body.querySelector('[data-slot="command-empty"]')!;
    const says = !!message.textContent?.trim();
    if (says !== (options(body).length === 0) || says !== message.hasAttribute('data-empty'))
      return `${options(body).length} commands are shown, the empty message ${says ? 'has' : 'has no'} text and ${message.hasAttribute('data-empty') ? 'has' : 'lacks'} data-empty`;
    return undefined;
  },
};

const exploration = (parts: readonly unknown[]) => ({
  component: 'command',
  mount: () => {
    pointer = null;
    return mount(fixture, parts, { ran: '' });
  },
  // Focus starts in the field, as it would for someone who tabbed to it.
  start: [press('Tab')],
  steps,
  model,
  invariants: [...invariants, fieldNamesTheHighlightedCommand, fieldControlsAShownList],
});

describe('Command rules: K4', { timeout: scaled(120_000) }, () => {
  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(exploration(imports)));
  });

  it('catches a broken disabled command: a CommandItem that does not forward `disabled`', async ({ task }) => {
    const Broken = forkPart(CommandItem, withoutInput(CommandItemPrimitive, 'disabled'));
    const result = await explore(exploration(swap(imports, CommandItem, Broken)));
    catches(task, result, /reference model: the model expects \{[^}]*"highlight":"emoji"[^}]*\}, the page shows \{[^}]*"highlight":"calculator"[\s\S]*press ArrowDown$/);
  });

  it('catches a broken action: a Command that does not forward `(action)`', async ({ task }) => {
    const Broken = forkPart(Command, withoutOutput(CommandPrimitive, 'action'));
    const result = await explore(exploration(swap(imports, Command, Broken)));
    catches(task, result, /reference model: the model expects \{[^}]*"ran":"calendar"\}, the page shows \{[^}]*"ran":null\}[\s\S]*press Enter$/);
  });
});
