// K3 and K4 for tree-table.
//
// K3 property: for every mode of the table, and for a selected, a disabled, an open and a loading
// row with and without a user class, each part renders with its role, name, data-slot, the state
// attributes of that combination and every class of the nova style.
// Harm: a selected row that draws as any other, a disabled row a screen reader takes for one it can
// open, a chevron that points the wrong way, or a class of the app that a part ignores.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model, and the invariants hold in each. Harm: an arrow key that does not open, close or
// move, a table with two tab stops, focus lost in a row that closes, or a disabled row that opens.
// K4 scope: an uncontrolled table in `single` mode with one open row, one row inside it and one
// disabled row, between two buttons, in jsdom, left to right. Not covered: several selected rows,
// typing, `*`, Page Up and Page Down, a control in a cell and right to left (see tree-table.spec.ts),
// and how the rows move (verification/motion/tree-table.test.ts).
import { Presence } from '@/lib/presence';
import { override } from '@/lib/utils';
import { click, explore, press, type Model, type Step } from '../../../testing/explore';
import { COMMON, expandedMatchesOpen, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withoutInput, withTemplate } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { scaled } from '../../../testing/timeouts';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { TreeTable, TreeTableCell, TreeTableRow, TreeTableToggle } from './tree-table';

// ---- K3 ----------------------------------------------------------------------------------

const TABLE = 'w-full caption-bottom text-sm [--tree-table-indent:--spacing(5)]';
const ROW =
  'hover:bg-muted/50 data-selected:bg-muted group/tree-table-row motion-presence motion-fade motion-morph outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid data-branch:cursor-default data-disabled:opacity-50';
const CELL = 'align-middle whitespace-nowrap [&:has([role=checkbox])]:pe-0 px-2 [--tree-table-cell-y:--spacing(2)] relative after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:border-b after:border-border group-last/tree-table-row:after:hidden';
const FOLD =
  'motion-morph grid grid-rows-[1fr] content-center overflow-y-clip group-data-ending-style/tree-table-row:grid-rows-[0fr] group-data-starting-style/tree-table-row:grid-rows-[0fr]';
const TOGGLE =
  'relative ms-[calc((var(--tree-table-level)-1)*var(--tree-table-indent))] me-1.5 inline-flex h-lh w-4 items-center justify-center align-top text-muted-foreground motion-morph not-[[data-branch],[data-loading]]:invisible after:absolute after:-inset-1.5 rtl:rotate-180 data-expanded:rotate-90 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*="size-"])]:size-4';

const imports = [TreeTable, TreeTableCell, TreeTableRow, TreeTableToggle];
const flag = (on: boolean | undefined) => (on ? '' : null);
const aria = (on: boolean | undefined) => (on ? 'true' : null);
// `checkVariants` mounts a template with no component of its own, so the data is written into it.
const literal = (value: unknown) => JSON.stringify(value).replaceAll('"', "'");
const files = (disabled?: boolean) => [{ value: 'src', disabled, children: [{ value: 'app' }] }, { value: 'locked', disabled: true, children: [{ value: 'secret' }] }];
const table = (inputs: string, { row = '', part = '', data = files() }: { row?: string; part?: string; data?: unknown } = {}) => `
  <table t0TreeTable #table="t0TreeTable" aria-label="Files" [items]="${literal(data)}" ${inputs}>
    <tbody>
      @for (row of table.rows(); track row.item.value) {
        <tr t0TreeTableRow [value]="row.item.value" [present]="row.present" [presenceEnter]="row.added" (exited)="row.done()" ${row}>
          <td t0TreeTableCell ${part}><span t0TreeTableToggle ${part}></span>{{ row.item.value }}</td>
        </tr>
      }
    </tbody>
  </table>`;
const rowAt = (value: string) => `[data-slot="tree-table-row"][id$="-${value}"]`;

