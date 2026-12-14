// K3 and K4 for treemap.
//
// K3 property: for every combination of color, level, button and user class, the treemap renders as a
// list with its name, each tile as an item with its text, its place and the classes of its color, and
// the user class on top. Harm: a tile that a screen reader can not name, or one with the color of
// another group.
//
// K4 property: from the first render, every state the keys and clicks below can reach agrees with
// the reference model, and the invariants hold in each. Harm: an arrow key that goes to a tile that is
// not beside, or a treemap with no tab stop or two.
// K4 scope: one large tile with two on its right, between two buttons, in jsdom, left to right. jsdom
// has no layout, so the boxes are made from the places the treemap writes. Not covered: right to
// left, levels, and the motion (verification/motion/treemap.test.ts).
import { override } from '@/lib/utils';
import { click, explore, press, type Model } from '../../../testing/explore';
import { COMMON } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { scaled } from '../../../testing/timeouts';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { Treemap, TreemapButton, TreemapItem, TreemapLabel, TreemapValue } from './treemap';

const imports = [Treemap, TreemapButton, TreemapItem, TreemapLabel, TreemapValue];

// ---- K3 ----------------------------------------------------------------------------------

const axes = {
  color: [undefined, 1, 2, 3, 4, 5],
  level: [undefined, 1, 2, 3, 4],
  button: [false, true],
  userClass: [undefined, 'rounded-none bg-muted'],
} as const;
type Inputs = Combination<typeof axes>;
const template = ({ color, level, button, userClass }: Inputs) => {
  const text = '<span t0TreemapLabel>Photos</span> <span t0TreemapValue>60 GB</span>';
  return `
    <ul t0Treemap aria-label="Storage" ${attrs({ class: userClass && 'aspect-square' })}>
      <li id="photos" t0TreemapItem="photos" value="60" ${attrs({ color, level, class: userClass })}>${button ? `<button t0TreemapButton>${text}</button>` : text}</li>
      <li t0TreemapItem="none" value="0">None</li>
    </ul>`;
};
const ITEM = 'absolute flex flex-col overflow-clip rounded-md text-foreground [container:treemap-item/size] has-[>:focus-visible]:outline-2 outline-ring motion-presence motion-fade motion-zoom';
const parts = ({ color, level, button, userClass }: Inputs): PartContract[] => {
  const fill = `bg-[color-mix(in_oklab,var(--${color ? `chart-${color}` : 'primary'})_${(level ?? 2) * 10}%,var(--background))]`;
  return [
    {
      part: 'Treemap',
      selector: 'ul',
      role: 'list',
      // Safari takes the role away from a list with no markers, unless it is written.
      attributes: { role: 'list' },
      name: 'Storage',
      slot: 'treemap',
      classes: override('relative aspect-video w-full list-none', userClass && 'aspect-square').split(' '),
      absent: userClass ? ['aspect-video'] : [],
    },
    {
      part: 'TreemapItem',
      selector: '#photos',
      role: 'listitem',
      slot: 'treemap-item',
      attributes: { hidden: null, 'data-level': String(level ?? 2), 'data-starting-style': null },
      classes: override(`${ITEM} ${fill}`, userClass).split(' '),
      absent: userClass ? [fill, 'rounded-md'] : [],
    },
    { part: 'TreemapItem with no value', selector: 'li:last-child', attributes: { hidden: '' } },
    { part: 'TreemapLabel', selector: '[t0TreemapLabel]', slot: 'treemap-label', classes: ['truncate', 'font-medium', 'text-xs/relaxed'] },
    { part: 'TreemapValue', selector: '[t0TreemapValue]', slot: 'treemap-value', classes: ['truncate', 'tabular-nums', 'text-xs/relaxed'] },
    ...(button
      ? [
          {
            part: 'TreemapButton',
            selector: 'button',
            role: 'button',
            // jsdom lays nothing out, so it leaves out the space between two blocks.
            name: /^Photos ?60 GB$/,
            slot: 'treemap-button',
            attributes: { type: 'button', tabindex: '0' },
            classes: ['size-full', 'text-start', 'outline-none', 'hover:bg-foreground/5'],
          } satisfies PartContract,
        ]
      : []),
  ];
};
const rule = { component: 'treemap', axes, template, parts };

