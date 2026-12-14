// K3 and K4 for json-viewer.
//
// K3 property: for a value of each type, closed and open, with one page and with more, and with a
// user class: the viewer is a named tree, the row of the value and of its first child have their name,
// their type, their place in the tree and every class of the nova style.
// Harm: a value whose type cannot be told, a closed object that says it is open, rows of a long list
// that are missing with no sign, or a class of the app that loses.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model, and the invariants hold in each. Harm: a copy button that cannot be reached with
// the keyboard, one that opens the row it is on, or focus lost when "Show more" goes away.
// K4 scope: a closed list with one more item than a page, between two buttons, with the keyboard, in
// jsdom. Not covered: the mouse, which json-viewer.spec.ts has, the other keys of a tree, which
// tree-view.spec.ts has, and where things are, which verification/motion/json-viewer.test.ts measures.
import { getDebugNode } from '@angular/core';
import { override } from '@/lib/utils';
import { explore, press, type Model } from '../../../testing/explore';
import { COMMON, expandedMatchesOpen, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, withHost, withTemplate } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { scaled } from '../../../testing/timeouts';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { JsonViewer, type JsonType } from './json-viewer';

// ---- K3 ----------------------------------------------------------------------------------

const LABEL =
  "gap-2 rounded-md text-start text-sm flex min-w-0 cursor-default ps-[calc(var(--tree-padding)+(var(--tree-level,1)-1)*var(--tree-indent))] select-none hover:bg-accent/50 hover:text-accent-foreground min-h-8 items-start py-[calc((--spacing(8)-1lh)/2)] pe-9 not-data-highlight-target:has-[+button:hover]:bg-accent/50 has-[+button:hover]:text-accent-foreground";
const GROUP =
  'relative flex flex-col motion-collapse motion-fade [--motion-collapse-height:var(--tree-group-height)] before:absolute before:inset-y-0 before:start-[calc(var(--tree-padding)+(var(--tree-level,1)-1)*var(--tree-indent)+--spacing(2))] before:-z-20 before:w-px before:bg-border';
const MIX = 'text-[color:color-mix(in_oklab,var(--primary),var(--foreground)_50%)]';
const MUTED = 'text-muted-foreground';

/** A value of each type, as a template writes it, with its text and the classes of its color. */
const VALUES: Readonly<Record<JsonType, { readonly code: string; readonly text: string; readonly color: string }>> = {
  string: { code: "'ab'", text: '"ab"', color: 'text-[color:color-mix(in_oklab,var(--chart-4),var(--foreground)_20%)] dark:text-chart-1' },
  number: { code: '42', text: '42', color: MIX },
  boolean: { code: 'true', text: 'true', color: MIX },
  null: { code: 'null', text: 'null', color: MUTED },
  undefined: { code: 'undefined', text: 'undefined', color: MUTED },
  object: { code: "{ a: 1, b: 2, c: 3, d: 4 }", text: '{a, b, c, …}', color: MUTED },
  array: { code: '[1, 2, 3, 4]', text: '[4 items]', color: MUTED },
};

const axes = {
  type: allOf<JsonType>()(['string', 'number', 'boolean', 'null', 'undefined', 'object', 'array']),
  depth: [undefined, 0],
  pageSize: [undefined, 3],
  label: [undefined, 'Body'],
  userClass: [undefined, 'w-64 p-2'],
} as const;
type Inputs = Combination<typeof axes>;
const template = ({ type, depth, pageSize, label, userClass }: Inputs) =>
  `<div t0JsonViewer name="body" [value]="${VALUES[type].code}" ${attrs({ defaultExpandedDepth: depth, pageSize, 'aria-label': label, class: userClass })}></div>`;
