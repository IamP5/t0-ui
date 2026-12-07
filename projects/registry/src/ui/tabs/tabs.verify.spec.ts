// K3 and K4 for tabs.
//
// K3 property: for every combination of each part's finite inputs, the part renders with its role,
// name, data-slot, attributes and classes. Harm: a list that draws as the other variant, a tab
// that ignores `disabled`, or a tablist assistive tech cannot name.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model `model`, and the invariants hold in each. Harm: an arrow key that moves focus
// but shows another panel, a disabled tab that selects, or a list that takes more than one Tab stop.
// K4 scope: one horizontal list of three tabs, the last disabled, with automatic activation and
// looping, in jsdom. Not covered: `orientation="vertical"` (K3 checks its attributes, and
// tabs.spec.ts its keys), `activation="manual"`, `[loop]="false"`, a controlled `value`, right to
// left, the position of the indicator (jsdom has no layout), and panels that hold a field.
import {
  TabsPanel as TabsPanelPrimitive,
  TabsTab as TabsTabPrimitive,
} from '@ui-sdk/angular/tabs';
import { cn } from '@/lib/utils';
import { click, explore, press, type Model } from '../../../testing/explore';
import { COMMON, isHidden, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withoutHostDirective, withoutInput } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { Tabs, TabsList, TabsPanel, TabsTab, tabsListVariants, type TabsListVariants } from './tabs';

const imports = [Tabs, TabsList, TabsPanel, TabsTab];

// ---- K3 ----------------------------------------------------------------------------------

type Variant = NonNullable<TabsListVariants['variant']>;
const VARIANTS = [undefined, ...allOf<Variant>()(['default', 'line'])] as const;
const ORIENTATIONS = [undefined, 'horizontal', 'vertical'] as const;

const listAxes = { variant: VARIANTS, orientation: ORIENTATIONS, userClass: [undefined, 'p-1'] } as const;
type ListInputs = Combination<typeof listAxes>;
const listTemplate = ({ variant, orientation, userClass }: ListInputs) => `
  <div t0Tabs defaultValue="account" ${attrs({ orientation })}>
    <div t0TabsList aria-label="Settings" ${attrs({ variant, class: userClass })}>
      <button t0TabsTab value="account">Account</button>
      <button t0TabsTab value="password">Password</button>
    </div>
    <div t0TabsPanel value="account">Manage your profile.</div>
    <div t0TabsPanel value="password">Choose a new password.</div>
  </div>`;
const listParts = ({ variant = 'default', orientation = 'horizontal', userClass }: ListInputs): PartContract[] => [
  {
    part: 'Tabs',
    selector: '[data-slot="tabs"]',
    slot: 'tabs',
    attributes: { 'data-orientation': orientation },
    classes: ['group/tabs', 'flex', 'gap-2', 'data-[orientation=horizontal]:flex-col'],
  },
  {
    part: 'TabsList',
    selector: '[data-slot="tabs-list"]',
    role: 'tablist',
    name: 'Settings',
    slot: 'tabs-list',
    // Horizontal is the default of the tablist role, so ui-sdk writes `aria-orientation` for vertical only.
    attributes: { 'data-variant': variant, 'data-orientation': orientation, 'aria-orientation': orientation === 'vertical' ? 'vertical' : null },
    classes: cn(tabsListVariants({ variant }), userClass).split(' '),
    absent: [variant === 'default' ? 'bg-transparent' : 'bg-muted', ...(userClass ? ['p-[3px]'] : [])],
  },
  {
    part: 'TabsList indicator',
    selector: '[data-slot="tabs-list"] > [data-slot="tabs-indicator"]',
    slot: 'tabs-indicator',
    attributes: { 'data-orientation': orientation },
    classes: variant === 'default' ? ['motion-indicator', 'bg-background', 'shadow-sm'] : ['motion-indicator', 'bg-foreground'],
    absent: variant === 'default' ? ['bg-foreground'] : ['bg-background', 'shadow-sm'],
  },
  { part: 'TabsTab', selector: '[data-slot="tabs-tab"]', count: 2 },
  { part: 'TabsPanel', selector: '[data-slot="tabs-panel"]', count: 2 },
];

