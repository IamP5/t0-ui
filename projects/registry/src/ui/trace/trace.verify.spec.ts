// K3 and K4 for trace.
//
// K3 property: for every combination of each part's finite inputs, the part renders with its role,
// name, data-slot, attributes and classes. Harm: a failed step that does not say `data-status`, so
// neither the line nor its trigger turns the destructive color, an icon read aloud as noise, a
// `disabled` or `hiddenUntilFound` that is not forwarded, a panel whose padding stops it collapsing.
// K3 scope: the first render. Not covered: `controller`, which is not finite, and the outputs.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model `model`, and the invariants hold in each. Harm: a step that does not open or
// close, a disabled step that opens, a trigger whose `aria-expanded` lies, a hidden panel that
// takes focus.
// K4 scope: one trace with one collapsible step and a link in its panel, between two plain buttons,
// in jsdom, in four modes: closed, `defaultOpen`, `disabled`, and `disabled` with `defaultOpen`.
// Not covered: a controlled `open`, `controller`, `keepMounted`, `hiddenUntilFound` and the
// browser's find in page, a trace nested in a panel, a line inside a link, and the height animation.
import {
  Collapsible as CollapsiblePrimitive,
  CollapsiblePanel as CollapsiblePanelPrimitive,
  CollapsibleTrigger as CollapsibleTriggerPrimitive,
} from '@ui-sdk/angular/collapsible';
import { click, explore, press, type Model } from '../../../testing/explore';
import { COMMON, isHidden, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withoutHostDirective, withoutInput, withTemplate } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import {
  Trace,
  TraceCollapsible,
  TraceCollapsiblePanel,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
  type TraceLineStatus,
} from './trace';

const imports = [Trace, TraceCollapsible, TraceCollapsiblePanel, TraceCollapsibleTrigger, TraceDescription, TraceIcon, TraceLine, TraceTitle];

// ---- K3 ----------------------------------------------------------------------------------

// Written from shadcn's trace.tsx and the .cn-trace* rules of its style-nova.css, not read from
// the component. The differences are the rows of `classDifferences` in trace.meta.json.
const TRACE =
  'flex w-full min-w-0 flex-col *:has-[>[data-slot=trace-line]]:flex *:has-[>[data-slot=trace-line]]:w-fit *:has-[>[data-slot=trace-line]]:max-w-full *:has-[>[data-slot=trace-line]]:min-w-0 *:has-[>[data-slot=trace-line]]:text-start *:has-[>[data-slot=trace-line]]:outline-none *:has-[>[data-slot=trace-line]]:rounded-md *:has-[>[data-slot=trace-line]]:focus-visible:ring-3 *:has-[>[data-slot=trace-line]]:focus-visible:ring-ring/50 data-stagger:motion-stagger data-stagger:*:motion-enter data-stagger:*:motion-fade data-stagger:*:motion-slide data-stagger:*:[--motion-slide-distance:var(--motion-distance-sm)]';
const LINE =
  'flex w-fit max-w-full min-w-0 items-center text-muted-foreground transition-colors in-[a,button]:cursor-pointer in-[a:hover,button:hover]:text-foreground data-[status=error]:text-destructive data-[status=error]:in-[a:hover,button:hover]:text-destructive data-[status=pending]:opacity-60 data-[status=running]:*:data-[slot=trace-title]:shimmer text-sm';
const ICON = "flex shrink-0 items-center justify-center [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 [[data-slot=trace-title]~&]:-ms-1 data-pulse:in-data-[status=running]:motion-pulse";
const TITLE = 'truncate';
const DESCRIPTION = 'text-muted-foreground tabular-nums';
const COLLAPSIBLE = 'flex min-w-0 flex-col';
const TRIGGER =
  'group/trace-collapsible-trigger flex w-fit max-w-full min-w-0 cursor-pointer items-center text-start text-muted-foreground transition-colors outline-none hover:text-foreground has-[[data-status=error]]:text-destructive rounded-md focus-visible:ring-3 focus-visible:ring-ring/50';
