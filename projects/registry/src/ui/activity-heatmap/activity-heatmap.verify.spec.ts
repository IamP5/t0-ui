// K3 and K4 for activity heatmap.
//
// K3 property: for every combination of legend, language and user class, the heatmap renders as a
// grid with its name, each day as a cell with its text, its level and the classes that draw it, and
// the user class on top. Harm: a day that a screen reader reads as busy and that looks empty, or a
// grid with no name.
//
// K4 property: from the first render, every state the keys and clicks below can reach agrees with
// the reference model, and the invariants hold in each. Harm: an arrow key that goes to the wrong
// day, focus on an empty place, or a grid with more than one tab stop.
// K4 scope: nine days in two weeks between two buttons, in jsdom, left to right. Not covered: the
// other direction, the tooltip, a change of the days and focusDay (see activity-heatmap.spec.ts),
// and the motion and the scrolling (verification/motion/activity-heatmap.test.ts).
import { override } from '@/lib/utils';
import { click, explore, press, type Model } from '../../../testing/explore';
import { COMMON } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { scaled } from '../../../testing/timeouts';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { ActivityHeatmap, ActivityHeatmapDay, ActivityHeatmapGrid } from './activity-heatmap';

const ROOT = 'grid w-fit max-w-full grid-cols-[auto_minmax(0,1fr)] gap-x-1 gap-y-2 [--cell-size:--spacing(3)] [--heatmap-color:var(--primary)]';
const FILL =
  'rounded-[3px] bg-(--heatmap-color)/8 data-[level=1]:bg-(--heatmap-color)/25 data-[level=2]:bg-(--heatmap-color)/50 data-[level=3]:bg-(--heatmap-color)/75 data-[level=4]:bg-(--heatmap-color) size-(--cell-size)';
const DAY = `${FILL} motion-effects motion-fade motion-zoom min-w-(--cell-size) scroll-mx-0.75 p-0 outline-offset-1 outline-ring focus-visible:outline-2`;
const LABEL = 'text-xs p-0 text-start font-normal whitespace-nowrap text-muted-foreground';
const DATA = { '2026-05-05': 1, '2026-05-07': 8, '2026-05-13': 4 };

// ---- K3 ----------------------------------------------------------------------------------

const axes = {
  legend: [undefined, false],
  locale: [undefined, 'de-DE'],
  userClass: [undefined, 'gap-4 [--cell-size:--spacing(5)] [--heatmap-color:var(--chart-2)]'],
} as const;
type Inputs = Combination<typeof axes>;
const template = ({ legend, locale, userClass }: Inputs) =>
  `<div t0ActivityHeatmap label="Commits" [data]="{ '2026-05-05': 1, '2026-05-07': 8, '2026-05-13': 4 }" ${attrs({ legend, locale, class: userClass })}></div>`;
const LEVELS = { '5': 1, '6': 0, '7': 4, '13': 2 } as const;
const parts = ({ legend, locale, userClass }: Inputs): PartContract[] => [
  {
    part: 'ActivityHeatmap',
    selector: '[data-slot="activity-heatmap-container"]',
    classes: override(ROOT, userClass).split(' '),
    absent: userClass ? ['gap-x-1', 'gap-y-2', '[--cell-size:--spacing(3)]', '[--heatmap-color:var(--primary)]'] : [],
  },
  {
    part: 'ActivityHeatmapGrid',
    selector: 'table[data-slot="activity-heatmap"]',
    role: 'grid',
    name: 'Commits',
    attributes: { 'aria-readonly': 'true' },
    classes: ['border-separate', 'border-spacing-0.75'],
  },
  ...Object.entries(LEVELS).map(([date, level]): PartContract => {
    const name = `${DATA[`2026-05-${date.padStart(2, '0')}` as keyof typeof DATA] ?? 0} on ${locale ? `${date}. Mai 2026` : `May ${date}, 2026`}`;
    return {
      part: `ActivityHeatmapDay of level ${level}`,
      selector: `[data-slot="activity-heatmap-day"][aria-label="${name}"]`,
      role: 'gridcell',
      name,
      attributes: { 'data-level': String(level), tabindex: date === '13' ? '0' : '-1', 'data-starting-style': null },
      classes: DAY.split(' '),
    };
  }),
  { part: 'weekday', selector: 'tbody tr:first-child > th', role: 'rowheader', name: locale ? 'Montag' : 'Sunday', attributes: { scope: 'row' }, classes: ['p-0'] },
  {
    part: 'weekday in view',
    selector: '[data-slot="activity-heatmap-weekdays"][aria-hidden="true"] > :nth-child(3)',
    classes: [...LABEL.split(' '), 'block', 'h-(--cell-size)', 'leading-(--cell-size)'],
  },
  { part: 'month', selector: 'thead[aria-hidden="true"] td[colspan]', classes: LABEL.split(' ') },
  { part: 'legend', selector: '[data-slot="activity-heatmap-legend"][aria-hidden="true"]', count: legend === false ? 0 : 1 },
  ...(legend === false ? [] : [{ part: 'legend swatch', selector: '[data-slot="activity-heatmap-legend"] > [data-level="3"]', classes: FILL.split(' ') }]),
];