const patternAxes = { orientation: ORIENTATIONS } as const;
type PatternInputs = Combination<typeof patternAxes>;
const patternTemplate = ({ orientation }: PatternInputs) => listTemplate({ variant: undefined, orientation, userClass: undefined });
const patternParts = ({ orientation }: PatternInputs) => listParts({ variant: undefined, orientation, userClass: undefined });

const tabAxes = { disabled: [undefined, true, false], selected: [true, false], userClass: [undefined, 'px-4'] } as const;
type TabInputs = Combination<typeof tabAxes>;
const tabTemplate = ({ disabled, selected, userClass }: TabInputs) => `
  <div t0Tabs defaultValue="${selected ? 'billing' : 'account'}">
    <div t0TabsList aria-label="Settings">
      <button t0TabsTab value="account">Account</button>
      <button t0TabsTab value="billing" ${attrs({ disabled, class: userClass })}>Billing</button>
    </div>
    <div t0TabsPanel value="account">Manage your profile.</div>
    <div t0TabsPanel value="billing">Update your card.</div>
  </div>`;
const tabParts = ({ disabled = false, selected, userClass }: TabInputs): PartContract[] => [
  {
    part: 'TabsTab',
    selector: '[data-slot="tabs-tab"]:nth-of-type(2)',
    role: 'tab',
    name: 'Billing',
    slot: 'tabs-tab',
    attributes: {
      // `defaultValue` selects the tab it names, also a disabled one. `disabled` stops a person
      // from selecting it, which K4 checks.
      'aria-selected': String(selected),
      'data-selected': selected ? '' : null,
      'aria-disabled': disabled ? 'true' : null,
      'data-disabled': disabled ? '' : null,
      'data-orientation': 'horizontal',
    },
    classes: ['text-foreground/60', 'data-selected:text-foreground', 'focus-visible:outline-ring', 'has-data-[icon=inline-start]:pl-1', userClass ?? 'px-1.5'],
    absent: userClass ? ['px-1.5'] : [],
  },
];

const panelAxes = { selected: [true, false], keepMounted: [undefined, true, false], userClass: [undefined, 'text-base'] } as const;
type PanelInputs = Combination<typeof panelAxes>;
const panelTemplate = ({ selected, keepMounted, userClass }: PanelInputs) => `
  <div t0Tabs defaultValue="${selected ? 'billing' : 'account'}">
    <div t0TabsList aria-label="Settings">
      <button t0TabsTab value="account">Account</button>
      <button t0TabsTab value="billing">Billing</button>
    </div>
    <div t0TabsPanel value="account">Manage your profile.</div>
    <div t0TabsPanel value="billing" ${attrs({ keepMounted, class: userClass })}>Update your card.</div>
  </div>`;
const panelParts = ({ selected, userClass }: PanelInputs): PartContract[] => [
  {
    part: 'TabsPanel',
    selector: '[data-slot="tabs-panel"]:last-of-type',
    // A hidden panel has no role to assistive tech, so the role is asked of the shown one only.
    ...(selected ? { role: 'tabpanel', name: 'Billing' } : {}),
    slot: 'tabs-panel',
    attributes: { hidden: selected ? null : '', 'data-selected': selected ? '' : null },
    classes: ['flex-1', 'outline-none', userClass ?? 'text-sm'],
    absent: userClass ? ['text-sm'] : [],
  },
];