const PANEL = 'motion-collapse min-w-0 overflow-hidden';
const INNER = 'min-w-0 wrap-break-word text-muted-foreground mt-2 mb-1 ms-[calc(--spacing(2)-1px)] border-s pe-1 leading-relaxed';

const BOOLEAN = [undefined, true, false] as const;
const flag = (on: boolean | undefined) => (on ? '' : null);
/** The part's classes, with the class a user class replaces swapped for it. */
const withUser = (base: string, replaced: string, userClass: string | undefined) => ({
  classes: [...base.split(' '), userClass ?? replaced],
  absent: userClass ? [replaced] : [],
});

// `allOf` stops compiling when TraceLineStatus gains or loses a value, so the product stays full.
const lineAxes = {
  status: [undefined, ...allOf<TraceLineStatus>()(['running', 'error', 'pending'])],
  icon: [false, true],
  description: [false, true],
  traceClass: [undefined, 'gap-4'],
  lineClass: [undefined, 'gap-3'],
  iconClass: [undefined, 'size-5'],
  titleClass: [undefined, 'min-w-8'],
  descriptionClass: [undefined, 'shrink'],
} as const;
type Line = Combination<typeof lineAxes>;

const lineTemplate = ({ status, icon, description, traceClass, lineClass, iconClass, titleClass, descriptionClass }: Line) => `
  <div t0Trace ${attrs({ class: traceClass })}>
    <span t0TraceLine ${attrs({ status, class: lineClass })}>
      ${icon ? `<span t0TraceIcon ${attrs({ class: iconClass })}>*</span>` : ''}
      <span t0TraceTitle ${attrs({ class: titleClass })}>Read package.json</span>
      ${description ? `<span t0TraceDescription ${attrs({ class: descriptionClass })}>1.2s</span>` : ''}
    </span>
  </div>`;

const lineParts = ({ status, icon, description, traceClass, lineClass, iconClass, titleClass, descriptionClass }: Line): PartContract[] => [
  // A div and a span have no role of their own, and no part of a line sets one.
  { part: 'Trace', selector: '[t0Trace]', slot: 'trace', attributes: { role: null, 'data-stagger': null }, ...withUser(TRACE, 'gap-2', traceClass) },
  {
    part: 'TraceLine',
    selector: '[t0TraceLine]',
    slot: 'trace-line',
    attributes: { 'data-status': status ?? null, role: null },
    ...withUser(LINE, 'gap-2', lineClass),
  },
  {
    part: 'TraceIcon',
    selector: '[t0TraceIcon]',
    count: icon ? 1 : 0,
    slot: 'trace-icon',
    attributes: { 'aria-hidden': 'true', 'data-pulse': null },
    ...withUser(ICON, 'size-4', iconClass),
  },
  { part: 'TraceTitle', selector: '[t0TraceTitle]', slot: 'trace-title', ...withUser(TITLE, 'min-w-0', titleClass) },
  {
    part: 'TraceDescription',
    selector: '[t0TraceDescription]',
    count: description ? 1 : 0,
    slot: 'trace-description',
    ...withUser(DESCRIPTION, 'shrink-0', descriptionClass),
  },
];

// The two inputs that move. The browser test of verification/motion draws what they do.
const motionAxes = {
  status: [undefined, ...allOf<TraceLineStatus>()(['running', 'error', 'pending'])],
  stagger: BOOLEAN,
  pulse: BOOLEAN,
  userClass: [undefined, 'gap-4'],
} as const;
type Motion = Combination<typeof motionAxes>;
const motionTemplate = ({ status, stagger, pulse, userClass }: Motion) => `
  <div t0Trace ${attrs({ stagger, class: userClass })}>
    <span t0TraceLine ${attrs({ status })}><span t0TraceIcon ${attrs({ pulse })}>*</span><span t0TraceTitle>Read package.json</span></span>
  </div>`;