const at = (path: string) => `[role="treeitem"][data-path="${path}"]`;
const parts = ({ type, depth, pageSize, label, userClass }: Inputs): PartContract[] => {
  const branch = type === 'object' || type === 'array';
  const open = branch && depth !== 0;
  const child = type === 'array' ? 'body[0]' : 'body.a';
  return [
    {
      part: 'JsonViewer',
      selector: '[t0JsonViewer]',
      slot: 'json-viewer',
      attributes: { 'aria-label': null },
      classes: override('w-full min-w-0', userClass).split(' '),
      absent: userClass ? ['w-full'] : [],
    },
    { part: 'JsonViewer, the tree', selector: '[role="tree"]', role: 'tree', name: label ?? 'JSON', slot: 'tree', attributes: { dir: 'ltr' } },
    {
      part: 'JsonViewer, the first row',
      selector: at('body'),
      role: 'treeitem',
      name: `body: ${VALUES[type].text}`,
      attributes: { 'aria-expanded': branch ? String(open) : null, 'aria-level': '1', 'aria-selected': null },
      classes: ['relative'],
    },
    { part: 'JsonViewer, the label', selector: `${at('body')} > [data-slot="tree-label"]`, classes: LABEL.split(' '), absent: ['items-center', 'py-1'] },
    { part: 'JsonViewer, the chevron', selector: `${at('body')} > * > [data-slot="tree-indicator"]`, classes: ['h-lh', 'rtl:not-data-expanded:rotate-0', 'data-expanded:rotate-90'] },
    {
      part: 'JsonViewer, the text',
      selector: `${at('body')} > * > code`,
      classes: ['min-w-0', 'flex-1', ...(branch ? ['truncate'] : ['wrap-anywhere', 'select-text'])],
      absent: branch ? ['wrap-anywhere', 'select-text'] : ['truncate'],
    },
    { part: 'JsonViewer, the value', selector: `${at('body')} > * > code > [data-type]`, attributes: { 'data-type': type }, classes: VALUES[type].color.split(' ') },
    { part: 'JsonViewer, the group', selector: '[role="group"]', count: open ? 1 : 0, role: 'group', attributes: { 'data-open': '' }, classes: GROUP.split(' ') },
    {
      part: 'JsonViewer, a child',
      selector: at(child),
      count: open ? 1 : 0,
      role: 'treeitem',
      name: type === 'array' ? '0: 1' : 'a: 1',
      attributes: { 'aria-level': '2', 'aria-expanded': null },
    },
    {
      part: 'JsonViewer, the row that shows more',
      selector: '[role="treeitem"]:not([data-path])',
      count: open && pageSize ? 1 : 0,
      role: 'treeitem',
      name: 'Show 1 more of 1',
      attributes: { 'aria-level': '2' },
    },
  ];
};
const check = (viewer: unknown) => checkVariants({ component: 'json-viewer', axes, imports: [viewer], template, parts });

