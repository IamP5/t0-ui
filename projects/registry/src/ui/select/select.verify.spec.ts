// K3 and K4 for select.
//
// K3 property: for every combination of each part's finite inputs, the part renders with its role,
// name, data-slot, attributes and classes. Harm: a select assistive tech cannot name, a size that
// draws as the other one, or a chosen option with no mark.
//
// K3 also holds the marks of a SelectHighlight: the highlighted row is `data-highlight-target`, and a list
// without a highlight has no mark. Harm: a highlighted row with no background, or with two. Where the
// highlight is drawn is in `verification/motion/select.test.ts`.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model `model`, and the invariants hold in each. Harm: a keyboard user cannot reach an
// option, a disabled option gets chosen, or focus is lost when the list closes.
// K4 scope: one single-value select with three options, the middle one disabled, between two
// buttons, in jsdom. Not covered: typing a character (the typeahead buffer resets on a timer, so
// it is hidden state), `multiple`, `virtualFocus`, `[loop]="false"`, a controlled `value` or
// `open`, `alignItemWithTrigger` placement, the sheet presentation, and a press, drag and release.
import {
  SelectContent as SelectContentPrimitive,
  SelectItem as SelectItemPrimitive,
} from '@ui-sdk/angular/select';
import { settle } from '@ui-sdk/core/testing';
import { HighlightItem } from '@/lib/highlight';
import { click, clickOutside, explore, press, type Model } from '../../../testing/explore';
import { COMMON, isHidden, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withoutHostDirective, withoutInput, type Mounted } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { scaled } from '../../../testing/timeouts';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectGroupLabel,
  SelectHighlight,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
  type SelectTriggerSize,
} from './select';

const imports = [
  Select,
  SelectContent,
  SelectGroup,
  SelectGroupLabel,
  SelectHighlight,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
];

const options = `
  <div t0SelectGroup>
    <div t0SelectGroupLabel>Fruits</div>
    <div t0SelectItem value="apple">Apple</div>
    <div t0SelectItem value="banana" disabled>Banana</div>
    <div t0SelectItem value="cherry">Cherry</div>
  </div>`;

// The K4 search replays every path from a fresh mount, so those tests get more than the default
// five seconds.
const SLOW = scaled(30_000);

// ---- K3 ----------------------------------------------------------------------------------

const triggerAxes = {
  size: [undefined, ...allOf<SelectTriggerSize>()(['default', 'sm'])],
  defaultValue: [undefined, 'cherry'],
  disabled: [undefined, true],
  userClass: [undefined, 'w-full'],
} as const;
type TriggerInputs = Combination<typeof triggerAxes>;
const triggerTemplate = ({ size, defaultValue, disabled, userClass }: TriggerInputs) => `
  <ng-container t0Select placeholder="Select a fruit" ${attrs({ defaultValue, disabled })}>
    <button t0SelectTrigger aria-label="Fruit" ${attrs({ size, class: userClass })}><span t0SelectValue></span></button>
    <div t0SelectContent>${options}</div>
  </ng-container>`;
const triggerParts = ({ size = 'default', defaultValue, disabled, userClass }: TriggerInputs): PartContract[] => [
  {
    part: 'SelectTrigger',
    selector: '[data-slot="select-trigger"]',
    role: 'combobox',
    name: 'Fruit',
    slot: 'select-trigger',
    attributes: {
      'data-size': size,
      'aria-expanded': 'false',
      'aria-haspopup': 'listbox',
      type: 'button',
      'data-placeholder': defaultValue ? null : '',
      disabled: disabled ? '' : null,
    },
    classes: [
      'border-input',
      'data-[size=default]:h-8',
      'data-[size=sm]:h-7',
      'data-placeholder:text-muted-foreground',
      'focus-visible:ring-3',
      userClass ?? 'w-fit',
    ],
    absent: userClass ? ['w-fit'] : [],
  },
  {
    part: 'SelectValue',
    selector: '[data-slot="select-trigger"] > [data-slot="select-value"]',
    slot: 'select-value',
    attributes: { 'data-placeholder': defaultValue ? null : '' },
    classes: ['flex', 'flex-1', 'text-start'],
  },
  {
    part: 'SelectTrigger icon',
    selector: '[data-slot="select-trigger"] > svg.lucide-chevron-down',
    attributes: { 'aria-hidden': 'true' },
    classes: ['pointer-events-none', 'size-4', 'text-muted-foreground'],
  },
  { part: 'SelectContent', selector: '[role="listbox"]', count: 0 },
];