describe('Treemap rules: K3', { timeout: scaled(60_000) }, () => {
  it('K3: every part holds its contract for every combination of color, level, button and user class', async ({ task }) => {
    holds(task, await checkVariants({ ...rule, imports }));
  });

  it('catches a broken color: a tile that does not bind its classes', async ({ task }) => {
    const Broken = forkPart(TreemapItem, withHost('[class]', undefined));
    catches(task, await checkVariants({ ...rule, imports: swap(imports, TreemapItem, Broken) }), /TreemapItem \[.*lacks the class bg-\[color-mix/);
  });

  it('catches a broken place: a tile with no value that is on the page', async ({ task }) => {
    const Broken = forkPart(TreemapItem, withHost('[hidden]', undefined));
    catches(task, await checkVariants({ ...rule, imports: swap(imports, TreemapItem, Broken) }), /TreemapItem with no value \[.*hidden is null/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const TILES = ['photos', 'music', 'mail'] as const;
type Tile = (typeof TILES)[number];
type Focus = 'page' | 'Before' | 'After' | Tile;
interface State {
  /** The tile with the tab stop. */
  readonly tile: Tile;
  readonly focus: Focus;
}
// The reference model. Photos fill the left side, and music is above mail on the right. An arrow key
// goes to the tile beside in its direction and stays at an edge. Home and End go to the ends of the
// list. Enter and Space press the tile, which moves nothing here. The treemap is one tab stop.
const BESIDE: Readonly<Record<Tile, Readonly<Record<string, Tile>>>> = {
  photos: { ArrowRight: 'music' },
  music: { ArrowLeft: 'photos', ArrowDown: 'mail' },
  mail: { ArrowLeft: 'photos', ArrowUp: 'music' },
};
const move = (from: Tile, key: string): Tile => (key === 'Home' ? 'photos' : key === 'End' ? 'mail' : (BESIDE[from][key] ?? from));
const isTile = (focus: Focus): focus is Tile => (TILES as readonly string[]).includes(focus);
const model: Model<State> = {
  initial: { tile: 'photos', focus: 'Before' },
  next(state, step) {
    if (step.startsWith('click ')) {
      const tile = step.slice(6) as Tile;
      return { tile, focus: tile };
    }
    const key = step.replace('press ', '');
    const stops: readonly Focus[] = ['Before', state.tile, 'After'];
    if (key === 'Tab') return { ...state, focus: state.focus === 'page' ? 'Before' : (stops[stops.indexOf(state.focus) + 1] ?? 'page') };
    if (key === 'Shift+Tab') return { ...state, focus: state.focus === 'page' ? 'After' : (stops[stops.indexOf(state.focus) - 1] ?? 'page') };
    if (!isTile(state.focus)) return state;
    const tile = move(state.focus, key);
    return { tile, focus: tile };
  },
  view: (body) => {
    const active = body.ownerDocument.activeElement;
    return {
      tile: body.querySelector('li button[tabindex="0"]')?.textContent?.trim() as Tile,
      focus: !active || active === body ? 'page' : (active.textContent!.trim() as Focus),
    };
  },
};
const exploration = (imports: readonly unknown[]) => ({
  component: 'treemap',
  mount: () =>
    mount(
      `<button>Before</button>
       <ul t0Treemap aria-label="Storage">
         <li t0TreemapItem="photos" value="60"><button t0TreemapButton>photos</button></li>
         <li t0TreemapItem="music" value="25"><button t0TreemapButton>music</button></li>
         <li t0TreemapItem="mail" value="15"><button t0TreemapButton>mail</button></li>
       </ul>
       <button>After</button>`,
      imports,
    ),
  start: [press('Tab')],
  steps: [
    ...['Tab', 'Shift+Tab', 'ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'Enter', 'Space'].map((key) => press(key)),
    click('mail', (body: HTMLElement) => [...body.querySelectorAll<HTMLElement>('li button')].at(-1)),
  ],
  model,
  invariants: COMMON,
});

describe('Treemap rules: K4', { timeout: scaled(60_000) }, () => {
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const style = this.closest('li')?.style;
      const [x, y, width, height] = ['x', 'y', 'width', 'height'].map((name) => 100 * Number(style?.getPropertyValue(`--treemap-${name}`) || 0));
      return new DOMRect(x, y, width, height);
    });
  });
  afterEach(() => void vi.restoreAllMocks());

  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(exploration(imports)));
  });

  it('catches a broken place: tiles that are all in one spot', async ({ task }) => {
    const Broken = forkPart(TreemapItem, withHost('[style.--treemap-x]', '0'));
    catches(task, await explore(exploration(swap(imports, TreemapItem, Broken))), /reference model/);
  });
});
