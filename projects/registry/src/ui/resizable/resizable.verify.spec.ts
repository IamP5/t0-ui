// K3 and K4 for resizable.
//
// K3 property: for every combination of each part's finite inputs, the group, its panels and its
// handle render with their data-slot, orientation, role, name, disabled state, classes and grip.
// Harm: a vertical group that lays out as a row, a handle a screen reader cannot name or a
// keyboard cannot reach, a disabled handle that still takes focus, or a grip that never draws.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model `model`, and the invariants hold in each. Harm: a key that moves the wrong
// panel or by the wrong amount, a handle whose value lies about its panel, or a collapsed panel
// whose content a keyboard still reaches.
// K4 scope: one horizontal group whose first panel collapses, and one vertical group, in jsdom,
// with sizes in percent. Not covered: dragging, touch, the hit area around the thin line, the page
// cursor, sizes in px or rem (jsdom has no layout), a group inside a panel, three or more panels,
// `autoSaveId` and `storage`, a controlled `layout`, a controller, right to left. Tab past a
// collapsed panel's content is not walked either: user-event's Tab does not skip `inert` content,
// so the collapsing panel holds no control, and an invariant checks the `inert` attribute instead.
import {
  Resizable as ResizablePrimitive,
  ResizableHandle as ResizableHandlePrimitive,
  ResizablePanel as ResizablePanelPrimitive,
  type ResizableOptions,
} from '@ui-sdk/angular/resizable';
import { click, explore, press, type Model, type Step } from '../../../testing/explore';
import { COMMON, isHidden, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withoutInput, withTemplate } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { Resizable, ResizableHandle, ResizablePanel } from './resizable';
import { scaled } from '../../../testing/timeouts';

const imports = [Resizable, ResizableHandle, ResizablePanel];

// ---- K3 ----------------------------------------------------------------------------------

type Orientation = NonNullable<ResizableOptions['orientation']>;
// `allOf` stops compiling when ui-sdk gains or loses an orientation, so the product stays full.
const ORIENTATIONS = [undefined, ...allOf<Orientation>()(['horizontal', 'vertical'])] as const;
const BOOLEANS = [undefined, false, true] as const;
const across = (orientation: Orientation): Orientation => (orientation === 'horizontal' ? 'vertical' : 'horizontal');

const groupAxes = {
  orientation: ORIENTATIONS,
  disabled: BOOLEANS,
  collapsible: BOOLEANS,
  // A panel takes any size. These two starts are the ones that change what it renders.
  start: [50, 0],
  userClass: [undefined, 'h-40'],
} as const;
type Group = Combination<typeof groupAxes>;
const groupTemplate = ({ orientation, disabled, collapsible, start, userClass }: Group) => `
  <div t0Resizable ${attrs({ orientation, disabled, class: userClass })}>
    <div t0ResizablePanel id="files" [minSize]="20" ${attrs({ collapsible, defaultSize: start })}>Files</div>
    <div t0ResizableHandle aria-label="Resize files"></div>
    <div t0ResizablePanel id="editor">Editor</div>
  </div>`;
const groupParts = ({ orientation = 'horizontal', disabled, collapsible, start, userClass }: Group): PartContract[] => {
  // A panel that cannot collapse starts at its minimum when it is given less.
  const size = start === 0 && !collapsible ? 20 : start;
  const collapsed = size === 0;
  return [
    {
      part: 'Resizable',
      selector: '[data-slot="resizable"]',
      slot: 'resizable',
      attributes: { 'data-orientation': orientation, 'data-disabled': disabled ? '' : null, role: null },
      classes: ['flex', 'w-full', userClass ?? 'h-full', 'data-[orientation=vertical]:flex-col'],
      absent: userClass ? ['h-full'] : [],
    },
    {
      part: 'ResizablePanel',
      selector: '#files',
      slot: 'resizable-panel',
      attributes: { 'data-orientation': orientation, 'data-collapsed': collapsed ? '' : null, inert: collapsed ? '' : null },
    },
    { part: 'ResizablePanel', selector: '#editor', slot: 'resizable-panel', attributes: { 'data-orientation': orientation, 'data-collapsed': null } },
    { part: 'ResizablePanel', selector: '[data-slot="resizable-panel"]', count: 2 },
    {
      part: 'ResizableHandle',
      selector: '[data-slot="resizable-handle"]',
      role: 'separator',
      name: 'Resize files',
      attributes: { 'aria-controls': 'files', 'aria-valuenow': String(size) },
    },
  ];
};