const listAxes = {
  alignItemWithTrigger: [undefined, true, false],
  defaultValue: [undefined, 'apple', 'cherry'],
} as const;
// The user classes do not depend on the placement or the value, so they are their own product.
const listClassAxes = { contentClass: [undefined, 'min-w-48'], itemClass: [undefined, 'pe-2'] } as const;
type ListInputs = Partial<Combination<typeof listAxes> & Combination<typeof listClassAxes>>;
const listTemplate = ({ alignItemWithTrigger, defaultValue, contentClass, itemClass }: ListInputs) => `
  <ng-container t0Select [defaultOpen]="true" ${attrs({ defaultValue })}>
    <button t0SelectTrigger aria-label="Fruit"><span t0SelectValue></span></button>
    <div t0SelectContent ${attrs({ alignItemWithTrigger, class: contentClass })}>
      <div t0SelectGroup>
        <div t0SelectGroupLabel>Fruits</div>
        <div t0SelectItem value="apple" ${attrs({ class: itemClass })}>Apple</div>
        <div t0SelectItem value="banana" disabled>Banana</div>
        <div t0SelectItem value="cherry">Cherry</div>
      </div>
      <div t0SelectSeparator></div>
      <div t0SelectGroup>
        <div t0SelectGroupLabel>Vegetables</div>
        <div t0SelectItem value="carrot">Carrot</div>
      </div>
    </div>
  </ng-container>`;
const item = (value: string, name: string, selected: boolean, disabled = false): PartContract[] => [
  {
    part: `SelectItem ${name}`,
    selector: `[data-slot="select-item"][value="${value}"]`,
    role: 'option',
    name,
    slot: 'select-item',
    attributes: {
      'aria-selected': String(selected),
      'data-selected': selected ? '' : null,
      'aria-disabled': disabled ? 'true' : null,
      'data-disabled': disabled ? '' : null,
    },
    classes: ['focus:bg-accent', 'focus:text-accent-foreground', 'data-disabled:opacity-50', 'rounded-md'],
  },
  {
    part: `SelectItem ${name} text`,
    selector: `[value="${value}"] > [data-slot="select-item-text"]`,
    slot: 'select-item-text',
    classes: ['flex-1', 'whitespace-nowrap'],
  },
  {
    part: `SelectItem ${name} indicator`,
    selector: `[value="${value}"] > [data-slot="select-item-indicator"]`,
    count: selected ? 1 : 0,
    slot: 'select-item-indicator',
    classes: ['absolute', 'end-2', 'size-4'],
  },
  {
    part: `SelectItem ${name} indicator icon`,
    selector: `[value="${value}"] > [data-slot="select-item-indicator"] > svg.lucide-check`,
    count: selected ? 1 : 0,
    attributes: { 'aria-hidden': 'true' },
  },
];
const listParts = ({ alignItemWithTrigger, defaultValue, contentClass, itemClass }: ListInputs): PartContract[] => [
  {
    part: 'SelectTrigger',
    selector: '[data-slot="select-trigger"]',
    role: 'combobox',
    name: 'Fruit',
    attributes: { 'aria-expanded': 'true', 'data-open': '' },
  },
  {
    part: 'SelectContent',
    selector: '[data-slot="select-content"]',
    role: 'listbox',
    name: 'Fruit',
    slot: 'select-content',
    attributes: { 'data-align-trigger': String(alignItemWithTrigger === true), hidden: null },
    classes: ['bg-popover', 'text-popover-foreground', 'w-(--anchor-width)', 'max-h-(--available-height)', contentClass ?? 'min-w-36'],
    absent: contentClass ? ['min-w-36'] : [],
  },
  { part: 'SelectGroup', selector: '[data-slot="select-group"]:first-child', role: 'group', name: 'Fruits', slot: 'select-group', classes: ['scroll-my-1', 'p-1'] },
  {
    part: 'SelectGroupLabel',
    selector: '[data-slot="select-group"]:first-child > [data-slot="select-group-label"]',
    slot: 'select-group-label',
    classes: ['px-1.5', 'py-1', 'text-xs', 'text-muted-foreground'],
  },
  ...item('apple', 'Apple', defaultValue === 'apple'),
  {
    part: 'SelectItem Apple classes',
    selector: '[data-slot="select-item"][value="apple"]',
    classes: [itemClass ?? 'pe-8'],
    absent: itemClass ? ['pe-8'] : [],
  },
  ...item('banana', 'Banana', false, true),
  ...item('cherry', 'Cherry', defaultValue === 'cherry'),
  ...item('carrot', 'Carrot', false),
  { part: 'SelectSeparator', selector: '[data-slot="select-separator"]', slot: 'select-separator', attributes: { 'aria-hidden': 'true' }, classes: ['-mx-1', 'my-1', 'h-px', 'bg-border', 'pointer-events-none'] },
];

