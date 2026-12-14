// K3 and K4 for collapsible.
//
// K3 property: for every combination of each part's finite inputs, the part renders with its role,
// name, data-slot, attributes and classes. Harm: a trigger that reports the wrong state, a
// `disabled` or `hiddenUntilFound` that is not forwarded, a trigger that draws as the wrong button.
// K3 scope: the first render. Not covered: `controller`, which is not finite, and the outputs.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model `model`, and the invariants hold in each. Harm: a panel that does not open or
// close, a disabled collapsible that opens, a trigger whose `aria-expanded` lies, a hidden panel
// that takes focus.
// K4 scope: one collapsible with a link in its panel, between two plain buttons, in jsdom, in four
// modes: closed, `defaultOpen`, `disabled`, and `disabled` with `defaultOpen`. Not covered: a
// controlled `open`, `controller`, `keepMounted`, `hiddenUntilFound` and the browser's find in
// page, nested collapsibles, and the height animation.
import {
  Collapsible as CollapsiblePrimitive,
  CollapsiblePanel as CollapsiblePanelPrimitive,
  CollapsibleTrigger as CollapsibleTriggerPrimitive,
} from '@ui-sdk/angular/collapsible';
import { ButtonStyle, buttonVariants, type ButtonSize, type ButtonVariant } from '@/components/ui/button/button';
import { override } from '@/lib/utils';
import { click, explore, press, type Model } from '../../../testing/explore';
import { COMMON, isHidden, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withoutHostDirective, withoutInput } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from './collapsible';

const imports = [Collapsible, CollapsiblePanel, CollapsibleTrigger];

// ---- K3 ----------------------------------------------------------------------------------

const BOOLEAN = [undefined, true, false] as const;
const flag = (on: boolean | undefined) => (on ? '' : null);

interface Shown {
  readonly open: boolean;
  readonly disabled?: boolean;
  /** A closed panel that `keepMounted` or `hiddenUntilFound` keeps carries its state. A plain one is only hidden. */
  readonly closedPanel?: { readonly kept: boolean; readonly hidden: string };
  readonly rootClass?: string;
  readonly panelClass?: string;
}

const partsOf = ({ open, disabled = false, closedPanel = { kept: false, hidden: '' }, rootClass, panelClass }: Shown): PartContract[] => {
  const state = { 'data-open': flag(open), 'data-closed': flag(!open), 'data-disabled': flag(disabled) };
  const panelShows = open || closedPanel.kept;
  return [
    { part: 'Collapsible', selector: '[data-slot="collapsible"]', slot: 'collapsible', attributes: state, classes: rootClass ? [rootClass] : [] },
    {
      part: 'CollapsibleTrigger',
      selector: '[data-slot="collapsible-trigger"]',
      role: 'button',
      name: 'Order details',
      slot: 'collapsible-trigger',
      attributes: {
        ...state,
        type: 'button',
        'aria-expanded': String(open),
        'aria-disabled': disabled ? 'true' : null,
        // The trigger stays focusable while disabled, so it is never natively disabled.
        disabled: null,
        ...(panelShows ? {} : { 'aria-controls': null }),
      },
    },
    {
      part: 'CollapsiblePanel',
      selector: '[data-slot="collapsible-panel"]',
      slot: 'collapsible-panel',
      attributes: {
        hidden: open ? null : closedPanel.hidden,
        'data-open': flag(open),
        'data-closed': flag(!open && closedPanel.kept),
        'data-disabled': flag(disabled && panelShows),
      },
      // They match nothing until the app gives the panel `motion-collapse`.
      classes: ['[&.motion-collapse]:data-starting-style:opacity-0', '[&.motion-collapse]:data-ending-style:opacity-0', ...(panelClass ? [panelClass] : [])],
    },
  ];
};

