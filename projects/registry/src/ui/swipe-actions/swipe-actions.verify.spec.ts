// K3 and K4 for swipe-actions.
//
// K3 property: for every combination of default side, disabled and user class on the row, of side
// and user class on a group, and of variant, size, disabled, full swipe and user class on an
// action, each part renders with its role, name, data-slot, the state attributes of that
// combination and every class of the nova style, and a group is inert exactly while its side is
// closed. Harm: actions that Tab reaches under the content, or that no key reaches while they show.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model, and the invariants hold in each. Harm: focus lost in a closed group, two rows
// open at once, or an arrow key that opens the wrong side.
// K4 scope: two rows with actions on both sides and one with none at its start and a disabled last
// action at its end, between two buttons, in jsdom, left to right, with a group 100px wide. Not
// covered: the pointer, right to left, removal of a row and motion, which
// verification/motion/swipe-actions.test.ts covers in a browser, and a disabled row (K3).
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { cn, override } from '@/lib/utils';
import { click, clickOutside, explore, press, type Model, type Step } from '../../../testing/explore';
import { COMMON, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withoutInput } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { scaled } from '../../../testing/timeouts';
import { SwipeAction, SwipeActions, SwipeActionsContent, SwipeActionsGroup, swipeActionVariants } from './swipe-actions';

// jsdom has no layout, and a side with no width has no actions to show.
beforeEach(() => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const group = this.matches('[data-slot="swipe-actions-group"]');
    return new DOMRect(0, 0, group ? (this.childElementCount ? 100 : 0) : 400, 60);
  });
});
afterEach(() => vi.restoreAllMocks());
// The rules read a row at rest, so it goes to its place at once.
beforeAll(() => document.documentElement.style.setProperty('--motion-speed', '0'));
afterAll(() => document.documentElement.style.removeProperty('--motion-speed'));

// jsdom does not know `inert`. The Tab of user-event skips what is not displayed.
const skipInert = document.createElement('style');
skipInert.textContent = '[inert] { display: none }';
beforeAll(() => document.head.append(skipInert));
afterAll(() => skipInert.remove());

const imports = [SwipeAction, SwipeActions, SwipeActionsContent, SwipeActionsGroup];
const flag = (on: boolean | undefined) => (on ? '' : null);

// ---- K3 ----------------------------------------------------------------------------------

const ROOT =
  'rounded-lg focus-visible:ring-3 focus-visible:ring-ring/50 relative isolate w-full touch-pan-y touch-pinch-zoom overflow-clip outline-none focus-visible:z-10';
const CONTENT =
  'relative z-10 rounded-[inherit] bg-background select-none [translate:var(--swipe-x)]';
const GROUP =
  'group/swipe-actions-group absolute inset-y-0 flex items-stretch gap-1 p-1 data-away:invisible data-[side=end]:end-0 data-[side=start]:start-0 data-[side=end]:justify-end data-sharing:*:min-w-0 data-sharing:*:shrink data-sharing:*:grow data-sharing:*:justify-center-safe data-sharing:*:basis-(--swipe-basis)';
const SIDES = ['start', 'end'] as const;

const rowAxes = { defaultOpen: [undefined, ...SIDES], disabled: [false, true], userClass: [undefined, 'rounded-none'], contentClass: [undefined, 'bg-card'] } as const;
type RowInputs = Combination<typeof rowAxes>;
const rowTemplate = ({ defaultOpen, disabled, userClass, contentClass }: RowInputs) =>
  `<div t0SwipeActions aria-label="Invoice" ${attrs({ defaultOpen, disabled, class: userClass })}>
    <div t0SwipeActionsGroup side="start"><button t0SwipeAction>Pin</button></div>
    <div t0SwipeActionsContent ${attrs({ class: contentClass })}>Text</div>
    <div t0SwipeActionsGroup side="end"><button t0SwipeAction>Mute</button></div>
  </div>`;