const tableAxes = { mode: [undefined, 'none', 'single', 'multiple'], expandOnPress: [true, false], userClass: [undefined, 'w-auto text-xs'] } as const;
type TableInputs = Combination<typeof tableAxes>;
const tableRule = {
  component: 'tree-table',
  axes: tableAxes,
  template: ({ mode, expandOnPress, userClass }: TableInputs) => table(attrs({ mode, expandOnPress, class: userClass })),
  parts: ({ mode, userClass }: TableInputs): PartContract[] => [
    {
      part: 'TreeTable',
      selector: '[data-slot="tree-table"]',
      role: 'treegrid',
      name: 'Files',
      slot: 'tree-table',
      attributes: { 'aria-multiselectable': aria(mode === 'multiple') },
      classes: override(TABLE, userClass).split(' '),
      absent: userClass ? ['w-full', 'text-sm'] : [],
    },
    {
      part: 'TreeTableRow src',
      selector: rowAt('src'),
      role: 'row',
      attributes: { 'aria-selected': mode === undefined || mode === 'none' ? null : 'false', 'aria-level': '1', 'aria-posinset': '1', 'aria-setsize': '2' },
      classes: ROW.split(' '),
    },
  ],
};

const rowAxes = { selected: [false, true], disabled: [false, true], open: [false, true], loading: [false, true], userClass: [undefined, 'px-6 text-xs me-3'] } as const;
type RowInputs = Combination<typeof rowAxes>;
const rowRule = {
  component: 'tree-table',
  axes: rowAxes,
  template: ({ selected, disabled, open, loading, userClass }: RowInputs) =>
    table(`mode="single" [defaultValue]="${selected ? "['src']" : '[]'}" [defaultExpanded]="${open ? "['src']" : '[]'}"`, {
      data: files(disabled),
      row: `[loading]="${loading} && row.item.value === 'src'" ${attrs({ class: userClass })}`,
      part: attrs({ class: userClass }),
    }),
  parts: ({ selected, disabled, open, loading, userClass }: RowInputs): PartContract[] => {
    const state = {
      'data-branch': '',
      'data-expanded': flag(open),
      'data-selected': flag(selected),
      'data-disabled': flag(disabled),
      'data-loading': flag(loading),
    };
    return [
      {
        part: 'TreeTableRow src',
        selector: rowAt('src'),
        role: 'row',
        name: 'src',
        slot: 'tree-table-row',
        attributes: {
          ...state,
          'aria-expanded': String(open),
          'aria-selected': String(selected),
          'aria-disabled': aria(disabled),
          'aria-busy': aria(loading),
        },
        classes: override(ROW, userClass).split(' '),
      },
      {
        part: 'TreeTableCell src',
        selector: `${rowAt('src')} > td`,
        slot: 'tree-table-cell',
        classes: override(CELL, userClass).split(' '),
        absent: userClass ? ['px-2'] : [],
      },
      // The three elements that fold a cell: the first cuts off, the second stays in its middle, the third is the space.
      { part: 'TreeTableCell src, the fold', selector: `${rowAt('src')} > td > div`, classes: FOLD.split(' ') },
      { part: 'TreeTableCell src, what folds', selector: `${rowAt('src')} > td > div > div`, classes: ['grid', 'min-h-0', 'content-center'], absent: ['overflow-y-clip'] },
      { part: 'TreeTableCell src, the space', selector: `${rowAt('src')} > td > div > div > div`, classes: ['py-(--tree-table-cell-y)'] },
      {
        part: 'TreeTableToggle src',
        selector: `${rowAt('src')} [data-slot="tree-table-toggle"]`,
        slot: 'tree-table-toggle',
        attributes: { ...state, 'aria-hidden': 'true' },
        classes: override(TOGGLE, userClass).split(' '),
        absent: userClass ? ['me-1.5'] : [],
      },
      { part: 'chevron', selector: `${rowAt('src')} .lucide-chevron-right`, count: loading ? 0 : 1 },
      { part: 'spinner', selector: `${rowAt('src')} .lucide-loader-circle.motion-spin`, count: loading ? 1 : 0 },
      {
        part: 'TreeTableRow app',
        selector: rowAt('app'),
        count: open ? 1 : 0,
        attributes: { 'aria-level': '2', 'aria-expanded': null, 'data-branch': null },
      },
    ];
  },
};

