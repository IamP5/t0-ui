// K3 and K4 for tree-view.
//
// K3 property: for every combination of mode, disabled, lines and user class on the tree, with a
// highlight in it, and of a selected, a current, a disabled, an open and a checked item, each part
// renders with its role, name, data-slot, the state attributes of that combination and every class
// of the nova style. The rows of `t0TreeItems` hold the same contract as rows written by hand.
// Harm: a row that is selected and draws as any other, a disabled item that still takes a press, a
// tree that keeps its highlight where it has no single place, or a closed group that can be read.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model, and the invariants hold in each. Harm: an arrow key that does not open, close or
// move, a tree with two tab stops, focus lost in a branch that closes, or a disabled row that is
// selected.
// K4 scope: an uncontrolled tree with one branch and one disabled item, between two buttons, and a
// checkable tree with a branch in a branch, in jsdom, left to right. Not covered: several selected
// items, `activation="automatic"`, typing, Alt and `*`, children that load and a controller (see
// tree-view.spec.ts), right to left, and how a group moves and where the highlight is
// (verification/motion/tree-view.test.ts measures both).
import {
  Tree as TreePrimitive,
  TreeItem as TreeItemPrimitive,
  type TreeItemData,
} from '@ui-sdk/angular/tree';
import { override } from '@/lib/utils';
import { click, explore, press, type Model, type Step } from '../../../testing/explore';
import { COMMON, expandedMatchesOpen, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withoutInput } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { scaled } from '../../../testing/timeouts';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { Tree, TreeGroup, TreeHighlight, TreeItem, TreeItemCheckbox, TreeItemIndicator, TreeItemLabel, TreeItems } from './tree-view';

// ---- K3 ----------------------------------------------------------------------------------

const TREE =
  '[--tree-gap:0px] [--tree-padding:--spacing(2)] group/tree relative isolate flex flex-col gap-(--tree-gap) [--tree-indent:--spacing(4)]';
const ITEM = 'min-w-0 outline-hidden in-data-[slot=tree-group]:mt-(--tree-gap)';
const LABEL =
  "gap-2 rounded-md text-start text-sm min-h-8 flex min-w-0 cursor-default items-center py-1 ps-[calc(var(--tree-padding)+(var(--tree-level,1)-1)*var(--tree-indent))] pe-(--tree-padding) select-none hover:bg-accent/50 hover:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 data-selected:bg-accent data-selected:font-medium data-selected:text-accent-foreground data-current:bg-accent data-current:font-medium data-current:text-accent-foreground data-highlight-target:not-hover:bg-transparent group-data-highlight/tree:transition-[color] group-data-highlight/tree:duration-motion-effects group-data-highlight/tree:ease-motion-effects [:focus-visible>&]:ring-2 [:focus-visible>&]:ring-ring [:focus-visible>&]:ring-inset [a]:cursor-pointer [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&>span:last-child]:truncate";
const INDICATOR =
  'flex size-4 shrink-0 items-center justify-center motion-morph not-[[data-branch],[data-pending]]:invisible rtl:rotate-180 data-expanded:rotate-90';
const CHECKBOX =
  'size-4 items-center justify-center rounded-[4px] border border-input transition-colors data-checked:bg-primary data-checked:text-primary-foreground relative shrink-0 duration-motion-effects ease-motion-effects data-indeterminate:border-primary data-indeterminate:bg-primary data-indeterminate:text-primary-foreground dark:data-indeterminate:bg-primary';
const GROUP =
  'relative flex flex-col motion-collapse motion-fade [--motion-collapse-height:var(--tree-group-height)] data-lines:before:absolute data-lines:before:inset-y-0 data-lines:before:start-[calc(var(--tree-padding)+(var(--tree-level,1)-1)*var(--tree-indent)+--spacing(2))] data-lines:before:-z-20 data-lines:before:w-px data-lines:before:bg-border';
const HIGHLIGHT = '-z-10 bg-accent [--motion-duration-effects:0s] has-[~*_[data-highlight-target][data-disabled]]:opacity-50';

