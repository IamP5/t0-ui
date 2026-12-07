// K3 and K4 for accordion.
//
// K3 property: for every combination of each part's finite inputs, the part renders with its role,
// name, data-slot, attributes and classes. Harm: a trigger that reports the wrong state, a
// `disabled` that is not forwarded, a chevron that assistive tech reads, a user class that loses.
// K3 scope: the first render. Not covered: a controlled `value` and `controller`, which are not
// finite, and the outputs.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model `model`, and the invariants hold in each. Harm: a panel that does not open or
// close, a disabled item that opens, a trigger whose `aria-expanded` lies, focus that is lost.
// K4 scope: one accordion of three items, the third disabled, between two plain buttons, in jsdom,
// in three modes: one item open at a time, `multiple`, and `[collapsible]="false"`. Not covered: a
// controlled `value`, `keepMounted`, `hiddenUntilFound` and the browser's find in page, a disabled
// accordion, nested accordions, and the height animation.
import {
  Accordion as AccordionPrimitive,
  AccordionItem as AccordionItemPrimitive,
  AccordionTrigger as AccordionTriggerPrimitive,
} from '@ui-sdk/angular/accordion';
import { click, explore, press, type Model } from '../../../testing/explore';
import { COMMON, isHidden, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withoutHostDirective, withoutInput, withTemplate } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger } from './accordion';

const imports = [Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger];

// ---- K3 ----------------------------------------------------------------------------------

const BOOLEAN = [undefined, true, false] as const;
const FIRST = '[data-slot="accordion-item"][data-index="0"]';
const flag = (on: boolean | undefined) => (on ? '' : null);

const TRIGGER_CLASSES = ['group/accordion-trigger', 'flex', 'flex-1', 'items-start', 'justify-between', 'rounded-lg', 'text-left', 'text-sm', 'font-medium', 'transition-all', 'hover:underline', 'aria-disabled:opacity-50'];
const ICON_CLASSES = ['pointer-events-none', 'shrink-0'];

interface Shown {
  readonly open: boolean;
  /** The item, its header and its trigger carry `data-disabled`. */
  readonly itemDisabled?: boolean;
  /** The trigger cannot be pressed: it is disabled, or it is the open item of an accordion that is not collapsible. */
  readonly triggerDisabled?: boolean;
  /** A closed panel that stays in the page keeps its role and says how it is hidden. */
  readonly closedPanel?: { readonly mounted: boolean; readonly hidden: string };
  readonly classes?: { readonly item?: string; readonly header?: string; readonly trigger?: string; readonly panel?: string };
}

/** The contract of the first item's parts. */
const itemParts = ({ open, itemDisabled = false, triggerDisabled = itemDisabled, closedPanel = { mounted: false, hidden: '' }, classes = {} }: Shown): PartContract[] => {
  const state = { 'data-open': flag(open), 'data-closed': flag(!open) };
  return [
    {
      part: 'AccordionItem',
      selector: FIRST,
      slot: 'accordion-item',
      attributes: { ...state, 'data-disabled': flag(itemDisabled) },
      classes: classes.item ? [classes.item] : ['not-last:border-b'],
      absent: classes.item ? ['not-last:border-b'] : [],
    },
    {
      part: 'AccordionHeader',
      selector: `${FIRST} [data-slot="accordion-header"]`,
      role: 'heading',
      name: 'Shipping',
      slot: 'accordion-header',
      attributes: { ...state, 'data-disabled': flag(itemDisabled) },
      classes: [classes.header ?? 'flex'],
      absent: classes.header ? ['flex'] : [],
    },
    {
      part: 'AccordionTrigger',
      selector: `${FIRST} [data-slot="accordion-trigger"]`,
      role: 'button',
      name: 'Shipping',
      slot: 'accordion-trigger',
      attributes: {
        ...state,
        type: 'button',
        'aria-expanded': String(open),
        'aria-disabled': triggerDisabled ? 'true' : null,
        'data-disabled': flag(itemDisabled || (triggerDisabled && !open)),
      },
      classes: [...TRIGGER_CLASSES, classes.trigger ?? 'py-2.5'],
      absent: classes.trigger ? ['py-2.5'] : [],
    },
    {
      part: 'AccordionTrigger closed icon',
      selector: `${FIRST} svg.lucide-chevron-down[data-slot="accordion-trigger-icon"]`,
      slot: 'accordion-trigger-icon',
      attributes: { 'aria-hidden': 'true' },
      classes: [...ICON_CLASSES, 'group-aria-expanded/accordion-trigger:hidden'],
    },
    {
      part: 'AccordionTrigger open icon',
      selector: `${FIRST} svg.lucide-chevron-up[data-slot="accordion-trigger-icon"]`,
      slot: 'accordion-trigger-icon',
      attributes: { 'aria-hidden': 'true' },
      classes: [...ICON_CLASSES, 'hidden', 'group-aria-expanded/accordion-trigger:inline'],
    },
    {
      part: 'AccordionPanel',
      selector: `${FIRST} [data-slot="accordion-panel"]`,
      slot: 'accordion-panel',
      ...(open ? { role: 'region', name: 'Shipping' } : {}),
      attributes: {
        hidden: open ? null : closedPanel.hidden,
        role: open || closedPanel.mounted ? 'region' : null,
        'data-open': flag(open),
        'data-closed': flag(!open && closedPanel.mounted),
      },
      classes: ['motion-collapse', 'overflow-hidden', classes.panel ?? 'text-sm'],
      absent: classes.panel ? ['text-sm'] : [],
    },
  ];
};