describe('TreeTable rules: K3', () => {
  it('K3: the table holds its contract for every combination of its inputs', async ({ task }) => {
    holds(task, await checkVariants({ ...tableRule, imports }));
  });

  it('K3: a row, its cell and its toggle hold their contract in every state, and a user class wins on each', async ({ task }) => {
    holds(task, await checkVariants({ ...rowRule, imports }));
  });

  it('catches a broken class binding: a TreeTable that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(TreeTable, withHost('[class]', undefined));
    catches(task, await checkVariants({ ...tableRule, imports: swap(imports, TreeTable, Broken) }), /TreeTable \[.*lacks the class caption-bottom/);
  });

  it('catches a broken spinner: a TreeTableToggle that always shows its chevron', async ({ task }) => {
    const Broken = forkPart(TreeTableToggle, withTemplate((source) => source.replace('@if (state().loading)', '@if (false)')));
    catches(task, await checkVariants({ ...rowRule, imports: swap(imports, TreeTableToggle, Broken) }), /loading=true, .*(chevron|spinner)/);
  });

  it('catches a broken fold: a TreeTableCell that cuts its content off at the track and not at the cell', async ({ task }) => {
    const Broken = forkPart(
      TreeTableCell,
      withTemplate((source) => source.replace(' content-center overflow-y-clip', '').replace('min-h-0 content-center', 'min-h-0 content-center overflow-y-clip')),
    );
    catches(task, await checkVariants({ ...rowRule, imports: swap(imports, TreeTableCell, Broken) }), /TreeTableCell src, the fold/);
  });

  it('catches a broken cell: a TreeTableCell that leaves out what is in it', async ({ task }) => {
    const Broken = forkPart(TreeTableCell, withTemplate((source) => source.replace('<ng-content />', '')));
    catches(task, await checkVariants({ ...rowRule, imports: swap(imports, TreeTableCell, Broken) }), /TreeTableRow src \[.*accessible name is not src/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

type Row = 'src' | 'app' | 'locked';
interface State {
  readonly open: boolean;
  readonly selected: Row | null;
  /** The row that has the tab stop. */
  readonly stop: Row;
  readonly focus: 'page' | 'Before' | 'After' | Row;
}
// A row that does not show keeps its selection, so the fixture writes it out.
const fixture = `<button>Before</button>${table('mode="single"')}<output>{{ table.state().value }}</output><button>After</button>`;
const nameOf = (element: Element) => element.querySelector('td')?.textContent?.trim() ?? '';
// A row on its way out is `inert`.
const rowsOf = (body: HTMLElement) => [...body.querySelectorAll<HTMLElement>('[data-slot="tree-table-row"]')].filter((row) => !row.inert);
const cellOf = (name: string) => (body: HTMLElement) => rowsOf(body).find((row) => nameOf(row) === name)?.querySelector('td');
const toggleOf = (name: string) => (body: HTMLElement) => cellOf(name)(body)?.querySelector('[data-slot="tree-table-toggle"]');

// The reference model, from the WAI-ARIA tree grid pattern whose rows take focus. The table is one
// tab stop: the row that had focus last, or the first one. Down and Up go along the rows that show
// and stop at the ends, Home and End go to the first and last. Right opens a closed row and goes to
// the first row inside an open one. Left closes an open row, and goes to the row around any other. A
// press and Enter select a row, and open or close one that has rows inside. Space selects alone, and
// clears the selection on the selected row. A press on the toggle opens or closes alone. A disabled
// row takes focus and nothing else. A row that closes takes the focus and the tab stop inside it.
const visible = (state: State): readonly Row[] => (state.open ? ['src', 'app', 'locked'] : ['src', 'locked']);
const inTable = (focus: State['focus']): focus is Row => !['page', 'Before', 'After'].includes(focus);
const focusOn = (state: State, row: Row): State => ({ ...state, focus: row, stop: row });
const select = (state: State, row: Row): State => (row === 'locked' ? state : { ...state, selected: row });
const toggle = (state: State, row: Row): State => (row === 'src' ? { ...state, open: !state.open } : state);

const model: Model<State> = {
  initial: { open: false, selected: null, stop: 'src', focus: 'Before' },
  next(state, step) {
    if (step === 'press Tab' || step === 'press Shift+Tab') {
      const stops: State['focus'][] = ['page', 'Before', state.stop, 'After', 'page'];
      const at = state.focus === 'page' ? (step === 'press Tab' ? 0 : 4) : inTable(state.focus) ? 2 : stops.indexOf(state.focus);
      return { ...state, focus: stops[at + (step === 'press Tab' ? 1 : -1)]! };
    }
    const pressed = /^click (toggle )?(.*)$/.exec(step);
    if (pressed) {
      const row = pressed[2] as Row;
      const focused = focusOn(state, row);
      return pressed[1] ? toggle(focused, row) : toggle(select(focused, row), row);
    }
    const at = state.focus;
    if (!inTable(at)) return state;
    const rows = visible(state);
    switch (step) {
      case 'press ArrowDown':
        return focusOn(state, rows[Math.min(rows.indexOf(at) + 1, rows.length - 1)]!);
      case 'press ArrowUp':
        return focusOn(state, rows[Math.max(rows.indexOf(at) - 1, 0)]!);
      case 'press Home':
        return focusOn(state, rows[0]!);
      case 'press End':
        return focusOn(state, rows.at(-1)!);
      case 'press ArrowRight':
        return at !== 'src' ? state : state.open ? focusOn(state, 'app') : toggle(state, at);
      case 'press ArrowLeft':
        return at === 'app' ? focusOn(state, 'src') : at === 'src' && state.open ? toggle(state, at) : state;
      case 'press Enter':
        return toggle(select(state, at), at);
      case 'press Space':
        return state.selected === at ? { ...state, selected: null } : select(state, at);
      default:
        throw new Error(`HARNESS: the model has no step ${step}`);
    }
  },
  view(body) {
    const rows = rowsOf(body);
    const name = (element: Element | undefined) => (element ? (nameOf(element) as Row) : null);
    const active = body.ownerDocument.activeElement;
    return {
      open: rows[0]?.getAttribute('aria-expanded') === 'true',
      selected: (body.querySelector('output')!.textContent || null) as Row | null,
      stop: name(rows.find((row) => row.tabIndex === 0))!,
      focus: (!active || active === body ? 'page' : active.matches('tr') ? nameOf(active) : active.textContent!.trim()) as State['focus'],
    };
  },
};

// In place of `expandedMatchesOpen`, which reads `data-open` on the element that has `aria-expanded`
// or on the popup it controls. A row of a tree grid controls no popup: the rows inside it follow it.
const rowsSayTheState: Invariant = {
  name: 'the rows inside a row are there exactly while it is open, and no other row than the value is selected',
  check: ({ body }) => {
    const rows = rowsOf(body);
    const selected = rows.filter((row) => row.getAttribute('aria-selected') === 'true').map(nameOf);
    const kept = body.querySelector('output')!.textContent;
    if (selected.some((row) => row !== kept)) return `the value is "${kept}" and ${selected.join()} says it is selected`;
    for (const [index, row] of rows.entries()) {
      const expanded = row.getAttribute('aria-expanded');
      if (expanded === null) continue;
      const inside = Number(rows[index + 1]?.getAttribute('aria-level')) > Number(row.getAttribute('aria-level'));
      if ((expanded === 'true') !== inside) return `${nameOf(row)} has aria-expanded="${expanded}" and the rows inside it are ${inside ? '' : 'not '}there`;
      if ((expanded === 'true') !== toggleOf(nameOf(row))(body)!.hasAttribute('data-expanded')) return `the chevron of ${nameOf(row)} does not say aria-expanded="${expanded}"`;
    }
    return undefined;
  },
};

const steps = [
  ...['Tab', 'Shift+Tab', 'ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft', 'Home', 'End', 'Enter', 'Space'].map(press),
  click('src', cellOf('src')),
  click('toggle src', toggleOf('src')),
  click('app', cellOf('app')),
  click('locked', cellOf('locked')),
  click('toggle locked', toggleOf('locked')),
];

const exploration = (parts: readonly unknown[], withSteps: readonly Step[] = steps) => ({
  component: 'tree-table',
  mount: () => mount(fixture, parts),
  // Focus starts on the button before the table, as it would for someone who tabbed in.
  start: [press('Tab')],
  steps: withSteps,
  model,
  invariants: [...COMMON.filter((invariant) => invariant !== expandedMatchesOpen), rowsSayTheState],
});

describe('TreeTable rules: K4', { timeout: scaled(60_000) }, () => {
  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(exploration(imports)));
  });

  it('catches a broken keyboard: a TreeTableRow that takes the key that opens it away', async ({ task }) => {
    const Broken = forkPart(TreeTableRow, withHost('(keydown.arrowright)', '$event.preventDefault()'));
    catches(task, await explore(exploration(swap(imports, TreeTableRow, Broken))), /press ArrowRight/);
  });

  it('catches a broken exit: a TreeTableRow that does not forward `present`', async ({ task }) => {
    const Broken = forkPart(TreeTableRow, withoutInput(Presence, 't0Presence'));
    catches(task, await explore(exploration(swap(imports, TreeTableRow, Broken))), /the rows inside a row are there exactly while it is open/);
  });
});