// ui-sdk refuses `open` and `defaultOpen` on one collapsible, so the two are one axis.
const STARTS = [undefined, 'open=true', 'open=false', 'defaultOpen=true', 'defaultOpen=false'] as const;
const rootAxes = { start: STARTS, disabled: BOOLEAN, userClass: [undefined, 'flex'] } as const;
type Root = Combination<typeof rootAxes>;
const rootTemplate = ({ start, disabled, userClass }: Root) => {
  const [name, value] = start?.split('=') ?? [];
  return `
  <div t0Collapsible ${name ? `[${name}]="${value}"` : ''} ${attrs({ disabled, class: userClass })}>
    <button t0CollapsibleTrigger>Order details</button>
    <div t0CollapsiblePanel>2 x Linen shirt</div>
  </div>`;
};
const rootParts = ({ start, disabled, userClass }: Root): PartContract[] =>
  partsOf({ open: start?.endsWith('true') ?? false, disabled: disabled === true, rootClass: userClass });

const panelAxes = { keepMounted: BOOLEAN, hiddenUntilFound: BOOLEAN, defaultOpen: [false, true], disabled: [false, true], userClass: [undefined, 'grid'] } as const;
type Panel = Combination<typeof panelAxes>;
const panelTemplate = ({ keepMounted, hiddenUntilFound, defaultOpen, disabled, userClass }: Panel) => `
  <div t0Collapsible ${attrs({ defaultOpen, disabled })}>
    <button t0CollapsibleTrigger>Order details</button>
    <div t0CollapsiblePanel ${attrs({ keepMounted, hiddenUntilFound, class: userClass })}>2 x Linen shirt</div>
  </div>`;
const panelParts = ({ keepMounted, hiddenUntilFound, defaultOpen, disabled, userClass }: Panel): PartContract[] =>
  partsOf({
    open: defaultOpen,
    disabled,
    closedPanel: { kept: keepMounted === true || hiddenUntilFound === true, hidden: hiddenUntilFound ? 'until-found' : '' },
    panelClass: userClass,
  });

// CollapsibleTrigger takes the Button look only when it names a variant.
const VARIANTS = [undefined, ...allOf<ButtonVariant>()(['default', 'secondary', 'outline', 'ghost', 'destructive', 'link'])] as const;
const SIZES = [undefined, ...allOf<ButtonSize>()(['default', 'xs', 'sm', 'lg', 'icon', 'icon-xs', 'icon-sm', 'icon-lg'])] as const;
const triggerAxes = { variant: VARIANTS, size: SIZES, userClass: [undefined, 'px-9'] } as const;
type Styled = Combination<typeof triggerAxes>;
const triggerTemplate = ({ variant, size, userClass }: Styled) => `
  <div t0Collapsible>
    <button t0CollapsibleTrigger ${attrs({ variant, size, class: userClass })}>Order details</button>
    <div t0CollapsiblePanel>2 x Linen shirt</div>
  </div>`;
const triggerParts = ({ variant, size, userClass }: Styled): PartContract[] => [
  {
    part: 'CollapsibleTrigger',
    selector: '[data-slot="collapsible-trigger"]',
    role: 'button',
    name: 'Order details',
    slot: 'collapsible-trigger',
    attributes: { 'data-variant': variant ?? null, 'data-size': variant ? (size ?? 'default') : null, 'aria-expanded': 'false' },
    classes: override(variant && buttonVariants({ variant, size }), userClass).split(' ').filter(Boolean),
    absent: variant && userClass ? ['px-2', 'px-2.5'] : [],
  },
];