// A list with a SelectHighlight, and the same list without one. Its first row is highlighted.
const highlightAxes = {
  highlight: [true, undefined],
  virtualFocus: [undefined, true],
  userClass: [undefined, 'bg-primary'],
} as const;
type HighlightInputs = Combination<typeof highlightAxes>;
const highlightTemplate = ({ highlight, virtualFocus, userClass }: HighlightInputs) => `
  <ng-container t0Select defaultValue="apple" ${attrs({ virtualFocus })}>
    <button t0SelectTrigger aria-label="Fruit"><span t0SelectValue></span></button>
    <div t0SelectContent>
      ${highlight ? `<span t0SelectHighlight ${attrs({ class: userClass })}></span>` : ''}
      <div t0SelectItem value="apple">Apple</div>
      <div t0SelectItem value="cherry">Cherry</div>
    </div>
  </ng-container>`;
const openWithAClick = async ({ root }: Mounted) => {
  root.querySelector<HTMLElement>('[data-slot="select-trigger"]')!.click();
  await settle();
};
const highlightParts = ({ highlight, userClass }: HighlightInputs): PartContract[] => [
  {
    part: 'SelectHighlight',
    selector: '[data-slot="select-highlight-item"]',
    count: highlight ? 1 : 0,
    slot: 'select-highlight-item',
    attributes: { 'aria-hidden': 'true', 'data-visible': '' },
    classes: ['-z-1', userClass ?? 'bg-accent'],
    absent: userClass ? ['bg-accent'] : [],
  },
  { part: 'SelectContent', selector: '[data-slot="select-content"]', attributes: { 'data-highlight': highlight ? '' : null } },
  {
    part: 'the highlighted row',
    selector: '[data-slot="select-item"][value="apple"]',
    attributes: { 'data-highlighted': '', 'data-highlight-target': highlight ? '' : null },
    classes: ['data-highlight-target:bg-transparent!', 'data-highlight-target:text-accent-foreground', 'in-[[data-slot=select-content][data-highlight]]:transition-[color]'],
  },
  { part: 'another row', selector: '[data-slot="select-item"][value="cherry"]', attributes: { 'data-highlighted': null, 'data-highlight-target': null } },
  // The check was set when the row was made, so it is drawn at once.
  { part: 'the check', selector: '[data-slot="select-item-indicator"]', classes: ['motion-wipe', 'data-starting-style:opacity-100!', 'data-starting-style:[clip-path:none]!'] },
];