const motionParts = ({ status, stagger, pulse, userClass }: Motion): PartContract[] => [
  { part: 'Trace', selector: '[t0Trace]', slot: 'trace', attributes: { 'data-stagger': flag(stagger) }, ...withUser(TRACE, 'gap-2', userClass) },
  { part: 'TraceLine', selector: '[t0TraceLine]', slot: 'trace-line', attributes: { 'data-status': status ?? null } },
  { part: 'TraceIcon', selector: '[t0TraceIcon]', slot: 'trace-icon', attributes: { 'aria-hidden': 'true', 'data-pulse': flag(pulse) }, classes: ICON.split(' ') },
];

interface Shown {
  readonly open: boolean;
  readonly disabled?: boolean;
  readonly status?: TraceLineStatus;
  /** A closed panel that `keepMounted` or `hiddenUntilFound` keeps carries its state. A plain one is only hidden. */
  readonly closedPanel?: { readonly kept: boolean; readonly hidden: string };
  readonly rootClass?: string;
  readonly triggerClass?: string;
  readonly panelClass?: string;
}

const stepParts = ({ open, disabled = false, status, closedPanel = { kept: false, hidden: '' }, rootClass, triggerClass, panelClass }: Shown): PartContract[] => {
  const state = { 'data-open': flag(open), 'data-closed': flag(!open), 'data-disabled': flag(disabled) };
  const panelShows = open || closedPanel.kept;
  return [
    { part: 'TraceCollapsible', selector: '[t0TraceCollapsible]', slot: 'collapsible', attributes: state, ...withUser(COLLAPSIBLE, 'w-full', rootClass) },
    {
      part: 'TraceCollapsibleTrigger',
      selector: '[t0TraceCollapsibleTrigger]',
      role: 'button',
      // The chevron is hidden from assistive technology, so the title of the line is the whole name.
      name: 'Ran pnpm --version',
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
      ...withUser(TRIGGER, 'gap-1', triggerClass),
    },
    { part: 'TraceLine in the trigger', selector: '[t0TraceCollapsibleTrigger] > [t0TraceLine]', slot: 'trace-line', attributes: { 'data-status': status ?? null } },
    {
      part: 'the chevron of TraceCollapsibleTrigger',
      selector: '[t0TraceCollapsibleTrigger] > [data-slot="trace-line"] ~ [data-slot="trace-icon"]',
      slot: 'trace-icon',
      attributes: { 'aria-hidden': 'true' },
      classes: [...ICON.split(' '), 'size-4', 'transition-transform', 'group-aria-expanded/trace-collapsible-trigger:rotate-90'],
    },
    {
      part: 'the chevron icon',
      selector: '[t0TraceCollapsibleTrigger] > [data-slot="trace-icon"] > svg',
      attributes: { 'aria-hidden': 'true' },
      classes: ['lucide-chevron-right'],
    },
    {
      part: 'TraceCollapsiblePanel',
      selector: '[t0TraceCollapsiblePanel]',
      slot: 'collapsible-panel',
      attributes: {
        hidden: open ? null : closedPanel.hidden,
        'data-open': flag(open),
        'data-closed': flag(!open && closedPanel.kept),
        'data-disabled': flag(disabled && panelShows),
      },
      classes: PANEL.split(' '),
      // Padding and margin on the panel itself would stop it collapsing to nothing.
      absent: ['ps-4', 'mt-2', 'mb-1', 'border-s'],
    },
    {
      part: 'the element inside TraceCollapsiblePanel',
      selector: '[t0TraceCollapsiblePanel] > [data-slot="trace-collapsible-content-inner"]',
      slot: 'trace-collapsible-content-inner',
      ...withUser(INNER, 'ps-4', panelClass),
    },
  ];
};