describe('Collapsible rules: K3', () => {
  it('K3: every part holds its contract for every combination of the collapsible inputs', async ({ task }) => {
    holds(task, await checkVariants({ component: 'collapsible', axes: rootAxes, imports, template: rootTemplate, parts: rootParts }));
  });

  it('K3: CollapsiblePanel holds its contract for every combination of keepMounted and hiddenUntilFound', async ({ task }) => {
    holds(task, await checkVariants({ component: 'collapsible', axes: panelAxes, imports, template: panelTemplate, parts: panelParts }));
  });

  it('K3: CollapsibleTrigger holds its contract for every variant, size and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'collapsible', axes: triggerAxes, imports, template: triggerTemplate, parts: triggerParts }));
  });

  it('catches a broken input: a Collapsible that does not forward `disabled`', async ({ task }) => {
    const Broken = forkPart(Collapsible, withoutInput(CollapsiblePrimitive, 'disabled'));
    const result = await checkVariants({ component: 'collapsible', axes: rootAxes, imports: swap(imports, Collapsible, Broken), template: rootTemplate, parts: rootParts });
    catches(task, result, /CollapsibleTrigger \[.*disabled=true, .*aria-disabled is null, expected "true"/);
  });

  it('catches a broken input: a CollapsiblePanel that does not forward `hiddenUntilFound`', async ({ task }) => {
    const Broken = forkPart(CollapsiblePanel, withoutInput(CollapsiblePanelPrimitive, 'hiddenUntilFound'));
    const result = await checkVariants({ component: 'collapsible', axes: panelAxes, imports: swap(imports, CollapsiblePanel, Broken), template: panelTemplate, parts: panelParts });
    catches(task, result, /CollapsiblePanel \[.*hiddenUntilFound=true, .*hidden is "", expected "until-found"/);
  });

  it('catches a broken look: a CollapsibleTrigger that does not compose ButtonStyle', async ({ task }) => {
    const Broken = forkPart(CollapsibleTrigger, withoutHostDirective(ButtonStyle));
    const result = await checkVariants({ component: 'collapsible', axes: triggerAxes, imports: swap(imports, CollapsibleTrigger, Broken), template: triggerTemplate, parts: triggerParts });
    catches(task, result, /CollapsibleTrigger \[variant=ghost, .*data-variant is null, expected "ghost"/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

type Mode = 'closed' | 'open' | 'disabled' | 'disabled and open';
const INPUTS: Readonly<Record<Mode, string>> = { closed: '', open: 'defaultOpen', disabled: 'disabled', 'disabled and open': 'disabled defaultOpen' };

const fixture = (inputs: string) => `
  <button>Before</button>
  <div t0Collapsible ${inputs}>
    <button t0CollapsibleTrigger>Order details</button>
    <div t0CollapsiblePanel><a href="#parcel">Track parcel</a></div>
  </div>
  <button>After</button>`;

type Focus = 'page' | 'Before' | 'Order details' | 'Track parcel' | 'After';
interface State {
  readonly open: boolean;
  readonly focus: Focus;
}

const labelOf = (element: Element) => (element.textContent ?? '').trim();
const control = (name: string) => (body: HTMLElement) => [...body.querySelectorAll('button, a')].find((element) => labelOf(element) === name);
const trigger = (body: HTMLElement) => body.querySelector('[data-slot="collapsible-trigger"]');
const panel = (body: HTMLElement) => body.querySelector('[data-slot="collapsible-panel"]');

// The WAI-ARIA disclosure pattern names Enter, Space, Tab and Shift+Tab. Escape and the arrow keys
// are steps because the pattern gives them nothing to do here, and the model holds it to that.
const steps = [
  press('Tab'),
  press('Shift+Tab'),
  press('Enter'),
  press('Space'),
  press('Escape'),
  press('ArrowDown'),
  press('ArrowUp'),
  click('the trigger', control('Order details')),
  click('the link in the panel', control('Track parcel')),
];

// The reference model, from the WAI-ARIA disclosure pattern and ui-sdk's collapsible docs: Enter,
// Space or a click on the trigger shows the panel, and hides it when it shows. Focus stays on the
// trigger. A disabled trigger takes focus and changes nothing. Tab reaches what is in the panel
// only while it shows. Enter on the link follows it, which changes neither the panel nor focus.
const model = (mode: Mode): Model<State> => {
  const disabled = mode.startsWith('disabled');
  const order = (open: boolean): readonly Focus[] => ['Before', 'Order details', ...(open ? (['Track parcel'] as const) : []), 'After'];
  const tab = ({ open, focus }: State, by: 1 | -1): Focus => {
    const stops = order(open);
    if (focus === 'page') return by === 1 ? stops[0]! : stops.at(-1)!;
    return stops[stops.indexOf(focus) + by] ?? 'page';
  };
  const toggle = (open: boolean) => (disabled ? open : !open);
  return {
    initial: { open: mode.endsWith('open'), focus: 'page' },
    next(state, step) {
      if (step === 'press Tab') return { ...state, focus: tab(state, 1) };
      if (step === 'press Shift+Tab') return { ...state, focus: tab(state, -1) };
      if (step === 'press Enter' || step === 'press Space') return state.focus === 'Order details' ? { ...state, open: toggle(state.open) } : state;
      if (step === 'click the trigger') return { open: toggle(state.open), focus: 'Order details' };
      if (step === 'click the link in the panel') return { ...state, focus: 'Track parcel' };
      return state;
    },
    view(body) {
      const active = body.ownerDocument.activeElement;
      const shown = panel(body);
      return {
        open: !!shown && !isHidden(shown),
        focus: !active || active === body ? 'page' : (labelOf(active) as Focus),
      };
    },
  };
};

const triggerControlsTheShownPanel: Invariant = {
  name: 'the trigger is a button that controls the shown panel',
  check: ({ body }) => {
    const button = trigger(body);
    const shown = panel(body);
    if (button?.tagName !== 'BUTTON') return 'the trigger is not a button';
    if (!button.hasAttribute('aria-expanded')) return 'the trigger has no aria-expanded';
    if (!shown || isHidden(shown)) return undefined;
    return shown.id && button.getAttribute('aria-controls') === shown.id ? undefined : 'the panel shows, and the trigger has no aria-controls that points to it';
  },
};

const exploration = (mode: Mode, parts: readonly unknown[]) => ({
  component: 'collapsible',
  mount: () => mount(fixture(INPUTS[mode]), parts),
  steps,
  model: model(mode),
  invariants: [...COMMON, triggerControlsTheShownPanel],
});

describe('Collapsible rules: K4', () => {
  for (const mode of Object.keys(INPUTS) as Mode[]) {
    it(`K4: ${mode}: every reachable state agrees with the model and keeps the focus and ARIA invariants`, async ({ task }) => {
      holds(task, await explore(exploration(mode, imports)));
    });
  }

  it('catches a broken disabled state: a Collapsible that does not forward `disabled`', async ({ task }) => {
    const Broken = forkPart(Collapsible, withoutInput(CollapsiblePrimitive, 'disabled'));
    const result = await explore(exploration('disabled', swap(imports, Collapsible, Broken)));
    catches(task, result, /reference model: the model expects \{"open":false,"focus":"Order details"\}, the page shows \{"open":true/);
  });

  it('catches a broken trigger: a CollapsibleTrigger that does not compose the ui-sdk CollapsibleTrigger', async ({ task }) => {
    const Broken = forkPart(CollapsibleTrigger, withoutHostDirective(CollapsibleTriggerPrimitive));
    const result = await explore(exploration('closed', swap(imports, CollapsibleTrigger, Broken)));
    catches(task, result, /reference model: the model expects \{"open":true,"focus":"Order details"\}, the page shows \{"open":false/);
  });

  it('catches a broken panel: a CollapsiblePanel that does not compose the ui-sdk CollapsiblePanel', async ({ task }) => {
    const Broken = forkPart(CollapsiblePanel, withoutHostDirective(CollapsiblePanelPrimitive));
    const result = await explore(exploration('closed', swap(imports, CollapsiblePanel, Broken)));
    catches(task, result, /collapsible-trigger "Order details" has aria-expanded="true" and no aria-controls/);
  });
});