const imports = [ActivityHeatmap];
const rule = { component: 'activity-heatmap', axes, template, parts };
/** The heatmap with another part in its own template. */
const heatmapWith = (Part: typeof ActivityHeatmapDay | typeof ActivityHeatmapGrid, Broken: unknown) =>
  forkPart(ActivityHeatmap, (config) => ({ ...config, imports: swap(config['imports'] as unknown[], Part, Broken) as never }));

describe('ActivityHeatmap rules: K3', () => {
  it('K3: holds its contract for every combination of legend, language and user class', async ({ task }) => {
    holds(task, await checkVariants({ ...rule, imports }));
  });

  it('catches a broken level: a day that does not say how busy it was', async ({ task }) => {
    const Broken = heatmapWith(ActivityHeatmapDay, forkPart(ActivityHeatmapDay, withHost('[attr.data-level]', undefined)));
    catches(task, await checkVariants({ ...rule, imports: [Broken] }), /ActivityHeatmapDay of level 4 \[.*data-level is null, expected "4"/);
  });

  it('catches a broken name: a day with no text', async ({ task }) => {
    const Broken = heatmapWith(ActivityHeatmapDay, forkPart(ActivityHeatmapDay, withHost('[attr.aria-label]', undefined)));
    catches(task, await checkVariants({ ...rule, imports: [Broken] }), /ActivityHeatmapDay of level 4 \[.*0 elements match/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

// The reference model, from the WAI-ARIA grid pattern. The place of each day, by row and column:
// Sunday is row 0. An arrow key goes to the next day in its direction and stops at the last one. Home
// and End go to the ends of the row. Enter and
// Space do nothing. The grid is one tab stop.
const PLACES: Readonly<Record<string, readonly [row: number, col: number]>> = {
  '10': [0, 1],
  '11': [1, 1],
  '5': [2, 0],
  '12': [2, 1],
  '6': [3, 0],
  '13': [3, 1],
  '7': [4, 0],
  '8': [5, 0],
  '9': [6, 0],
};
const ORDER = Object.keys(PLACES).sort((a, b) => PLACES[a]![0] - PLACES[b]![0] || PLACES[a]![1] - PLACES[b]![1]);
type Focus = 'page' | 'Before' | 'day' | 'After';
interface State {
  /** The day with the tab stop. */
  readonly day: string;
  readonly focus: Focus;
}
const dateOf = (cell: Element | null | undefined) => /May (\d+)/.exec(cell?.getAttribute('aria-label') ?? '')?.[1] ?? '';
const move = (from: string, key: string): string => {
  const [row, col] = PLACES[from]!;
  const inRow = ORDER.filter((day) => PLACES[day]![0] === row);
  const inCol = ORDER.filter((day) => PLACES[day]![1] === col);
  const beside = (list: readonly string[], by: number) => list[list.indexOf(from) + by] ?? from;
  switch (key) {
    case 'ArrowRight':
      return beside(inRow, 1);
    case 'ArrowLeft':
      return beside(inRow, -1);
    case 'ArrowDown':
      return beside(inCol, 1);
    case 'ArrowUp':
      return beside(inCol, -1);
    case 'Home':
      return inRow[0]!;
    case 'End':
      return inRow.at(-1)!;
    default:
      return from;
  }
};
const STOPS: readonly Focus[] = ['Before', 'day', 'After'];
const model: Model<State> = {
  initial: { day: '13', focus: 'Before' },
  next(state, step) {
    if (step.startsWith('click ')) return { day: step.slice(6), focus: 'day' };
    const key = step.replace('press ', '');
    if (key === 'Tab') return { ...state, focus: state.focus === 'page' ? 'Before' : (STOPS[STOPS.indexOf(state.focus) + 1] ?? 'page') };
    if (key === 'Shift+Tab') return { ...state, focus: state.focus === 'page' ? 'After' : (STOPS[STOPS.indexOf(state.focus) - 1] ?? 'page') };
    return state.focus === 'day' ? { ...state, day: move(state.day, key) } : state;
  },
  view: (body) => {
    const active = body.ownerDocument.activeElement;
    const focus = !active || active === body ? 'page' : active.matches('[role="gridcell"]') ? 'day' : (active.textContent!.trim() as Focus);
    return { day: dateOf(body.querySelector('[role="gridcell"][tabindex="0"]')), focus };
  },
};
const day = (date: string) => (body: HTMLElement) => [...body.querySelectorAll<HTMLElement>('[role="gridcell"]')].find((cell) => dateOf(cell) === date);
const exploration = (imports: readonly unknown[]) => ({
  component: 'activity-heatmap',
  mount: () => mount('<button>Before</button><div t0ActivityHeatmap label="Commits" [data]="data"></div><button>After</button>', imports, { data: DATA }),
  start: [press('Tab')],
  steps: [...['Tab', 'Shift+Tab', 'ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'Enter', 'Space'].map((key) => press(key)), click('6', day('6'))],
  model,
  invariants: COMMON,
});

describe('ActivityHeatmap rules: K4', { timeout: scaled(60_000) }, () => {
  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(exploration(imports)));
  });

  it('catches a broken name: days that all read as the same one', async ({ task }) => {
    const Broken = heatmapWith(ActivityHeatmapDay, forkPart(ActivityHeatmapDay, withHost('[attr.aria-label]', "'0 on May 13, 2026'")));
    catches(task, await explore(exploration([Broken])), /reference model/);
  });
});