const rootAxes = { multiple: BOOLEAN, collapsible: BOOLEAN, disabled: BOOLEAN, open: [false, true], userClass: [undefined, 'flex-row'] } as const;
type Root = Combination<typeof rootAxes>;
const rootTemplate = ({ multiple, collapsible, disabled, open, userClass }: Root) => `
  <div t0Accordion aria-label="FAQ" ${attrs({ multiple, collapsible, disabled, class: userClass })} ${open ? `[defaultValue]="['shipping']"` : ''}>
    <div t0AccordionItem value="shipping">
      <h3 t0AccordionHeader><button t0AccordionTrigger>Shipping</button></h3>
      <div t0AccordionPanel>Orders arrive in five days.</div>
    </div>
    <div t0AccordionItem value="returns">
      <h3 t0AccordionHeader><button t0AccordionTrigger>Returns</button></h3>
      <div t0AccordionPanel>Return within 30 days.</div>
    </div>
  </div>`;
const rootParts = ({ multiple, collapsible, disabled, open, userClass }: Root): PartContract[] => [
  {
    part: 'Accordion',
    selector: '[data-slot="accordion"]',
    slot: 'accordion',
    attributes: { 'data-disabled': flag(disabled) },
    classes: ['flex', 'w-full', userClass ?? 'flex-col'],
    absent: userClass ? ['flex-col'] : [],
  },
  ...itemParts({
    open,
    itemDisabled: disabled,
    // ui-sdk: `collapsible` counts only when one item may be open. Then the open trigger cannot be pressed.
    triggerDisabled: disabled || (open && !multiple && collapsible === false),
  }),
];

const itemAxes = { itemDisabled: BOOLEAN, triggerDisabled: BOOLEAN, open: [false, true], userClass: [false, true] } as const;
type Item = Combination<typeof itemAxes>;
const USER = { item: 'not-last:border-b-2', header: 'block', trigger: 'py-4', panel: 'text-base' } as const;
const itemTemplate = ({ itemDisabled, triggerDisabled, open, userClass }: Item) => `
  <div t0Accordion aria-label="FAQ" ${open ? `[defaultValue]="['shipping']"` : ''}>
    <div t0AccordionItem value="shipping" ${attrs({ disabled: itemDisabled, class: userClass ? USER.item : undefined })}>
      <h3 t0AccordionHeader ${attrs({ class: userClass ? USER.header : undefined })}>
        <button t0AccordionTrigger ${attrs({ disabled: triggerDisabled, class: userClass ? USER.trigger : undefined })}>Shipping</button>
      </h3>
      <div t0AccordionPanel ${attrs({ class: userClass ? USER.panel : undefined })}>Orders arrive in five days.</div>
    </div>
  </div>`;