const imports = [Tree, TreeGroup, TreeHighlight, TreeItem, TreeItemCheckbox, TreeItemIndicator, TreeItemLabel, TreeItems];
const flag = (on: boolean | undefined) => (on ? '' : null);
const aria = (on: boolean | undefined) => (on ? 'true' : null);
const row = (name: string, userClass = '') => `<span t0TreeItemLabel ${userClass}><span t0TreeItemIndicator></span><span>${name}</span></span>`;
const slot = (name: string, value: string) => `[data-slot="tree-item"][id$="item-${value}"] > ${name === 'tree-label' ? '' : name === 'tree-group' ? '' : '[data-slot="tree-label"] > '}[data-slot="${name}"]`;

const treeAxes = {
  mode: [undefined, 'single', 'multiple', 'none'],
  disabled: [false, true],
  lines: [false, true],
  userClass: [undefined, 'gap-4 p-2'],
} as const;
type TreeInputs = Combination<typeof treeAxes>;
const treeTemplate = ({ mode, disabled, lines, userClass }: TreeInputs) =>
  `<div t0Tree aria-label="Files" [defaultExpanded]="['src']" ${attrs({ mode, disabled, lines, class: userClass })}>
    <span t0TreeHighlight></span>
    <div t0TreeItem value="src">${row('src')}<div t0TreeGroup><div t0TreeItem value="app">${row('app.ts')}</div></div></div>
  </div>`;
const treeParts = ({ mode, disabled, lines, userClass }: TreeInputs): PartContract[] => [
  {
    part: 'Tree',
    selector: '[data-slot="tree"]',
    role: 'tree',
    name: 'Files',
    slot: 'tree',
    attributes: {
      'aria-multiselectable': aria(mode === 'multiple'),
      'aria-disabled': aria(disabled),
      'data-highlight': flag(mode !== 'multiple'),
    },
    classes: override(TREE, userClass).split(' '),
    absent: userClass ? ['gap-(--tree-gap)'] : [],
  },
  {
    part: 'TreeHighlight',
    selector: '[data-slot="tree-highlight"]',
    slot: 'tree-highlight',
    attributes: { 'aria-hidden': 'true', 'data-visible': null },
    classes: HIGHLIGHT.split(' '),
  },
  {
    part: 'TreeItem src',
    selector: '[data-slot="tree-item"][id$="item-src"]',
    role: 'treeitem',
    name: 'src',
    attributes: {
      'aria-expanded': 'true',
      'aria-disabled': aria(disabled),
      'aria-selected': mode === 'none' ? null : 'false',
      'aria-level': '1',
    },
    classes: ITEM.split(' '),
  },
  {
    part: 'TreeGroup',
    selector: slot('tree-group', 'src'),
    role: 'group',
    slot: 'tree-group',
    attributes: { 'data-open': '', 'data-lines': flag(lines), hidden: null },
    classes: GROUP.split(' '),
  },
];