// ui-sdk refuses `open` and `defaultOpen` on one collapsible, so the two are one axis.
const STARTS = [undefined, 'open=true', 'open=false', 'defaultOpen=true', 'defaultOpen=false'] as const;
const rootAxes = {
  start: STARTS,
  disabled: BOOLEAN,
  status: [undefined, ...allOf<TraceLineStatus>()(['running', 'error', 'pending'])],
  rootClass: [undefined, 'w-auto'],
  triggerClass: [undefined, 'gap-3'],
} as const;
type Root = Combination<typeof rootAxes>;
const rootTemplate = ({ start, disabled, status, rootClass, triggerClass }: Root) => {
  const [name, value] = start?.split('=') ?? [];
  return `
  <div t0Trace>
    <div t0TraceCollapsible ${name ? `[${name}]="${value}"` : ''} ${attrs({ disabled, class: rootClass })}>
      <button t0TraceCollapsibleTrigger ${attrs({ class: triggerClass })}>
        <span t0TraceLine ${attrs({ status })}><span t0TraceIcon>*</span><span t0TraceTitle>Ran pnpm --version</span></span>
      </button>
      <div t0TraceCollapsiblePanel>10.18.0</div>
    </div>
  </div>`;
};
const rootParts = ({ start, disabled, status, rootClass, triggerClass }: Root): PartContract[] =>
  stepParts({ open: start?.endsWith('true') ?? false, disabled: disabled === true, status, rootClass, triggerClass });

// The panel's user class is bound, not static: Angular also leaves a static `class` attribute on the host.
const panelAxes = { keepMounted: BOOLEAN, hiddenUntilFound: BOOLEAN, defaultOpen: [false, true], disabled: [false, true], panelClass: [undefined, 'ps-8'] } as const;
type Panel = Combination<typeof panelAxes>;
const panelTemplate = ({ keepMounted, hiddenUntilFound, defaultOpen, disabled, panelClass }: Panel) => `
  <div t0Trace>
    <div t0TraceCollapsible ${attrs({ defaultOpen, disabled })}>
      <button t0TraceCollapsibleTrigger>
        <span t0TraceLine><span t0TraceIcon>*</span><span t0TraceTitle>Ran pnpm --version</span></span>
      </button>
      <div t0TraceCollapsiblePanel ${attrs({ keepMounted, hiddenUntilFound })} ${panelClass ? `[class]="'${panelClass}'"` : ''}>10.18.0</div>
    </div>
  </div>`;
const panelParts = ({ keepMounted, hiddenUntilFound, defaultOpen, disabled, panelClass }: Panel): PartContract[] =>
  stepParts({
    open: defaultOpen,
    disabled,
    closedPanel: { kept: keepMounted === true || hiddenUntilFound === true, hidden: hiddenUntilFound ? 'until-found' : '' },
    panelClass,
  });

const lineCheck = (parts: readonly unknown[]) => checkVariants({ component: 'trace', axes: lineAxes, imports: parts, template: lineTemplate, parts: lineParts });
const rootCheck = (parts: readonly unknown[]) => checkVariants({ component: 'trace', axes: rootAxes, imports: parts, template: rootTemplate, parts: rootParts });
const panelCheck = (parts: readonly unknown[]) => checkVariants({ component: 'trace', axes: panelAxes, imports: parts, template: panelTemplate, parts: panelParts });