// A disabled row does not start open.
const rowParts = ({ defaultOpen: asked, disabled, userClass, contentClass }: RowInputs, defaultOpen = disabled ? undefined : asked): PartContract[] => [
  {
    part: 'SwipeActions',
    selector: '[data-slot="swipe-actions"]',
    role: 'group',
    name: 'Invoice',
    slot: 'swipe-actions',
    attributes: { tabindex: disabled ? '-1' : '0', 'data-open': flag(!!defaultOpen), 'data-disabled': flag(disabled) },
    classes: override(ROOT, userClass).split(' '),
    absent: userClass ? ['rounded-lg'] : [],
  },
  {
    part: 'SwipeActionsContent',
    selector: '[data-slot="swipe-actions-content"]',
    slot: 'swipe-actions-content',
    attributes: { 'data-swiping': null, 'data-dragging': null, 'data-settling': null, 'data-full': null, 'data-swipe': defaultOpen ?? null },
    classes: override(CONTENT, contentClass).split(' '),
    absent: contentClass ? ['bg-background'] : [],
  },
  ...SIDES.map(
    (side): PartContract => ({
      part: `SwipeActionsGroup ${side}`,
      selector: `[data-slot="swipe-actions-group"][data-side="${side}"]`,
      slot: 'swipe-actions-group',
      attributes: { inert: flag(defaultOpen !== side), 'data-full': null, 'data-sharing': null, 'data-away': flag(!!defaultOpen && defaultOpen !== side) },
      classes: GROUP.split(' '),
    }),
  ),
];

const actionAxes = {
  variant: [undefined, 'default', 'outline', 'secondary', 'ghost', 'destructive'],
  size: [undefined, 'sm', 'icon'],
  disabled: [false, true],
  fullSwipe: [false, true],
  userClass: [undefined, 'px-8'],
  groupClass: [undefined, 'gap-3'],
} as const;
type ActionInputs = Combination<typeof actionAxes>;
const actionTemplate = ({ variant, size, disabled, fullSwipe, userClass, groupClass }: ActionInputs) =>
  `<div t0SwipeActions aria-label="Invoice" defaultOpen="end">
    <div t0SwipeActionsContent>Text</div>
    <div t0SwipeActionsGroup side="end" ${attrs({ class: groupClass })}>
      <button t0SwipeAction ${attrs({ variant, size, disabled, fullSwipe, class: userClass })}>Delete</button>
    </div>
  </div>`;
const SIZE = 'h-auto min-w-12';
const FULL = 'group-data-full/swipe-actions-group:group-data-[side=end]/swipe-actions-group:rounded-s-none group-data-full/swipe-actions-group:group-data-[side=start]/swipe-actions-group:rounded-e-none';
const BAND = 'pointer-events-none absolute inset-y-0 w-screen [background-color:inherit] opacity-0 motion-effects group-data-full/swipe-actions-group:opacity-100 group-data-[side=end]/swipe-actions-group:end-full group-data-[side=start]/swipe-actions-group:start-full';
const actionParts = ({ variant, size, disabled, fullSwipe, userClass, groupClass }: ActionInputs): PartContract[] => [
  {
    part: 'SwipeAction',
    selector: '[data-slot="button"]',
    role: 'button',
    name: 'Delete',
    slot: 'button',
    attributes: {
      type: 'button',
      'data-variant': variant ?? 'secondary',
      'data-size': size ?? 'default',
      'data-full-swipe': flag(fullSwipe),
      'data-disabled': flag(disabled),
      disabled: flag(disabled),
    },
    classes: override(cn(swipeActionVariants({ variant, size }), SIZE, fullSwipe && FULL), userClass).split(' '),
    // It is as tall as the row, so no size sets its height.
    absent: ['h-7', 'h-8', ...(fullSwipe ? [] : FULL.split(' '))],
  },
  {
    part: 'SwipeAction, the band',
    selector: '[data-slot="button"] > span',
    count: fullSwipe ? 1 : 0,
    ...(fullSwipe && { attributes: { 'aria-hidden': 'true' }, classes: BAND.split(' ') }),
  },
  {
    part: 'SwipeActionsGroup',
    selector: '[data-slot="swipe-actions-group"]',
    classes: override(GROUP, groupClass).split(' '),
    absent: groupClass ? ['gap-1'] : [],
  },
];