// One row, written by hand and drawn from data, in every state it can have at the first render.
const rowAxes = {
  from: ['parts', 'items'],
  selected: [false, true],
  current: [false, true],
  disabled: [false, true],
  open: [false, true],
} as const;
type RowInputs = Combination<typeof rowAxes>;
const DATA = (disabled: boolean): TreeItemData[] => [
  { value: 'src', label: 'src', disabled, children: [{ value: 'app', label: 'app.ts' }] },
  { value: 'readme', label: 'README.md' },
];
const rowTemplate = ({ from, selected, current, disabled, open }: RowInputs) => {
  const state = `${selected ? 'defaultValue="src"' : ''} ${current ? 'current="src"' : ''} [defaultExpanded]="${open ? "['src']" : '[]'}"`;
  if (from === 'items')
    return `<div t0Tree aria-label="Files" ${state} [items]="${disabled ? 'off' : 'on'}"><div t0TreeItems></div></div>`;
  return `<div t0Tree aria-label="Files" ${state}>
    <div t0TreeItem value="src" ${attrs({ disabled })}>${row('src')}<div t0TreeGroup><div t0TreeItem value="app">${row('app.ts')}</div></div></div>
    <div t0TreeItem value="readme">${row('README.md')}</div>
  </div>`;
};
const rowParts = ({ from, selected, current, disabled, open }: RowInputs): PartContract[] => [
  {
    part: 'TreeItem src',
    selector: '[data-slot="tree-item"][id$="item-src"]',
    role: 'treeitem',
    name: 'src',
    slot: 'tree-item',
    attributes: {
      'aria-selected': String(selected),
      'aria-current': current ? 'page' : null,
      'aria-disabled': aria(disabled),
      'aria-expanded': String(open),
    },
    classes: ITEM.split(' '),
  },
  {
    part: 'TreeItemLabel src',
    selector: slot('tree-label', 'src'),
    slot: 'tree-label',
    attributes: {
      'data-selected': flag(selected),
      'data-current': flag(current),
      'data-disabled': flag(disabled),
      'data-expanded': flag(open),
      'data-branch': '',
    },
    classes: LABEL.split(' '),
  },
  {
    part: 'TreeItemIndicator src',
    selector: slot('tree-indicator', 'src'),
    slot: 'tree-indicator',
    attributes: { 'aria-hidden': 'true', 'data-branch': '', 'data-expanded': flag(open) },
    classes: INDICATOR.split(' '),
  },
  {
    part: 'TreeItemIndicator README.md',
    selector: slot('tree-indicator', 'readme'),
    attributes: { 'aria-hidden': 'true', 'data-branch': null, 'data-expanded': null },
    classes: INDICATOR.split(' '),
  },
  // A closed group of `t0TreeItems` is not in the page. One written by hand is, and hidden.
  {
    part: 'TreeGroup',
    selector: slot('tree-group', 'src'),
    count: from === 'items' && !open ? 0 : 1,
    attributes: { 'data-open': flag(open), hidden: flag(!open) },
    classes: GROUP.split(' '),
  },
];

const checkAxes = { checked: ['none', 'some', 'all'], from: ['parts', 'items'], userClass: [undefined, 'size-6 ps-9'] } as const;
type CheckInputs = Combination<typeof checkAxes>;
const CHECKED = { none: '[]', some: "['a']", all: "['a', 'b']" } as const;
const CHECK_DATA: TreeItemData[] = [{ value: 'all', label: 'All', children: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }] }];
const checkRow = (name: string, userClass?: string) =>
  `<span t0TreeItemLabel ${attrs({ class: userClass })}><span t0TreeItemIndicator ${attrs({ class: userClass })}></span><span t0TreeItemCheckbox ${attrs({ class: userClass })}></span><span>${name}</span></span>`;
const checkTemplate = ({ checked, from, userClass }: CheckInputs) => {
  const state = `aria-label="Parts" checkable mode="none" [defaultChecked]="${CHECKED[checked]}" [defaultExpanded]="['all']"`;
  if (from === 'items') return `<div t0Tree ${state} [items]="parts"><div t0TreeItems></div></div>`;
  return `<div t0Tree ${state}>
    <div t0TreeItem value="all" ${attrs({ class: userClass })}>${checkRow('All', userClass)}<div t0TreeGroup ${attrs({ class: userClass })}>
      <div t0TreeItem value="a">${checkRow('A')}</div>
      <div t0TreeItem value="b">${checkRow('B')}</div>
    </div></div>
  </div>`;
};
const checkParts = ({ checked, from, userClass }: CheckInputs): PartContract[] => {
  const own = from === 'parts' ? userClass : undefined;
  const box = (name: string, value: string, state: 'none' | 'some' | 'all', mine?: string): PartContract => ({
    part: `TreeItemCheckbox ${name}`,
    selector: slot('tree-checkbox', value),
    slot: 'tree-checkbox',
    attributes: {
      'aria-hidden': 'true',
      'data-checked': flag(state === 'all'),
      'data-unchecked': flag(state === 'none'),
      'data-indeterminate': flag(state === 'some'),
    },
    classes: override(CHECKBOX, mine).split(' '),
    absent: mine ? ['size-4'] : [],
  });
  return [
    {
      part: 'TreeItem All',
      selector: '[data-slot="tree-item"][id$="item-all"]',
      role: 'treeitem',
      name: 'All',
      attributes: { 'aria-checked': checked === 'some' ? 'mixed' : String(checked === 'all'), 'aria-selected': null },
      classes: override(ITEM, own).split(' '),
    },
    { part: 'TreeItemLabel All', selector: slot('tree-label', 'all'), classes: override(LABEL, own).split(' ') },
    { part: 'TreeItemIndicator All', selector: slot('tree-indicator', 'all'), classes: override(INDICATOR, own).split(' '), absent: own ? ['size-4'] : [] },
    { part: 'TreeGroup All', selector: slot('tree-group', 'all'), classes: override(GROUP, own).split(' ') },
    box('All', 'all', checked, own),
    box('A', 'a', checked === 'none' ? 'none' : 'all'),
    box('B', 'b', checked === 'all' ? 'all' : 'none'),
  ];
};