describe('Trace rules: K3', () => {
  it('K3: Trace and the parts of a line hold their contract for every status, optional part and user class', async ({ task }) => {
    holds(task, await lineCheck(imports));
  });

  it('K3: a collapsible step holds its contract for every combination of the collapsible inputs and the status of its line', async ({ task }) => {
    holds(task, await rootCheck(imports));
  });

  it('K3: TraceCollapsiblePanel holds its contract for every combination of keepMounted, hiddenUntilFound and a user class', async ({ task }) => {
    holds(task, await panelCheck(imports));
  });

  it('K3: Trace and TraceIcon hold their contract for every stagger, pulse, status and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'trace', axes: motionAxes, imports, template: motionTemplate, parts: motionParts }));
  });

  it('catches a broken input: a Trace that does not take `stagger`', async ({ task }) => {
    const Broken = forkPart(Trace, withHost('[attr.data-stagger]', undefined));
    const result = await checkVariants({ component: 'trace', axes: motionAxes, imports: swap(imports, Trace, Broken), template: motionTemplate, parts: motionParts });
    catches(task, result, /Trace \[.*stagger=true.*data-stagger is null, expected ""/);
  });

  it('catches a broken status: a TraceLine that does not say its status, so a failed step is not drawn as one', async ({ task }) => {
    const Broken = forkPart(TraceLine, withHost('[attr.data-status]', undefined));
    catches(task, await lineCheck(swap(imports, TraceLine, Broken)), /TraceLine \[status=error, .*data-status is null, expected "error"/);
  });

  it('catches a broken class binding: a Trace that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(Trace, withHost('[class]', undefined));
    catches(task, await lineCheck(swap(imports, Trace, Broken)), /Trace \[.*lacks the class flex-col/);
  });

  it('catches a broken icon: a TraceIcon that a screen reader reads', async ({ task }) => {
    const Broken = forkPart(TraceIcon, withHost('aria-hidden', undefined));
    catches(task, await lineCheck(swap(imports, TraceIcon, Broken)), /TraceIcon \[.*aria-hidden is null, expected "true"/);
  });

  it('catches a broken slot: a TraceTitle with no data-slot, which the running line and the icon after it select by', async ({ task }) => {
    const Broken = forkPart(TraceTitle, withHost('data-slot', undefined));
    catches(task, await lineCheck(swap(imports, TraceTitle, Broken)), /TraceTitle \[.*data-slot is null, expected "trace-title"/);
  });

  it('catches a broken class binding: a TraceDescription that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(TraceDescription, withHost('[class]', undefined));
    catches(task, await lineCheck(swap(imports, TraceDescription, Broken)), /TraceDescription \[.*lacks the class tabular-nums/);
  });

  it('catches a broken input: a TraceCollapsible that does not forward `disabled`', async ({ task }) => {
    const Broken = forkPart(TraceCollapsible, withoutInput(CollapsiblePrimitive, 'disabled'));
    catches(task, await rootCheck(swap(imports, TraceCollapsible, Broken)), /TraceCollapsibleTrigger \[.*disabled=true, .*aria-disabled is null, expected "true"/);
  });

  it('catches a broken trigger: a TraceCollapsibleTrigger that draws no chevron', async ({ task }) => {
    const Broken = forkPart(TraceCollapsibleTrigger, withTemplate(() => '<ng-content />'));
    catches(task, await rootCheck(swap(imports, TraceCollapsibleTrigger, Broken)), /the chevron of TraceCollapsibleTrigger \[.*0 elements match/);
  });

  it('catches a broken input: a TraceCollapsiblePanel that does not forward `hiddenUntilFound`', async ({ task }) => {
    const Broken = forkPart(TraceCollapsiblePanel, withoutInput(CollapsiblePanelPrimitive, 'hiddenUntilFound'));
    catches(task, await panelCheck(swap(imports, TraceCollapsiblePanel, Broken)), /TraceCollapsiblePanel \[.*hiddenUntilFound=true, .*hidden is "", expected "until-found"/);
  });

  it('catches a broken panel: a TraceCollapsiblePanel with no element inside it for the padding', async ({ task }) => {
    const Broken = forkPart(TraceCollapsiblePanel, withTemplate(() => '<ng-content />'));
    catches(task, await panelCheck(swap(imports, TraceCollapsiblePanel, Broken)), /the element inside TraceCollapsiblePanel \[.*0 elements match/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

type Mode = 'closed' | 'open' | 'disabled' | 'disabled and open';
const INPUTS: Readonly<Record<Mode, string>> = { closed: '', open: 'defaultOpen', disabled: 'disabled', 'disabled and open': 'disabled defaultOpen' };

const fixture = (inputs: string) => `
  <button>Before</button>
  <div t0Trace>
    <div t0TraceCollapsible ${inputs}>
      <button t0TraceCollapsibleTrigger>
        <span t0TraceLine><span t0TraceIcon>*</span><span t0TraceTitle>Ran pnpm --version</span></span>
      </button>
      <div t0TraceCollapsiblePanel><a href="#log">Open the log</a></div>
    </div>
  </div>
  <button>After</button>`;

type Focus = 'page' | 'Before' | 'Ran pnpm --version' | 'Open the log' | 'After';
interface State {
  readonly open: boolean;
  readonly focus: Focus;
}

// The icon is hidden from assistive technology, so its text is not part of a control's label.
const labelOf = (element: Element) => {
  const copy = element.cloneNode(true) as Element;
  for (const hidden of copy.querySelectorAll('[aria-hidden="true"]')) hidden.remove();
  return (copy.textContent ?? '').trim();
};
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
  click('the trigger', control('Ran pnpm --version')),
  click('the link in the panel', control('Open the log')),
];

// The reference model, from the WAI-ARIA disclosure pattern and ui-sdk's collapsible docs: Enter,
// Space or a click on the trigger shows the panel, and hides it when it shows. Focus stays on the
// trigger. A disabled trigger takes focus and changes nothing. Tab reaches what is in the panel
// only while it shows. Enter on the link follows it, which changes neither the panel nor focus.
const model = (mode: Mode): Model<State> => {
  const disabled = mode.startsWith('disabled');
  const order = (open: boolean): readonly Focus[] => ['Before', 'Ran pnpm --version', ...(open ? (['Open the log'] as const) : []), 'After'];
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
      if (step === 'press Enter' || step === 'press Space') return state.focus === 'Ran pnpm --version' ? { ...state, open: toggle(state.open) } : state;
      if (step === 'click the trigger') return { open: toggle(state.open), focus: 'Ran pnpm --version' };
      if (step === 'click the link in the panel') return { ...state, focus: 'Open the log' };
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
  component: 'trace',
  mount: () => mount(fixture(INPUTS[mode]), parts),
  steps,
  model: model(mode),
  invariants: [...COMMON, triggerControlsTheShownPanel],
});

describe('Trace rules: K4', () => {
  for (const mode of Object.keys(INPUTS) as Mode[]) {
    it(`K4: ${mode}: every reachable state agrees with the model and keeps the focus and ARIA invariants`, async ({ task }) => {
      holds(task, await explore(exploration(mode, imports)));
    });
  }

  it('catches a broken disabled state: a TraceCollapsible that does not forward `disabled`', async ({ task }) => {
    const Broken = forkPart(TraceCollapsible, withoutInput(CollapsiblePrimitive, 'disabled'));
    const result = await explore(exploration('disabled', swap(imports, TraceCollapsible, Broken)));
    catches(task, result, /reference model: the model expects \{"open":false,"focus":"Ran pnpm --version"\}, the page shows \{"open":true/);
  });

  it('catches a broken trigger: a TraceCollapsibleTrigger that does not compose the ui-sdk CollapsibleTrigger', async ({ task }) => {
    const Broken = forkPart(TraceCollapsibleTrigger, withoutHostDirective(CollapsibleTriggerPrimitive));
    const result = await explore(exploration('closed', swap(imports, TraceCollapsibleTrigger, Broken)));
    catches(task, result, /the trigger is not a button|the trigger has no aria-expanded|reference model: the model expects \{"open":true,"focus":"Ran pnpm --version"\}, the page shows \{"open":false/);
  });

  it('catches a broken panel: a TraceCollapsiblePanel that does not compose the ui-sdk CollapsiblePanel', async ({ task }) => {
    const Broken = forkPart(TraceCollapsiblePanel, withoutHostDirective(CollapsiblePanelPrimitive));
    const result = await explore(exploration('closed', swap(imports, TraceCollapsiblePanel, Broken)));
    catches(task, result, /the panel shows, and the trigger has no aria-controls that points to it|has aria-expanded="true" and no aria-controls/);
  });
});