describe('JsonViewer rules: K3', { timeout: scaled(60_000) }, () => {
  it('K3: holds its contract for a value of every type and every combination of inputs', async ({ task }) => {
    holds(task, await check(JsonViewer));
  });

  it('catches a broken class binding: a viewer that drops the class of the app', async ({ task }) => {
    catches(task, await check(forkPart(JsonViewer, withHost('[class]', undefined))), /lacks the class w-full/);
  });

  it('catches a broken name: a viewer that does not name its tree', async ({ task }) => {
    const Broken = forkPart(JsonViewer, withTemplate((text) => text.replace('[attr.aria-label]="label()"', '')));
    catches(task, await check(Broken), /the tree \[.*accessible name is not JSON/);
  });

  it('catches a broken open state: a viewer that does not tell the tree what is open', async ({ task }) => {
    const Broken = forkPart(JsonViewer, withTemplate((text) => text.replace('[expanded]="expanded()"', '')));
    catches(task, await check(Broken), /aria-expanded is "false", expected "true"/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

type Row = 'log' | '0' | '1' | 'more';
interface State {
  readonly open: boolean;
  /** Whether the second page shows, or will when the list opens again. */
  readonly all: boolean;
  /** The row that has the tab stop. */
  readonly stop: Row;
  /** `copy` is the copy button of the row with the tab stop. */
  readonly focus: 'page' | 'Before' | 'After' | 'copy' | Row;
  /** The copy buttons on the page. */
  readonly buttons: readonly string[];
}
const fixture = `
  <button>Before</button>
  <div t0JsonViewer name="log" defaultExpandedDepth="0" pageSize="1" [value]="['a', 'b']"></div>
  <button>After</button>`;
const PATHS: Readonly<Record<Row, string | null>> = { log: 'log', '0': 'log[0]', '1': 'log[1]', more: null };
const isRow = (focus: string): focus is Row => Object.hasOwn(PATHS, focus);

// The model is the WAI-ARIA tree view pattern with one more tab stop: the copy button of the row with
// focus. Enter on that button opens nothing. "Show more" goes away with the last page, and the first
// new row takes its focus.
const withButtons = (state: State): State => {
  const row = state.focus === 'copy' ? state.stop : state.focus;
  return { ...state, buttons: isRow(row) && PATHS[row] ? [`Copy ${PATHS[row]}`] : [] };
};
const step = (state: State, name: string): State => {
  const { open, all, stop, focus } = state;
  const row = focus === 'copy' ? stop : focus;
  const rows: readonly Row[] = open ? ['log', '0', all ? '1' : 'more'] : ['log'];
  // An arrow with no row to go to leaves the focus where it is, on the button too.
  const go = (by: number): State => {
    const to = isRow(row) ? rows[rows.indexOf(row) + by] : undefined;
    return to ? { ...state, focus: to, stop: to } : state;
  };
  switch (name) {
    case 'press Tab':
    case 'press Shift+Tab': {
      // The button is there while the focus is in its row.
      const hasButton = row === stop && stop !== 'more';
      const stops: readonly State['focus'][] = ['Before', stop, ...(hasButton ? (['copy'] as const) : []), 'After'];
      const by = name === 'press Tab' ? 1 : -1;
      const from = focus === 'page' ? (by === 1 ? -1 : stops.length) : stops.indexOf(focus);
      return { ...state, focus: stops[from + by] ?? 'page' };
    }
    case 'press ArrowDown':
      return go(1);
    case 'press ArrowUp':
      return go(-1);
    case 'press Enter':
      if (focus === 'log') return { ...state, open: !open };
      return focus === 'more' ? { ...state, all: true, focus: '1', stop: '1' } : state;
    default:
      throw new Error(`HARNESS: the model has no step ${name}`);
  }
};
const model: Model<State> = {
  initial: { open: false, all: false, stop: 'log', focus: 'page', buttons: [] },
  next: (state, name) => withButtons(step(state, name)),
  view(body) {
    const rowName = (element: Element | null) =>
      (Object.keys(PATHS) as Row[]).find((name) => PATHS[name] === (element?.getAttribute('data-path') ?? null)) ?? 'more';
    const viewer = body.querySelector<HTMLElement>('[t0JsonViewer]')!;
    const active = body.ownerDocument.activeElement;
    const focus = (): State['focus'] => {
      if (!active || active === body) return 'page';
      if (!viewer.contains(active)) return active.textContent!.trim() as 'Before';
      return active.tagName === 'BUTTON' ? 'copy' : rowName(active);
    };
    return {
      open: viewer.querySelector('[data-path="log"]')!.getAttribute('aria-expanded') === 'true',
      // A closed list does not show how much of it is drawn.
      all: (getDebugNode(viewer)!.componentInstance as JsonViewer).limitOf('log') > 1,
      stop: rowName(viewer.querySelector('[role="treeitem"][tabindex="0"]')),
      focus: focus(),
      buttons: [...viewer.querySelectorAll('button')].map((button) => button.getAttribute('aria-label')!),
    };
  },
};
// In place of `expandedMatchesOpen`, which reads `data-open`: a tree item says `data-expanded`.
const itemsShowWhileOpen: Invariant = {
  name: 'the items of the list show exactly while it is open',
  check: ({ body }) => {
    const open = body.querySelector('[data-path="log"]')!.getAttribute('aria-expanded') === 'true';
    const shown = !!body.querySelector('[data-path="log[0]"]');
    return open === shown ? undefined : `the list is ${open ? 'open' : 'closed'} and its items are ${shown ? 'shown' : 'not there'}`;
  },
};
const search = (part: unknown) =>
  explore<State>({
    component: 'json-viewer',
    mount: () => mount(fixture, [part]),
    steps: [press('Tab'), press('Shift+Tab'), press('ArrowDown'), press('ArrowUp'), press('Enter')],
    model,
    invariants: [...COMMON.filter((invariant) => invariant !== expandedMatchesOpen), itemsShowWhileOpen],
    // The longest way goes to the last row, shows the rest, closes the list and leaves it by each side.
    bound: { depth: 20 },
  });

describe('JsonViewer rules: K4', { timeout: scaled(120_000) }, () => {
  it('K4: every state the keyboard can reach agrees with the model', async ({ task }) => {
    const result = await search(JsonViewer);
    holds(task, result);
    expect(result.complete).toBe(true);
  });

  it('catches a broken copy button: one that the row with focus does not get', async ({ task }) => {
    const Broken = forkPart(JsonViewer, withTemplate((text) => text.replace('(focusin)="active.set(pathAt($event))"', '')));
    catches(task, await search(Broken), /reference model: the model expects .*"buttons":\["Copy log"\]/);
  });

  it('catches a broken "Show more": one that does nothing', async ({ task }) => {
    const Broken = forkPart(JsonViewer, withTemplate((text) => text.replace('(action)="press($event)"', '')));
    catches(task, await search(Broken), /reference model: the model expects \{"open":true,"all":true/);
  });
});