const handleAxes = {
  orientation: ORIENTATIONS,
  groupDisabled: [undefined, true],
  disabled: BOOLEANS,
  withHandle: BOOLEANS,
  userClass: [undefined, 'bg-primary'],
} as const;
type Handle = Combination<typeof handleAxes>;
const handleTemplate = ({ orientation, groupDisabled, disabled, withHandle, userClass }: Handle) => `
  <div t0Resizable ${attrs({ orientation, disabled: groupDisabled })}>
    <div t0ResizablePanel id="files">Files</div>
    <div t0ResizableHandle aria-label="Resize files" ${attrs({ disabled, withHandle, class: userClass })}></div>
    <div t0ResizablePanel>Editor</div>
  </div>`;
const handleParts = ({ orientation = 'horizontal', groupDisabled, disabled, withHandle, userClass }: Handle): PartContract[] => {
  const fixed = !!groupDisabled || !!disabled;
  return [
    {
      part: 'ResizableHandle',
      selector: '[data-slot="resizable-handle"]',
      role: 'separator',
      name: 'Resize files',
      slot: 'resizable-handle',
      attributes: {
        'data-orientation': orientation,
        'aria-orientation': across(orientation),
        'aria-controls': 'files',
        'aria-valuenow': '50',
        'aria-valuemin': '0',
        'aria-valuemax': '100',
        'aria-disabled': fixed ? 'true' : null,
        'data-disabled': fixed ? '' : null,
        tabindex: fixed ? null : '0',
      },
      classes: [
        'group/resizable-handle',
        'relative',
        'flex',
        'w-px',
        'items-center',
        'justify-center',
        userClass ?? 'bg-border',
        'ring-offset-background',
        'after:absolute',
        'after:w-1',
        'focus-visible:ring-1',
        'focus-visible:ring-ring',
        'focus-visible:outline-hidden',
        'aria-[orientation=horizontal]:h-px',
        'aria-[orientation=horizontal]:w-full',
        'aria-[orientation=horizontal]:after:h-1',
        '[&[aria-orientation=horizontal]>div]:rotate-90',
      ],
      absent: userClass ? ['bg-border'] : [],
    },
    {
      part: 'ResizableHandle grip',
      selector: '[data-slot="resizable-handle"] > [data-slot="resizable-handle-icon"]',
      count: withHandle ? 1 : 0,
      classes: [
        'z-10',
        'flex',
        'h-6',
        'w-1',
        'shrink-0',
        'rounded-lg',
        'bg-border',
        'motion-effects',
        'group-focus-visible/resizable-handle:bg-ring',
        ...['hovering', 'dragging'].flatMap((state) => [
          `group-data-${state}/resizable-handle:bg-ring`,
          `group-data-${state}/resizable-handle:scale-[calc(1+0.25*var(--motion-intensity)*var(--motion-movement))]`,
        ]),
      ],
    },
  ];
};

const checkGroup = (parts: readonly unknown[]) =>
  checkVariants({ component: 'resizable', axes: groupAxes, imports: parts, template: groupTemplate, parts: groupParts });
const checkHandle = (parts: readonly unknown[]) =>
  checkVariants({ component: 'resizable', axes: handleAxes, imports: parts, template: handleTemplate, parts: handleParts });