describe('Select rules: K3', () => {
  it('K3: the trigger, its value and its icon hold their contract for every size, value, disabled state and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'select', axes: triggerAxes, imports, template: triggerTemplate, parts: triggerParts }));
  });

  it('K3: the open list holds its contract for every placement and value', async ({ task }) => {
    holds(task, await checkVariants({ component: 'select', axes: listAxes, imports, template: listTemplate, parts: listParts }));
  });

  it('K3: the open list holds its contract for every user class on the content and on an item', async ({ task }) => {
    holds(task, await checkVariants({ component: 'select', axes: listClassAxes, imports, template: listTemplate, parts: listParts }));
  });

  it('K3: a SelectHighlight marks the highlighted option, with real and with virtual focus, and a list without one marks nothing', async ({ task }) => {
    holds(
      task,
      await checkVariants({ component: 'select', axes: highlightAxes, imports, template: highlightTemplate, parts: highlightParts, prepare: openWithAClick }),
    );
  });

  it('catches a broken row: a SelectItem that does not host HighlightItem', async ({ task }) => {
    const Broken = forkPart(SelectItem, withoutHostDirective(HighlightItem));
    const result = await checkVariants({
      component: 'select',
      axes: highlightAxes,
      imports: swap(imports, SelectItem, Broken),
      template: highlightTemplate,
      parts: highlightParts,
      prepare: openWithAClick,
    });
    catches(task, result, /the highlighted row \[highlight=true, .*data-highlight-target is null, expected ""/);
  });

  it('catches a broken size: a SelectTrigger that does not write `data-size`', async ({ task }) => {
    const Broken = forkPart(SelectTrigger, withHost('[attr.data-size]', undefined));
    const result = await checkVariants({
      component: 'select',
      axes: triggerAxes,
      imports: swap(imports, SelectTrigger, Broken),
      template: triggerTemplate,
      parts: triggerParts,
    });
    catches(task, result, /SelectTrigger \[size=sm, .*data-size is null, expected "sm"/);
  });

  it('catches a broken placement input: a SelectContent that does not forward `alignItemWithTrigger`', async ({ task }) => {
    const Broken = forkPart(SelectContent, withoutInput(SelectContentPrimitive, 'alignItemWithTrigger'));
    const result = await checkVariants({
      component: 'select',
      axes: listAxes,
      imports: swap(imports, SelectContent, Broken),
      template: listTemplate,
      parts: listParts,
    });
    catches(task, result, /SelectContent \[alignItemWithTrigger=true, .*data-align-trigger is "false", expected "true"/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const fixture = `
  <button>Before</button>
  <ng-container t0Select placeholder="Select a fruit">
    <button t0SelectTrigger aria-label="Fruit"><span t0SelectValue></span></button>
    <div t0SelectContent>${options}</div>
  </ng-container>
  <button>After</button>`;

const labelOf = (element: Element) => element.getAttribute('aria-label') ?? element.textContent?.trim() ?? '';
const list = (body: HTMLElement) => body.querySelector('[data-slot="select-content"]');
const isOpen = (body: HTMLElement) => {
  const content = list(body);
  return !!content && !isHidden(content);
};
const trigger = (body: HTMLElement) => body.querySelector('[data-slot="select-trigger"]');
const option = (name: string) => (body: HTMLElement) =>
  [...body.querySelectorAll('[role="option"]')].find((element) => labelOf(element) === name);

const steps = [
  press('Enter'),
  press('Space'),
  press('ArrowDown'),
  press('ArrowUp'),
  press('Home'),
  press('End'),
  press('Escape'),
  press('Tab'),
  press('Shift+Tab'),
  click('the trigger', trigger),
  click('Apple', option('Apple')),
  // A disabled option has `data-disabled:pointer-events-none`, so a pointer cannot press it. jsdom has
  // no CSS, so the step is left out while the option says it is disabled.
  click('Banana', (body) => {
    const banana = option('Banana')(body);
    return banana?.hasAttribute('data-disabled') ? null : banana;
  }),
  click('Cherry', option('Cherry')),
  clickOutside(),
];

// The reference model, from the WAI-ARIA select-only combobox pattern and ui-sdk's select docs.
// Closed, the trigger opens the list with Enter, Space, an arrow or a click, and focus goes to the
// chosen option, or to the first enabled one. Home and End open it on the first and the last
// option. Open, arrows move over the enabled options and wrap, Home and End go to the ends, Enter,
// Space and a click choose and close, and Escape closes without choosing. Each of those puts focus
// back on the trigger. Tab and an outside press also close without choosing, and focus goes where
// the Tab or the press takes it. The APG example chooses the focused option on Tab. ui-sdk's docs
// say Tab closes the list and moves on, and the model follows the docs.
type Value = null | 'Apple' | 'Cherry';
type Focus = 'page' | 'Before' | 'Fruit' | 'After' | 'Apple' | 'Cherry';
interface State {
  readonly open: boolean;
  readonly value: Value;
  readonly focus: Focus;
}
const PAGE_ORDER: readonly Focus[] = ['Before', 'Fruit', 'After'];
const ENABLED: readonly ('Apple' | 'Cherry')[] = ['Apple', 'Cherry'];
const tabOnPage = (focus: Focus, by: 1 | -1): Focus => {
  if (focus === 'page') return by === 1 ? PAGE_ORDER[0]! : PAGE_ORDER.at(-1)!;
  return PAGE_ORDER[PAGE_ORDER.indexOf(focus) + by] ?? 'page';
};
const opened = (value: Value, focus: Focus = value ?? ENABLED[0]!): State => ({ open: true, value, focus });
const closed = (value: Value, focus: Focus = 'Fruit'): State => ({ open: false, value, focus });
const move = (focus: Focus, by: 1 | -1): Focus =>
  ENABLED[(ENABLED.indexOf(focus as 'Apple') + by + ENABLED.length) % ENABLED.length]!;

const model: Model<State> = {
  initial: closed(null),
  next(state, step) {
    const { open, value, focus } = state;
    if (!open) {
      if (step === 'click the trigger') return opened(value);
      if (step === 'click outside') return closed(value, 'page');
      if (step === 'press Tab') return closed(value, tabOnPage(focus, 1));
      if (step === 'press Shift+Tab') return closed(value, tabOnPage(focus, -1));
      if (focus !== 'Fruit') return state;
      if (['press Enter', 'press Space', 'press ArrowDown', 'press ArrowUp'].includes(step)) return opened(value);
      if (step === 'press Home') return opened(value, ENABLED[0]);
      if (step === 'press End') return opened(value, ENABLED.at(-1));
      return state;
    }
    switch (step) {
      case 'press ArrowDown':
        return opened(value, move(focus, 1));
      case 'press ArrowUp':
        return opened(value, move(focus, -1));
      case 'press Home':
        return opened(value, ENABLED[0]);
      case 'press End':
        return opened(value, ENABLED.at(-1));
      case 'press Enter':
      case 'press Space':
        return closed(focus as Value);
      case 'click Apple':
        return closed('Apple');
      case 'click Cherry':
        return closed('Cherry');
      // A disabled option cannot be chosen, and pressing it does not close the list.
      case 'click Banana':
        return state;
      // Tab leaves the list: it closes, nothing is chosen, and focus moves on from the trigger.
      case 'press Tab':
        return closed(value, 'After');
      case 'press Shift+Tab':
        return closed(value, 'Before');
      // An outside press closes the list and leaves focus where the press landed.
      case 'click outside':
        return closed(value, 'page');
      default:
        return closed(value);
    }
  },
  view(body) {
    const active = body.ownerDocument.activeElement;
    const shown = trigger(body)?.querySelector('[data-slot="select-value"]')?.textContent?.trim();
    return {
      open: isOpen(body),
      value: shown === 'Select a fruit' ? null : (shown as Value),
      focus: !active || active === body ? 'page' : (labelOf(active) as Focus),
    };
  },
};

const openListHoldsFocus: Invariant = {
  name: 'an open list holds focus on an enabled option',
  check: ({ body }) => {
    if (!isOpen(body)) return undefined;
    const active = body.ownerDocument.activeElement;
    return active?.getAttribute('role') === 'option' && !active.hasAttribute('aria-disabled')
      ? undefined
      : `the list is open and focus is on ${active ? labelOf(active) || active.tagName.toLowerCase() : 'nothing'}`;
  },
};

const oneOptionIsSelected: Invariant = {
  name: 'the option the trigger shows is the one selected option',
  check: ({ body }) => {
    if (!isOpen(body)) return undefined;
    const shown = trigger(body)?.querySelector('[data-slot="select-value"]')?.textContent?.trim();
    const selected = [...body.querySelectorAll('[role="option"][aria-selected="true"]')].map(labelOf);
    const expected = shown === 'Select a fruit' ? [] : [shown];
    return JSON.stringify(selected) === JSON.stringify(expected)
      ? undefined
      : `the trigger shows "${shown}" and the selected options are [${selected.join(', ')}]`;
  },
};

const exploration = (parts: readonly unknown[]) => ({
  component: 'select',
  mount: () => mount(fixture, parts),
  // Focus starts on the trigger, as it would for someone who tabbed to it.
  start: [press('Tab'), press('Tab')],
  steps,
  model,
  invariants: [...COMMON, openListHoldsFocus, oneOptionIsSelected],
});

describe('Select rules: K4', () => {
  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(exploration(imports)));
  }, SLOW);

  it('catches a broken disabled option: a SelectItem that does not forward `disabled`', async ({ task }) => {
    const Broken = forkPart(SelectItem, withoutInput(SelectItemPrimitive, 'disabled'));
    const result = await explore(exploration(swap(imports, SelectItem, Broken)));
    catches(task, result, /reference model: the model expects [\s\S]*click Banana$/);
  }, SLOW);
});