const rowRule = { component: 'swipe-actions', axes: rowAxes, template: rowTemplate, parts: rowParts };
const actionRule = { component: 'swipe-actions', axes: actionAxes, template: actionTemplate, parts: actionParts };

describe('SwipeActions rules: K3', () => {
  it('K3: the row, its content and its groups hold their contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkVariants({ ...rowRule, imports }));
  });

  it('K3: an action and its group hold their contract for every combination of their inputs', { timeout: scaled(30_000) }, async ({ task }) => {
    holds(task, await checkVariants({ ...actionRule, imports }));
  });

  it('catches a broken disabled input: a SwipeAction that does not forward `disabled`', { timeout: scaled(30_000) }, async ({ task }) => {
    const Broken = forkPart(SwipeAction, withoutInput(ButtonPrimitive, 'disabled'));
    catches(task, await checkVariants({ ...actionRule, imports: swap(imports, SwipeAction, Broken) }), /disabled=true, .*data-disabled is null, expected ""/);
  });

  it('catches a broken full swipe: a SwipeAction that does not mark itself', { timeout: scaled(30_000) }, async ({ task }) => {
    const Broken = forkPart(SwipeAction, withHost('[attr.data-full-swipe]', undefined));
    catches(task, await checkVariants({ ...actionRule, imports: swap(imports, SwipeAction, Broken) }), /fullSwipe=true, .*data-full-swipe is null, expected ""/);
  });

  it('catches a broken class binding: a SwipeActionsContent that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(SwipeActionsContent, withHost('[class]', undefined));
    catches(task, await checkVariants({ ...rowRule, imports: swap(imports, SwipeActionsContent, Broken) }), /SwipeActionsContent \[.*lacks the class select-none/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const fixture = `
  <button>Before</button>
  <div t0SwipeActions aria-label="First">
    <div t0SwipeActionsGroup side="start"><button t0SwipeAction>Pin</button></div>
    <div t0SwipeActionsContent>First text</div>
    <div t0SwipeActionsGroup side="end"><button t0SwipeAction>Mute</button><button t0SwipeAction fullSwipe>Delete</button></div>
  </div>
  <div t0SwipeActions aria-label="Second">
    <div t0SwipeActionsGroup side="start"></div>
    <div t0SwipeActionsContent>Second text</div>
    <div t0SwipeActionsGroup side="end"><button t0SwipeAction>Keep</button><button t0SwipeAction disabled>Locked</button></div>
  </div>
  <button>After</button>`;

// The reference model. Tab goes over the rows, and into the actions of an open side where they are
// on the page: those at the start before the next row, those at the end too, as they are inside the
// row. Left opens the actions at the end and Right those at the start, and focus goes to the first.
// Between two actions an arrow key moves; from the one next to the content toward it, it closes the
// row and focus goes back there. Escape does that from anywhere in the row. An action that is
// pressed closes the row too. One row is open at most. A press outside the row closes it.
type Row = 'First' | 'Second';
type Focus = 'page' | 'Before' | Row | 'Pin' | 'Mute' | 'Delete' | 'Keep' | 'After';
interface State {
  readonly open: `${Row} start` | `${Row} end` | null;
  readonly focus: Focus;
}
const ACTIONS: Readonly<Record<string, readonly Focus[]>> = { 'First start': ['Pin'], 'First end': ['Mute', 'Delete'], 'Second end': ['Keep'] };
const rowOf = (focus: Focus): Row | undefined =>
  focus === 'Second' || focus === 'Keep' ? 'Second' : ['First', 'Pin', 'Mute', 'Delete'].includes(focus) ? 'First' : undefined;
const stops = (open: State['open']): readonly Focus[] => {
  const inside = (row: Row) => (open?.startsWith(row) ? ACTIONS[open]! : []);
  return ['Before', 'First', ...inside('First'), 'Second', ...inside('Second'), 'After'];
};

function arrow({ open, focus }: State, key: 'ArrowLeft' | 'ArrowRight'): State {
  const row = rowOf(focus);
  if (!row) return { open, focus };
  const side = key === 'ArrowLeft' ? 'end' : 'start';
  if (!open?.startsWith(row)) {
    const actions = ACTIONS[`${row} ${side}`];
    return actions ? { open: `${row} ${side}`, focus: actions[0]! } : { open, focus };
  }
  const actions = ACTIONS[open]!;
  const at = actions.indexOf(focus);
  const toContent = open.endsWith('end') ? 'ArrowLeft' : 'ArrowRight';
  // From the row itself, the key that would open this side closes nothing and goes to the first action.
  if (at < 0) return key === toContent ? { open: null, focus: row } : { open, focus: actions[0]! };
  const next = actions[at + (key === 'ArrowRight' ? 1 : -1)];
  if (next) return { open, focus: next };
  return key === toContent ? { open: null, focus: row } : { open, focus };
}

const model: Model<State> = {
  initial: { open: null, focus: 'page' },
  next: (state, step) => {
    const row = rowOf(state.focus);
    const all = stops(state.open);
    const at = all.indexOf(state.focus);
    switch (step) {
      case 'press Tab':
        return { ...state, focus: all[at + 1] ?? 'page' };
      case 'press Shift+Tab':
        return { ...state, focus: at < 0 ? all.at(-1)! : (all[at - 1] ?? 'page') };
      case 'press ArrowLeft':
      case 'press ArrowRight':
        return arrow(state, step === 'press ArrowLeft' ? 'ArrowLeft' : 'ArrowRight');
      case 'press Escape':
        return row && state.open?.startsWith(row) ? { open: null, focus: row } : state;
      case 'press Enter':
        return row && state.focus !== row ? { open: null, focus: row } : state;
      case 'click Delete':
      case 'click Keep':
        return { open: null, focus: step === 'click Keep' ? 'Second' : 'First' };
      case 'click outside':
        return { open: null, focus: 'page' };
      default:
        return state;
    }
  },
  view: (body) => {
    const row = body.querySelector('[data-slot="swipe-actions"][data-open]');
    const side = row?.querySelector('[data-slot="swipe-actions-group"]:not([inert])')?.getAttribute('data-side');
    const active = body.ownerDocument.activeElement!;
    return {
      open: row ? (`${row.getAttribute('aria-label')} ${side}` as State['open']) : null,
      focus: active === body ? 'page' : ((active.getAttribute('aria-label') ?? active.textContent!.trim()) as Focus),
    };
  },
};

const oneOpenSide: Invariant = {
  name: 'at most one side of one row is open, and the content is moved exactly then',
  check: ({ body }) => {
    const groups = [...body.querySelectorAll<HTMLElement>('[data-slot="swipe-actions-group"]')].filter((group) => !group.hasAttribute('inert'));
    const moved = [...body.querySelectorAll<HTMLElement>('[data-slot="swipe-actions-content"]')].filter(
      (content) => content.style.getPropertyValue('--swipe-x') !== '0px',
    );
    return groups.length <= 1 && moved.length === groups.length ? undefined : `${groups.length} sides are open and ${moved.length} rows are moved`;
  },
};

const button = (name: string) => (body: HTMLElement) => [...body.querySelectorAll('button')].find((element) => element.textContent?.trim() === name);
const steps: Step[] = [
  ...['Tab', 'Shift+Tab', 'ArrowLeft', 'ArrowRight', 'Escape', 'Enter'].map(press),
  click('Delete', button('Delete')),
  click('Keep', button('Keep')),
  clickOutside(),
];
const exploration = (parts: readonly unknown[]) => ({
  component: 'swipe-actions',
  mount: () => mount(fixture, parts),
  steps,
  invariants: [...COMMON, oneOpenSide],
  model,
});

describe('SwipeActions rules: K4', () => {
  it('K4: every state the keys and presses reach agrees with the model', { timeout: scaled(60_000) }, async ({ task }) => {
    holds(task, await explore(exploration(imports)));
  });

  it('catches a broken action: a press that the row does not hear, so it stays open', { timeout: scaled(60_000) }, async ({ task }) => {
    const Broken = forkPart(SwipeAction, withHost('(click)', '$event.stopPropagation()'));
    catches(task, await explore(exploration(swap(imports, SwipeAction, Broken))), /the model expects \{"open":null,.*the page shows \{"open":"First/);
  });
});