const itemContract = ({ itemDisabled, triggerDisabled, open, userClass }: Item): PartContract[] =>
  itemParts({
    open,
    itemDisabled: itemDisabled === true,
    triggerDisabled: itemDisabled === true || triggerDisabled === true,
    classes: userClass ? USER : {},
  }).map((contract) =>
    // A trigger disabled on its own carries `data-disabled` whether its item is open or not.
    contract.part === 'AccordionTrigger'
      ? { ...contract, attributes: { ...contract.attributes, 'data-disabled': flag(itemDisabled === true || triggerDisabled === true) } }
      : contract,
  );

// `keepMounted` and `hiddenUntilFound` are set on the accordion for every panel, or on one panel.
const panelAxes = { on: ['accordion', 'panel'], keepMounted: BOOLEAN, hiddenUntilFound: BOOLEAN, open: [false, true] } as const;
type Panel = Combination<typeof panelAxes>;
const panelTemplate = ({ on, keepMounted, hiddenUntilFound, open }: Panel) => {
  const inputs = attrs({ keepMounted, hiddenUntilFound });
  return `
  <div t0Accordion aria-label="FAQ" ${on === 'accordion' ? inputs : ''} ${open ? `[defaultValue]="['shipping']"` : ''}>
    <div t0AccordionItem value="shipping">
      <h3 t0AccordionHeader><button t0AccordionTrigger>Shipping</button></h3>
      <div t0AccordionPanel ${on === 'panel' ? inputs : ''}>Orders arrive in five days.</div>
    </div>
  </div>`;
};
const panelParts = ({ keepMounted, hiddenUntilFound, open }: Panel): PartContract[] =>
  itemParts({
    open,
    closedPanel: { mounted: keepMounted === true || hiddenUntilFound === true, hidden: hiddenUntilFound ? 'until-found' : '' },
  });

// The pattern check presses Enter and Space on a closed trigger and expects each to toggle it. It
// runs apart from the contract because it takes about 0.15s a render, and user classes do not
// change what it reads.
const patternAxes = { multiple: BOOLEAN, collapsible: [undefined, true], disabled: BOOLEAN, open: [false, true] } as const;
// Left out: `[collapsible]="false"` with every item closed. The check opens an item and cannot
// close it again, which is what `collapsible` off means, so its Space press reports a trigger that
// does not toggle. The WAI-ARIA pattern allows an accordion that keeps one panel open. K4 covers
// that mode against a model instead.
const openPatternAxes = { multiple: BOOLEAN, collapsible: [false], disabled: BOOLEAN, open: [true] } as const;
const PATTERN_TIMEOUT = 30_000;
const withPattern = <A extends typeof patternAxes | typeof openPatternAxes>(axes: A) =>
  checkVariants({
    component: 'accordion',
    axes,
    imports,
    template: (inputs) => rootTemplate({ ...inputs, userClass: undefined } as Root),
    parts: (inputs) => rootParts({ ...inputs, userClass: undefined } as Root),
    pattern: 'accordion',
  });