describe('Tabs rules: K3', () => {
  it('K3: Tabs, TabsList and its indicator hold their contract for every variant, orientation and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'tabs', axes: listAxes, imports, template: listTemplate, parts: listParts }));
  });

  // The pattern check presses keys and takes a third of a second, and `variant` and `class` only
  // change classes, so it runs once per orientation, not once per combination above.
  it('K3: the composed tabs hold their contract and the tabs pattern for every orientation', async ({ task }) => {
    holds(task, await checkVariants({ component: 'tabs', axes: patternAxes, imports, template: patternTemplate, parts: patternParts, pattern: 'tabs' }));
  });

  it('K3: TabsTab holds its contract for every disabled, selected and user class value', async ({ task }) => {
    holds(task, await checkVariants({ component: 'tabs', axes: tabAxes, imports, template: tabTemplate, parts: tabParts }));
  });

  it('K3: TabsPanel holds its contract for every selected, keepMounted and user class value', async ({ task }) => {
    holds(task, await checkVariants({ component: 'tabs', axes: panelAxes, imports, template: panelTemplate, parts: panelParts }));
  });

  it('catches a broken variant: a TabsList that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(TabsList, withHost('[class]', undefined));
    const result = await checkVariants({ component: 'tabs', axes: listAxes, imports: swap(imports, TabsList, Broken), template: listTemplate, parts: listParts });
    catches(task, result, /variant=line, .*lacks the class bg-transparent/);
  });

  it('catches a broken disabled input: a TabsTab that does not forward `disabled`', async ({ task }) => {
    const Broken = forkPart(TabsTab, withoutInput(TabsTabPrimitive, 'disabled'));
    const result = await checkVariants({ component: 'tabs', axes: tabAxes, imports: swap(imports, TabsTab, Broken), template: tabTemplate, parts: tabParts });
    catches(task, result, /disabled=true, .*aria-disabled/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const fixture = `
  <button>Before</button>
  <div t0Tabs defaultValue="account">
    <div t0TabsList aria-label="Settings">
      <button t0TabsTab value="account">Account</button>
      <button t0TabsTab value="password">Password</button>
      <button t0TabsTab value="billing" disabled>Billing</button>
    </div>
    <div t0TabsPanel value="account">Manage your profile.</div>
    <div t0TabsPanel value="password">Choose a new password.</div>
    <div t0TabsPanel value="billing">Update your card.</div>
  </div>
  <button>After</button>`;

const TABS = ['Account', 'Password', 'Billing'] as const;
type Tab = (typeof TABS)[number];
const DISABLED: Tab = 'Billing';
const PANEL_TEXT: Record<Tab, string> = {
  Account: 'Manage your profile.',
  Password: 'Choose a new password.',
  Billing: 'Update your card.',
};

const labelOf = (element: Element) => element.textContent?.trim() ?? '';
const tab = (name: Tab) => (body: HTMLElement) => [...body.querySelectorAll('[role=tab]')].find((element) => labelOf(element) === name);
const shownPanels = (body: HTMLElement) => [...body.querySelectorAll('[data-slot="tabs-panel"]')].filter((panel) => !isHidden(panel));

const steps = [
  press('ArrowRight'),
  press('ArrowLeft'),
  press('ArrowDown'),
  press('ArrowUp'),
  press('Home'),
  press('End'),
  press('Enter'),
  press('Space'),
  press('Tab'),
  press('Shift+Tab'),
  // The disabled tab has `data-disabled:pointer-events-none`, so a pointer cannot click it. jsdom
  // applies no CSS and would let the click land, so the step is left out. Keys still reach the
  // disabled tab, and tabs.spec.ts checks that a forced click on it selects nothing.
  ...TABS.filter((name) => name !== DISABLED).map((name) => click(name, tab(name))),
];

// The reference model, from the WAI-ARIA tabs pattern with automatic activation and ui-sdk's tabs
// docs. The list is one Tab stop, on the selected tab. The selected panel has no control inside,
// so it is the next Tab stop. Left, Right, Home and End move focus among all three tabs, wrap at
// the ends, and select the tab they land on unless it is disabled. Up and Down do nothing in a
// horizontal list. A click focuses and selects an enabled tab. `page` is focus outside every control.
type Focus = 'page' | 'Before' | 'After' | 'panel' | Tab;
interface State {
  readonly selected: Tab;
  readonly focus: Focus;
}
const isTab = (focus: Focus): focus is Tab => (TABS as readonly string[]).includes(focus);
/** The Tab order: the list is entered at the selected tab, whichever tab has focus. */
const tabKey = ({ selected, focus }: State, by: 1 | -1): Focus => {
  const order: readonly Focus[] = ['Before', selected, 'panel', 'After'];
  if (focus === 'page') return by === 1 ? order[0]! : order.at(-1)!;
  const at = isTab(focus) ? 1 : order.indexOf(focus);
  return order[at + by] ?? 'page';
};
const moveTo = (state: State, target: Tab): State => ({ selected: target === DISABLED ? state.selected : target, focus: target });

const model: Model<State> = {
  initial: { selected: 'Account', focus: 'Account' },
  next(state, step) {
    if (step === 'press Tab') return { ...state, focus: tabKey(state, 1) };
    if (step === 'press Shift+Tab') return { ...state, focus: tabKey(state, -1) };
    if (step.startsWith('click ')) {
      return moveTo(state, step.slice('click '.length) as Tab);
    }
    if (!isTab(state.focus)) return state;
    const at = TABS.indexOf(state.focus);
    if (step === 'press ArrowRight') return moveTo(state, TABS[(at + 1) % TABS.length]!);
    if (step === 'press ArrowLeft') return moveTo(state, TABS[(at - 1 + TABS.length) % TABS.length]!);
    if (step === 'press Home') return moveTo(state, TABS[0]!);
    if (step === 'press End') return moveTo(state, TABS.at(-1)!);
    // Enter and Space press the focused tab, which with automatic activation is already selected,
    // or is the disabled one.
    return state;
  },
  view(body) {
    const active = body.ownerDocument.activeElement;
    const selected = [...body.querySelectorAll('[role=tab][aria-selected="true"]')].map(labelOf).join('+') as Tab;
    let focus: Focus = 'page';
    if (active && active !== body) focus = active.getAttribute('role') === 'tabpanel' ? 'panel' : (labelOf(active) as Focus);
    return { selected, focus };
  },
};

const selectedTabShowsItsPanel: Invariant = {
  name: 'the one shown panel belongs to the selected tab and is labelled by it',
  check: ({ body }) => {
    const selected = [...body.querySelectorAll('[role=tab][aria-selected="true"]')];
    const panels = shownPanels(body);
    if (selected.length !== 1) return `${selected.length} tabs are selected, expected one`;
    if (panels.length !== 1) return `${panels.length} panels are shown, expected one`;
    const [chosen, panel] = [selected[0]!, panels[0]!];
    if (panel.getAttribute('role') !== 'tabpanel') return 'the shown panel does not have the role tabpanel';
    if (chosen.getAttribute('aria-controls') !== panel.id) return `the selected tab ${labelOf(chosen)} does not control the shown panel`;
    if (panel.getAttribute('aria-labelledby') !== chosen.id) return `the shown panel is not labelled by the selected tab ${labelOf(chosen)}`;
    const expected = PANEL_TEXT[labelOf(chosen) as Tab];
    return labelOf(panel) === expected ? undefined : `the shown panel reads "${labelOf(panel)}", expected "${expected}"`;
  },
};

const disabledTabIsNeverSelected: Invariant = {
  name: 'a disabled tab is never selected',
  check: ({ body }) => {
    const wrong = [...body.querySelectorAll('[role=tab][aria-disabled="true"][aria-selected="true"]')];
    return wrong.length ? `the disabled tab ${labelOf(wrong[0]!)} is selected` : undefined;
  },
};

const exploration = (parts: readonly unknown[]) => ({
  component: 'tabs',
  mount: () => mount(fixture, parts),
  // Focus starts on the selected tab, as it would for someone who tabbed to the list.
  start: [press('Tab'), press('Tab')],
  steps,
  model,
  invariants: [...COMMON, selectedTabShowsItsPanel, disabledTabIsNeverSelected],
});

describe('Tabs rules: K4', () => {
  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(exploration(imports)));
  });

  it('catches a broken disabled tab: a TabsTab that does not forward `disabled`, so an arrow key selects it', async ({ task }) => {
    const Broken = forkPart(TabsTab, withoutInput(TabsTabPrimitive, 'disabled'));
    const result = await explore(exploration(swap(imports, TabsTab, Broken)));
    catches(task, result, /reference model: the model expects \{"selected":"Account","focus":"Billing"\}, the page shows \{"selected":"Billing"/);
  });

  it('catches a broken panel: a TabsPanel that does not compose the ui-sdk TabsPanel', async ({ task }) => {
    const Broken = forkPart(TabsPanel, withoutHostDirective(TabsPanelPrimitive));
    const result = await explore(exploration(swap(imports, TabsPanel, Broken)));
    catches(task, result, /the one shown panel belongs to the selected tab/);
  });
});