describe('Resizable rules: K3', () => {
  it('K3: the group and its panels hold their contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkGroup(imports));
  });

  it('K3: ResizableHandle holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkHandle(imports));
  });

  it('catches a broken orientation input: a Resizable that does not forward `orientation` to the ui-sdk Resizable', async ({ task }) => {
    const Broken = forkPart(Resizable, withoutInput(ResizablePrimitive, 'orientation'));
    catches(task, await checkGroup(swap(imports, Resizable, Broken)), /\[orientation=vertical, .*data-orientation is "horizontal", expected "vertical"/);
  });

  it('catches a broken class binding: a Resizable that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(Resizable, withHost('[class]', undefined));
    catches(task, await checkGroup(swap(imports, Resizable, Broken)), /Resizable \[.*lacks the class data-\[orientation=vertical\]:flex-col/);
  });

  it('catches a broken collapsible input: a ResizablePanel that does not forward `collapsible` to the ui-sdk ResizablePanel', async ({ task }) => {
    const Broken = forkPart(ResizablePanel, withoutInput(ResizablePanelPrimitive, 'collapsible'));
    catches(task, await checkGroup(swap(imports, ResizablePanel, Broken)), /collapsible=true, start=0, .*data-collapsed is null, expected ""/);
  });

  it('catches a broken disabled input: a ResizableHandle that does not forward `disabled` to the ui-sdk ResizableHandle', async ({ task }) => {
    const Broken = forkPart(ResizableHandle, withoutInput(ResizableHandlePrimitive, 'disabled'));
    catches(task, await checkHandle(swap(imports, ResizableHandle, Broken)), /groupDisabled=unset, disabled=true, .*tabindex is "0", expected null/);
  });

  it('catches a broken grip: a ResizableHandle that ignores `withHandle`', async ({ task }) => {
    const Broken = forkPart(
      ResizableHandle,
      withTemplate((template) => template.replace('@if (withHandle())', '@if (true)')),
    );
    catches(task, await checkHandle(swap(imports, ResizableHandle, Broken)), /withHandle=false, .*1 elements match .*resizable-handle-icon"\], expected 0/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

// Each panel of the first group has a minimum of 50, so panel One is either open at 50 or
// collapsed at 0. That keeps "the size Enter restores" readable from the page.
const fixture = `
  <button>Before</button>
  <div t0Resizable [step]="25" [largeStep]="50">
    <div t0ResizablePanel id="one" [defaultSize]="50" [minSize]="50" collapsible>One</div>
    <div t0ResizableHandle withHandle aria-label="Resize one"></div>
    <div t0ResizablePanel id="two" [defaultSize]="50" [minSize]="50">Two</div>
  </div>
  <div t0Resizable orientation="vertical" [step]="25" [largeStep]="50">
    <div t0ResizablePanel id="three" [defaultSize]="50" [minSize]="25">Three</div>
    <div t0ResizableHandle aria-label="Resize three"></div>
    <div t0ResizablePanel id="four" [defaultSize]="50" [minSize]="25">Four</div>
  </div>
  <button>After</button>`;

const labelOf = (element: Element) => element.getAttribute('aria-label') ?? element.textContent?.trim() ?? '';
const handle = (name: string) => (body: HTMLElement) =>
  [...body.querySelectorAll('[data-slot="resizable-handle"]')].find((element) => labelOf(element) === name);
const sizeOf = (panel: HTMLElement) => Number.parseFloat(panel.style.getPropertyValue('--resizable-panel-size'));

const shifted = (key: string): Step => ({
  name: `press Shift+${key}`,
  run: async (user) => {
    await user.keyboard(`{Shift>}{${key}}{/Shift}`);
  },
});
const doubleClick = (name: string): Step => ({
  name: `double-click ${name}`,
  run: async (user, body) => user.dblClick(handle(name)(body)!),
});

const ARROWS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'] as const;
const steps = [
  ...ARROWS.map(press),
  ...ARROWS.map(shifted),
  press('Home'),
  press('End'),
  press('Enter'),
  press('Tab'),
  press('Shift+Tab'),
  click('Resize one', handle('Resize one')),
  click('Resize three', handle('Resize three')),
  doubleClick('Resize one'),
  doubleClick('Resize three'),
];

// The reference model, from the WAI-ARIA window splitter pattern and ui-sdk's resizable docs.
// Arrows along the group's axis move a handle by `step`, with Shift by `largeStep`, and stop at
// the panels' bounds. Home and End go as far as the panels allow. One step below a collapsible
// panel's minimum collapses it, and Enter or a double-click collapses and restores it. A
// double-click on a handle with no collapsible panel beside it puts the handle back where the
// layout started. A handle is a tab stop. The docs do not say that a press on a handle focuses it:
// the model takes that from the handle being focusable. `page` is focus outside every control.
type Focus = 'page' | 'Before' | 'Resize one' | 'Resize three' | 'After';
interface State {
  /** The size of panel One: 50 open, 0 collapsed. */
  readonly one: number;
  /** The size of panel Three, 25 to 75. */
  readonly three: number;
  readonly focus: Focus;
}
const MIN = 25;
const MAX = 75;
const clamp = (size: number) => Math.min(MAX, Math.max(MIN, size));
const THREE: Readonly<Record<string, (size: number) => number>> = {
  'press ArrowDown': (size) => clamp(size + 25),
  'press ArrowUp': (size) => clamp(size - 25),
  'press Shift+ArrowDown': (size) => clamp(size + 50),
  'press Shift+ArrowUp': (size) => clamp(size - 50),
  'press Home': () => MIN,
  'press End': () => MAX,
};
const COLLAPSE = ['press ArrowLeft', 'press Shift+ArrowLeft', 'press Home'];
const OPEN = ['press ArrowRight', 'press Shift+ArrowRight', 'press End'];

const ORDER: readonly Focus[] = ['Before', 'Resize one', 'Resize three', 'After'];
const tab = (focus: Focus, by: 1 | -1): Focus => {
  if (focus === 'page') return by === 1 ? ORDER[0]! : ORDER.at(-1)!;
  return ORDER[ORDER.indexOf(focus) + by] ?? 'page';
};

const model: Model<State> = {
  initial: { one: 50, three: 50, focus: 'Resize one' },
  next(state, step) {
    if (step === 'press Tab') return { ...state, focus: tab(state.focus, 1) };
    if (step === 'press Shift+Tab') return { ...state, focus: tab(state.focus, -1) };
    if (step === 'click Resize one') return { ...state, focus: 'Resize one' };
    if (step === 'click Resize three') return { ...state, focus: 'Resize three' };
    if (step === 'double-click Resize one') return { ...state, one: state.one === 0 ? 50 : 0, focus: 'Resize one' };
    // Neither panel beside this handle can collapse, so the handle goes back to where it started.
    if (step === 'double-click Resize three') return { ...state, three: 50, focus: 'Resize three' };
    if (state.focus === 'Resize one') {
      if (COLLAPSE.includes(step)) return { ...state, one: 0 };
      if (OPEN.includes(step)) return { ...state, one: 50 };
      if (step === 'press Enter') return { ...state, one: state.one === 0 ? 50 : 0 };
    }
    if (state.focus === 'Resize three' && THREE[step]) return { ...state, three: THREE[step](state.three) };
    return state;
  },
  view(body) {
    const active = body.ownerDocument.activeElement;
    return {
      one: Number(handle('Resize one')(body)!.getAttribute('aria-valuenow')),
      three: Number(handle('Resize three')(body)!.getAttribute('aria-valuenow')),
      focus: !active || active === body ? 'page' : (labelOf(active) as Focus),
    };
  },
};

const handles = (body: HTMLElement) => [...body.querySelectorAll<HTMLElement>('[data-slot="resizable-handle"]')];
const panels = (group: Element) => [...group.querySelectorAll<HTMLElement>(':scope > [data-slot="resizable-panel"]')];

const handleDescribesItsPanel: Invariant = {
  name: 'a handle is a named separator whose value is the size of the panel it controls, inside its bounds',
  check: ({ body }) => {
    for (const element of handles(body)) {
      const name = labelOf(element);
      if (element.getAttribute('role') !== 'separator' || !name) return 'a handle is not a separator with a name';
      const [now, min, max] = ['aria-valuenow', 'aria-valuemin', 'aria-valuemax'].map((key) => Number(element.getAttribute(key)));
      if (!(min! <= now! && now! <= max!)) return `${name} has the value ${now}, outside ${min} to ${max}`;
      const panel = body.ownerDocument.getElementById(element.getAttribute('aria-controls') ?? '');
      if (panel?.getAttribute('data-slot') !== 'resizable-panel' || panel.parentElement !== element.parentElement)
        return `${name} does not control a panel of its own group`;
      if (sizeOf(panel) !== now) return `${name} has the value ${now}, and the panel it controls has the size ${sizeOf(panel)}`;
      const group = element.parentElement!.getAttribute('data-orientation');
      if (element.getAttribute('aria-orientation') === group) return `${name} runs along its ${group} group, not across it`;
    }
    return undefined;
  },
};

const panelsFillTheGroup: Invariant = {
  name: 'the panels of a group add up to 100 percent',
  check: ({ body }) => {
    for (const group of body.querySelectorAll('[data-slot="resizable"]')) {
      const total = panels(group).reduce((sum, panel) => sum + sizeOf(panel), 0);
      if (total !== 100) return `the panels of a group add up to ${total}`;
    }
    return undefined;
  },
};

const collapsedPanelIsOutOfReach: Invariant = {
  name: 'a panel is collapsed, and its content hidden, exactly when its size is 0',
  check: ({ body }) => {
    for (const panel of body.querySelectorAll<HTMLElement>('[data-slot="resizable-panel"]')) {
      const empty = sizeOf(panel) === 0;
      if (panel.hasAttribute('data-collapsed') !== empty) return `#${panel.id} has the size ${sizeOf(panel)} and ${empty ? 'lacks' : 'has'} data-collapsed`;
      if (isHidden(panel) !== empty) return `#${panel.id} has the size ${sizeOf(panel)} and its content is ${empty ? 'still reachable' : 'hidden'}`;
    }
    return undefined;
  },
};

const exploration = (parts: readonly unknown[]) => ({
  component: 'resizable',
  mount: () => mount(fixture, parts),
  // Focus starts on the first handle, as it would for someone who tabbed to it.
  start: [press('Tab'), press('Tab')],
  steps,
  model,
  invariants: [...COMMON, handleDescribesItsPanel, panelsFillTheGroup, collapsedPanelIsOutOfReach],
});

// The search mounts the fixture about 580 times. That takes 4 seconds alone and more beside other
// suites, so these tests get more than the default 5 seconds.
const SEARCH_TIMEOUT = scaled(60_000);

describe('Resizable rules: K4', () => {
  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', { timeout: SEARCH_TIMEOUT }, async ({ task }) => {
    holds(task, await explore(exploration(imports)));
  });

  it('catches a broken step: a Resizable that does not forward `step` to the ui-sdk Resizable', { timeout: SEARCH_TIMEOUT }, async ({ task }) => {
    const Broken = forkPart(Resizable, withoutInput(ResizablePrimitive, 'step'));
    const result = await explore(exploration(swap(imports, Resizable, Broken)));
    catches(task, result, /reference model: the model expects \{"one":50,"three":75,[\s\S]*the page shows \{"one":50,"three":51,[\s\S]*press ArrowDown$/);
  });

  it('catches a broken collapse: a ResizablePanel that does not forward `collapsible` to the ui-sdk ResizablePanel', { timeout: SEARCH_TIMEOUT }, async ({ task }) => {
    const Broken = forkPart(ResizablePanel, withoutInput(ResizablePanelPrimitive, 'collapsible'));
    const result = await explore(exploration(swap(imports, ResizablePanel, Broken)));
    catches(task, result, /reference model: the model expects \{"one":0,[\s\S]*the page shows \{"one":50,[\s\S]*steps: press ArrowLeft$/);
  });
});