describe('Accordion rules: K3', () => {
  it('K3: every part holds its contract for every combination of the accordion inputs', async ({ task }) => {
    holds(task, await checkVariants({ component: 'accordion', axes: rootAxes, imports, template: rootTemplate, parts: rootParts }));
  });

  it('K3: a collapsible accordion passes the accordion pattern for every combination of its inputs', async ({ task }) => {
    holds(task, await withPattern(patternAxes));
  }, PATTERN_TIMEOUT);

  it('K3: an accordion that is not collapsible passes the accordion pattern with an item open', async ({ task }) => {
    holds(task, await withPattern(openPatternAxes));
  }, PATTERN_TIMEOUT);

  it('K3: the parts of an item hold their contract for every combination of the item and trigger inputs', async ({ task }) => {
    holds(task, await checkVariants({ component: 'accordion', axes: itemAxes, imports, template: itemTemplate, parts: itemContract }));
  });

  it('K3: AccordionPanel holds its contract for every combination of keepMounted and hiddenUntilFound', async ({ task }) => {
    holds(task, await checkVariants({ component: 'accordion', axes: panelAxes, imports, template: panelTemplate, parts: panelParts }));
  });

  it('catches a broken input: an Accordion that does not forward `disabled`', async ({ task }) => {
    const Broken = forkPart(Accordion, withoutInput(AccordionPrimitive, 'disabled'));
    const result = await checkVariants({ component: 'accordion', axes: rootAxes, imports: swap(imports, Accordion, Broken), template: rootTemplate, parts: rootParts });
    catches(task, result, /AccordionTrigger \[.*disabled=true, .*aria-disabled is null, expected "true"/);
  });

  it('catches a broken icon: an AccordionTrigger that draws no icon for the open state', async ({ task }) => {
    const Broken = forkPart(
      AccordionTrigger,
      withTemplate((template) => template.replace(/<svg lucideChevronUp[^>]*\/>/, '')),
    );
    const result = await checkVariants({ component: 'accordion', axes: itemAxes, imports: swap(imports, AccordionTrigger, Broken), template: itemTemplate, parts: itemContract });
    catches(task, result, /AccordionTrigger open icon \[.*0 elements match .*lucide-chevron-up/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const fixture = (inputs: string) => `
  <button>Before</button>
  <div t0Accordion aria-label="FAQ" ${inputs}>
    <div t0AccordionItem value="shipping">
      <h3 t0AccordionHeader><button t0AccordionTrigger>Shipping</button></h3>
      <div t0AccordionPanel>Orders arrive in five days.</div>
    </div>
    <div t0AccordionItem value="returns">
      <h3 t0AccordionHeader><button t0AccordionTrigger>Returns</button></h3>
      <div t0AccordionPanel>Return within 30 days.</div>
    </div>
    <div t0AccordionItem value="support" disabled>
      <h3 t0AccordionHeader><button t0AccordionTrigger>Support</button></h3>
      <div t0AccordionPanel>Write to us.</div>
    </div>
  </div>
  <button>After</button>`;

const TRIGGERS = ['Shipping', 'Returns', 'Support'] as const;
type Trigger = (typeof TRIGGERS)[number];
type Focus = 'page' | 'Before' | Trigger | 'After';
// A disabled trigger stays in the tab order, so people can still find it.
const TAB_ORDER: readonly Focus[] = ['Before', ...TRIGGERS, 'After'];
const DISABLED: Trigger = 'Support';

const labelOf = (element: Element) => (element.textContent ?? '').trim();
const control = (name: string) => (body: HTMLElement) => [...body.querySelectorAll('button')].find((element) => labelOf(element) === name);
const triggerOf = (panel: Element) => panel.closest('[data-slot="accordion-item"]')?.querySelector('[data-slot="accordion-trigger"]') ?? null;
const shownPanels = (body: HTMLElement) => [...body.querySelectorAll('[data-slot="accordion-panel"]')].filter((panel) => !isHidden(panel));

// The WAI-ARIA accordion pattern names Enter, Space, Tab and Shift+Tab. The arrow keys, Home and
// End are steps because ui-sdk's docs say they do nothing here, and the model holds it to that.
const steps = [
  press('Tab'),
  press('Shift+Tab'),
  press('Enter'),
  press('Space'),
  press('ArrowDown'),
  press('ArrowUp'),
  press('Home'),
  press('End'),
  ...TRIGGERS.map((name) => click(name, control(name))),
];

type Mode = 'single' | 'multiple' | 'not collapsible';
interface State {
  /** The open items, in page order. */
  readonly open: readonly Trigger[];
  readonly focus: Focus;
}

// The reference model, from the WAI-ARIA accordion pattern and ui-sdk's accordion docs: Enter,
// Space or a click on a trigger opens its panel, and closes it when it is open. With one item at a
// time, opening one closes the other. With `collapsible` off the open item stays open until another
// replaces it. A disabled trigger takes focus and changes nothing. No key moves focus but Tab.
const model = (mode: Mode, initial: readonly Trigger[]): Model<State> => {
  const toggle = (open: readonly Trigger[], item: Trigger): readonly Trigger[] => {
    if (item === DISABLED) return open;
    if (open.includes(item)) return mode === 'not collapsible' ? open : open.filter((name) => name !== item);
    return mode === 'multiple' ? TRIGGERS.filter((name) => name === item || open.includes(name)) : [item];
  };
  const isTrigger = (focus: Focus): focus is Trigger => (TRIGGERS as readonly string[]).includes(focus);
  return {
    initial: { open: initial, focus: 'page' },
    next(state, step) {
      if (step === 'press Tab') return { ...state, focus: state.focus === 'page' ? TAB_ORDER[0]! : (TAB_ORDER[TAB_ORDER.indexOf(state.focus) + 1] ?? 'page') };
      if (step === 'press Shift+Tab') return { ...state, focus: state.focus === 'page' ? TAB_ORDER.at(-1)! : (TAB_ORDER[TAB_ORDER.indexOf(state.focus) - 1] ?? 'page') };
      if (step === 'press Enter' || step === 'press Space') return isTrigger(state.focus) ? { ...state, open: toggle(state.open, state.focus) } : state;
      const clicked = TRIGGERS.find((name) => step === `click ${name}`);
      if (clicked) return { open: toggle(state.open, clicked), focus: clicked };
      return state;
    },
    view(body) {
      const active = body.ownerDocument.activeElement;
      return {
        open: shownPanels(body).map((panel) => labelOf(triggerOf(panel)!) as Trigger),
        focus: !active || active === body ? 'page' : (labelOf(active) as Focus),
      };
    },
  };
};

const shownPanelIsNamed: Invariant = {
  name: 'a shown panel is a region named by its trigger',
  check: ({ body }) => {
    for (const panel of shownPanels(body)) {
      const trigger = triggerOf(panel);
      if (panel.getAttribute('role') !== 'region') return `the shown panel of ${trigger ? labelOf(trigger) : 'no trigger'} does not have the role region`;
      if (!trigger?.id || panel.getAttribute('aria-labelledby') !== trigger.id || !labelOf(trigger))
        return 'a shown panel has no aria-labelledby that points to the trigger of its item';
    }
    return undefined;
  },
};

const triggersStayInHeadings: Invariant = {
  name: 'every trigger is a button inside a heading',
  check: ({ body }) => {
    for (const trigger of body.querySelectorAll('[data-slot="accordion-trigger"]')) {
      if (trigger.tagName !== 'BUTTON' || !trigger.parentElement?.matches('h1,h2,h3,h4,h5,h6,[role=heading]'))
        return `the trigger ${labelOf(trigger)} is not a button inside a heading`;
    }
    return undefined;
  },
};

const exploration = (mode: Mode, parts: readonly unknown[]) => {
  const inputs = { single: '', multiple: 'multiple', 'not collapsible': `[collapsible]="false" [defaultValue]="['shipping']"` }[mode];
  return {
    component: 'accordion',
    mount: () => mount(fixture(inputs), parts),
    steps,
    model: model(mode, mode === 'not collapsible' ? ['Shipping'] : []),
    invariants: [...COMMON, shownPanelIsNamed, triggersStayInHeadings],
  };
};

describe('Accordion rules: K4', () => {
  it('K4: one item at a time: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(exploration('single', imports)));
  });

  it('K4: multiple: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(exploration('multiple', imports)));
  });

  it('K4: not collapsible: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(exploration('not collapsible', imports)));
  });

  it('catches a broken disabled item: an AccordionItem that does not forward `disabled`', async ({ task }) => {
    const Broken = forkPart(AccordionItem, withoutInput(AccordionItemPrimitive, 'disabled'));
    const result = await explore(exploration('single', swap(imports, AccordionItem, Broken)));
    catches(task, result, /reference model: the model expects \{"open":\[\],"focus":"Support"\}, the page shows \{"open":\["Support"\]/);
  });

  it('catches a broken trigger: an AccordionTrigger that does not compose the ui-sdk AccordionTrigger', async ({ task }) => {
    const Broken = forkPart(AccordionTrigger, withoutHostDirective(AccordionTriggerPrimitive));
    const result = await explore(exploration('single', swap(imports, AccordionTrigger, Broken)));
    catches(task, result, /reference model: the model expects \{"open":\["Shipping"\]/);
  });
});