// `checkVariants` mounts a template with no component of its own, so the data is written into it.
const literal = (value: unknown) => JSON.stringify(value).replaceAll('"', "'");
const inline = (template: string) =>
  template
    .replace('[items]="on"', `[items]="${literal(DATA(false))}"`)
    .replace('[items]="off"', `[items]="${literal(DATA(true))}"`)
    .replace('[items]="parts"', `[items]="${literal(CHECK_DATA)}"`);

const treeRule = { component: 'tree-view', axes: treeAxes, template: treeTemplate, parts: treeParts };
const rowRule = { component: 'tree-view', axes: rowAxes, template: (inputs: RowInputs) => inline(rowTemplate(inputs)), parts: rowParts };
const checkRule = { component: 'tree-view', axes: checkAxes, template: (inputs: CheckInputs) => inline(checkTemplate(inputs)), parts: checkParts };

describe('Tree rules: K3', () => {
  it('K3: the tree, its highlight and an open group hold their contract for every combination of the inputs of the tree', async ({ task }) => {
    holds(task, await checkVariants({ ...treeRule, imports }));
  });

  it('K3: a row holds its contract in every state, written by hand or drawn from data', async ({ task }) => {
    holds(task, await checkVariants({ ...rowRule, imports }));
  });

  it('K3: the checkboxes show what is checked under them, and a user class wins on every part of a row', async ({ task }) => {
    holds(task, await checkVariants({ ...checkRule, imports }));
  });

  it('catches a broken mode input: a Tree that does not forward `mode`', async ({ task }) => {
    const Broken = forkPart(Tree, withoutInput(TreePrimitive, 'mode'));
    catches(task, await checkVariants({ ...treeRule, imports: swap(imports, Tree, Broken) }), /mode=multiple, .*aria-multiselectable is null, expected "true"/);
  });

  it('catches a broken lines input: a TreeGroup that does not carry the mark of the lines', async ({ task }) => {
    const Broken = forkPart(TreeGroup, withHost('[attr.data-lines]', undefined));
    catches(task, await checkVariants({ ...treeRule, imports: swap(imports, TreeGroup, Broken) }), /lines=true, .*data-lines is null, expected ""/);
  });

  it('catches a broken disabled input: a TreeItem that does not forward `disabled`', async ({ task }) => {
    const Broken = forkPart(TreeItem, withoutInput(TreeItemPrimitive, 'disabled'));
    catches(task, await checkVariants({ ...rowRule, imports: swap(imports, TreeItem, Broken) }), /from=parts, .*disabled=true, .*aria-disabled is null, expected "true"/);
  });

  it('catches a broken class binding: a TreeItemLabel that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(TreeItemLabel, withHost('[class]', undefined));
    catches(task, await checkVariants({ ...checkRule, imports: swap(imports, TreeItemLabel, Broken) }), /TreeItemLabel All \[.*lacks the class select-none/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

type Item = 'src' | 'app.ts' | 'locked' | 'README.md';
interface State {
  readonly open: boolean;
  readonly selected: Item | null;
  /** The item that has the tab stop. */
  readonly stop: Item;
  readonly focus: 'page' | 'Before' | 'After' | Item;
}
const fixture = `
  <button>Before</button>
  <div t0Tree aria-label="Files">
    <span t0TreeHighlight></span>
    <div t0TreeItem value="src">${row('src')}<div t0TreeGroup><div t0TreeItem value="app">${row('app.ts')}</div></div></div>
    <div t0TreeItem value="locked" disabled>${row('locked')}</div>
    <div t0TreeItem value="readme">${row('README.md')}</div>
  </div>
  <button>After</button>`;
const labelOf = (element: Element) => element.querySelector('[data-slot="tree-label"]')?.textContent?.trim() ?? '';
const itemOf = (name: string) => (body: HTMLElement) => [...body.querySelectorAll('[role="treeitem"]')].find((element) => labelOf(element) === name);
const rowOf = (name: string) => (body: HTMLElement) => itemOf(name)(body)?.querySelector('[data-slot="tree-label"]');
const arrowOf = (name: string) => (body: HTMLElement) => itemOf(name)(body)?.querySelector('[data-slot="tree-indicator"]');
const focusOf = (body: HTMLElement): string => {
  const active = body.ownerDocument.activeElement;
  if (!active || active === body) return 'page';
  return active.getAttribute('role') === 'treeitem' ? labelOf(active) : (active.textContent?.trim() ?? '');
};

// The reference model, from the WAI-ARIA tree view pattern and ui-sdk's tree page. The tree is one
// tab stop: the item that had focus last, or the first one. Down and Up go to the next and previous
// item that shows and stop at the ends, Home and End go to the first and last. Right opens a closed
// branch and goes to the first child of an open one. Left closes an open branch, and goes to the
// branch around any other item. A press and Enter select an item, and open or close a branch. Space
// selects alone, and clears the selection on the selected item. A press on the indicator opens or closes alone. A disabled item takes focus and
// nothing else.
const visible = (state: State): readonly Item[] => (state.open ? ['src', 'app.ts', 'locked', 'README.md'] : ['src', 'locked', 'README.md']);
const inTree = (focus: State['focus']): focus is Item => !['page', 'Before', 'After'].includes(focus);
const focusOn = (state: State, item: Item): State => ({ ...state, focus: item, stop: item });
const select = (state: State, item: Item): State => (item === 'locked' ? state : { ...state, selected: item });
const toggle = (state: State, item: Item): State => (item === 'src' ? { ...state, open: !state.open } : state);

const model: Model<State> = {
  initial: { open: false, selected: null, stop: 'src', focus: 'Before' },
  next(state, step) {
    if (step === 'press Tab' || step === 'press Shift+Tab') {
      const stops: State['focus'][] = ['page', 'Before', state.stop, 'After', 'page'];
      const at = state.focus === 'page' ? (step === 'press Tab' ? 0 : 4) : inTree(state.focus) ? 2 : stops.indexOf(state.focus);
      return { ...state, focus: stops[at + (step === 'press Tab' ? 1 : -1)]! };
    }
    const pressed = /^click (arrow )?(.*)$/.exec(step);
    if (pressed) {
      const item = pressed[2] as Item;
      const focused = focusOn(state, item);
      return pressed[1] ? toggle(focused, item) : toggle(select(focused, item), item);
    }
    const at = state.focus;
    if (!inTree(at)) return state;
    const items = visible(state);
    switch (step) {
      case 'press ArrowDown':
        return focusOn(state, items[Math.min(items.indexOf(at) + 1, items.length - 1)]!);
      case 'press ArrowUp':
        return focusOn(state, items[Math.max(items.indexOf(at) - 1, 0)]!);
      case 'press Home':
        return focusOn(state, items[0]!);
      case 'press End':
        return focusOn(state, items.at(-1)!);
      case 'press ArrowRight':
        return at !== 'src' ? state : state.open ? focusOn(state, 'app.ts') : toggle(state, at);
      case 'press ArrowLeft':
        return at === 'app.ts' ? focusOn(state, 'src') : at === 'src' && state.open ? toggle(state, at) : state;
      case 'press Enter':
        return toggle(select(state, at), at);
      case 'press Space':
        return state.selected === at ? { ...state, selected: null } : select(state, at);
      default:
        throw new Error(`HARNESS: the model has no step ${step}`);
    }
  },
  view(body) {
    const items = [...body.querySelectorAll<HTMLElement>('[role="treeitem"]')];
    const name = (element: Element | undefined) => (element ? (labelOf(element) as Item) : null);
    return {
      open: itemOf('src')(body)?.getAttribute('aria-expanded') === 'true',
      selected: name(items.find((element) => element.getAttribute('aria-selected') === 'true')),
      stop: name(items.find((element) => element.tabIndex === 0))!,
      focus: focusOf(body) as State['focus'],
    };
  },
};

// In place of `expandedMatchesOpen`, which reads `data-open` on the element that has `aria-expanded`
// or on the popup it controls. An item of a tree controls no popup: its group is inside it.
const aClosedGroupIsHidden: Invariant = {
  name: 'a group is shown exactly while its branch is open',
  check: ({ body }) => {
    for (const branch of body.querySelectorAll('[role="treeitem"][aria-expanded]')) {
      const open = branch.getAttribute('aria-expanded') === 'true';
      const group = branch.querySelector(':scope > [role="group"]');
      const shown = !!group && !group.hasAttribute('hidden');
      if (open !== shown) return `${labelOf(branch)} is ${open ? 'open' : 'closed'} and its group is ${shown ? 'shown' : 'hidden'}`;
      const turned = branch.querySelector('[data-slot="tree-indicator"]')!.hasAttribute('data-expanded');
      if (open !== turned) return `${labelOf(branch)} is ${open ? 'open' : 'closed'} and its chevron says otherwise`;
    }
    return undefined;
  },
};

const clickLocked = click('locked', rowOf('locked'));
const steps = [
  ...['Tab', 'Shift+Tab', 'ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft', 'Home', 'End', 'Enter', 'Space'].map(press),
  click('src', rowOf('src')),
  click('arrow src', arrowOf('src')),
  click('app.ts', rowOf('app.ts')),
  clickLocked,
];

const INVARIANTS = [...COMMON.filter((invariant) => invariant !== expandedMatchesOpen), aClosedGroupIsHidden];

const exploration = (parts: readonly unknown[], withSteps: readonly Step[] = steps) => ({
  component: 'tree-view',
  mount: () => mount(fixture, parts),
  // Focus starts on the button before the tree, as it would for someone who tabbed in.
  start: [press('Tab')],
  steps: withSteps,
  model,
  invariants: INVARIANTS,
});

// A checkable tree with a branch in a branch. Space checks, with all that is under a branch.
interface CheckState {
  readonly open: readonly string[];
  readonly checked: readonly string[];
  readonly focus: string;
}
const checkFixture = `
  <div t0Tree aria-label="Rights" checkable mode="none" [(checked)]="checked">
    <div t0TreeItem value="all">${checkRow('All')}<div t0TreeGroup>
      <div t0TreeItem value="read">${checkRow('Read')}</div>
      <div t0TreeItem value="write">${checkRow('Write')}<div t0TreeGroup><div t0TreeItem value="edit">${checkRow('Edit')}</div></div></div>
    </div></div>
  </div>
  <output>{{ checked.join() }}</output>`;
const LEAVES: Readonly<Record<string, readonly string[]>> = { All: ['read', 'edit'], Read: ['read'], Write: ['edit'], Edit: ['edit'] };
const checkModel: Model<CheckState> = {
  initial: { open: [], checked: [], focus: 'All' },
  next(state, step) {
    const { open, checked, focus } = state;
    const shown = ['All', ...(open.includes('All') ? ['Read', 'Write', ...(open.includes('Write') ? ['Edit'] : [])] : [])];
    const branch = focus === 'All' || focus === 'Write';
    if (step === 'press ArrowDown') return { ...state, focus: shown[shown.indexOf(focus) + 1] ?? focus };
    if (step === 'press ArrowRight') {
      if (!branch) return state;
      return open.includes(focus) ? { ...state, focus: shown[shown.indexOf(focus) + 1]! } : { ...state, open: [...open, focus].sort() };
    }
    if (step === 'press ArrowLeft') {
      if (branch && open.includes(focus)) return { ...state, open: open.filter((name) => name !== focus) };
      return { ...state, focus: focus === 'Edit' ? 'Write' : 'All' };
    }
    const leaves = LEAVES[focus]!;
    const all = leaves.every((leaf) => checked.includes(leaf));
    return { ...state, checked: ['read', 'edit'].filter((leaf) => (leaves.includes(leaf) ? !all : checked.includes(leaf))) };
  },
  view: (body) => ({
    open: ['All', 'Write'].filter((name) => itemOf(name)(body)?.getAttribute('aria-expanded') === 'true'),
    checked: ['read', 'edit'].filter((leaf) => body.querySelector('output')!.textContent!.split(',').includes(leaf)),
    focus: focusOf(body),
  }),
};
const theBoxSaysWhatTheItemSays: Invariant = {
  name: 'the box of an item and its `aria-checked` agree with the leaves under it',
  check: ({ body }) => {
    const value = body.querySelector('output')!.textContent!.split(',');
    for (const [name, leaves] of Object.entries(LEAVES)) {
      const element = itemOf(name)(body)!;
      const count = leaves.filter((leaf) => value.includes(leaf)).length;
      const expected = count === 0 ? 'false' : count === leaves.length ? 'true' : 'mixed';
      if (element.getAttribute('aria-checked') !== expected) return `${name} has aria-checked ${element.getAttribute('aria-checked')}, expected ${expected}`;
      const mark = { false: 'data-unchecked', true: 'data-checked', mixed: 'data-indeterminate' }[expected];
      if (!element.querySelector('[data-slot="tree-checkbox"]')!.hasAttribute(mark)) return `the box of ${name} lacks ${mark}`;
    }
    return undefined;
  },
};
const checkExploration = (parts: readonly unknown[]) => ({
  component: 'tree-view',
  mount: () => mount(checkFixture, parts, { checked: [] }),
  start: [press('Tab')],
  steps: ['ArrowDown', 'ArrowRight', 'ArrowLeft', 'Space'].map(press),
  model: checkModel,
  invariants: [...INVARIANTS, theBoxSaysWhatTheItemSays],
});

// Each exploration mounts the fixture a few hundred times, which is more than the default 5 seconds
// allow while other workers load the machine.
describe('Tree rules: K4', { timeout: scaled(60_000) }, () => {
  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(exploration(imports)));
  });

  it('K4: the keys open, close and check a branch in a branch, and the boxes agree with the leaves', async ({ task }) => {
    holds(task, await explore(checkExploration(imports)));
  });

  it('catches a broken disabled input: a TreeItem that does not forward `disabled`', async ({ task }) => {
    const Broken = forkPart(TreeItem, withoutInput(TreeItemPrimitive, 'disabled'));
    catches(task, await explore(exploration(swap(imports, TreeItem, Broken), [clickLocked])), /reference model: the model expects .*"selected":null.*the page shows .*"selected":"locked"/);
  });

  it('catches a broken checked input: a Tree that does not forward `checkable`', async ({ task }) => {
    const Broken = forkPart(Tree, withoutInput(TreePrimitive, 'checkable'));
    catches(task, await explore(checkExploration(swap(imports, Tree, Broken))), /the box of an item and its `aria-checked` agree/);
  });
});
