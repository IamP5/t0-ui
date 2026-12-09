// K3 and K4 for toggle.
//
// K3 property: for every combination of variant, size, first or controlled state, disabled,
// focusableWhenDisabled and user class, the Toggle renders as a button with its name,
// data-slot="toggle", an aria-pressed and state attributes that match the inputs, the classes
// shadcn's toggle.tsx gives that variant and size, and the user class on top.
// Harm: a toggle that reads pressed while it draws unpressed, a variant or size that draws as
// another, or a control that assistive tech and agents cannot name or tell disabled.
// K3 scope: the `value` input is left out. It only names a toggle to a group, and toggle-group
// is another component.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model `model`, and the invariants hold in each. Harm: a toggle that changes while it
// is disabled, a key that does not press it, a disabled toggle that traps or loses focus, or a
// press that submits the form around it.
// K4 scope: four uncontrolled toggles in one form, in jsdom. Not covered: a controlled `pressed`,
// a canceled change, a controller, a toggle inside a group or a disabled fieldset, touch and
// right to left. Where focus lands after a press on a disabled control is user-event's answer,
// not a browser's.
import { Toggle as TogglePrimitive } from '@ui-sdk/angular/toggle';
import { click, explore, press, type Model } from '../../../testing/explore';
import { COMMON, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, withHost, withoutInput } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { Toggle, type ToggleSize, type ToggleVariant } from './toggle';
import { scaled } from '../../../testing/timeouts';

// A K3 test renders 384 toggles, and a K4 test mounts the form once per state and step. Beside
// other suites both pass the default five seconds, so they get more.
const RULE_TIMEOUT_MS = scaled(60_000);

// ---- K3 ----------------------------------------------------------------------------------

// The classes of shadcn's toggle.tsx: its own list, then the `.cn-toggle` rule of style-nova.css.
// What toggle.meta.json records under classDifferences is left out here and listed in HOUSE.
const SHADCN =
  'group/toggle inline-flex items-center justify-center whitespace-nowrap outline-none hover:bg-muted focus-visible:ring-[3px] [&_svg]:pointer-events-none [&_svg]:shrink-0 ' +
  'hover:text-foreground aria-pressed:bg-muted focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive gap-1 font-medium';
const HOUSE = 'motion-press data-disabled:pointer-events-none data-disabled:opacity-50 data-pressed:bg-muted';
const VARIANTS: Record<ToggleVariant, string> = {
  default: 'bg-transparent',
  outline: 'border-input hover:bg-muted border bg-transparent',
};
// `sm` replaces the radius, the text size and the icon size of the base, so each size lists its own.
const ICON_4 = "[&_svg:not([class*='size-'])]:size-4";
const SIZES: Record<ToggleSize, { classes: string; padding: string; absent: string[] }> = {
  default: {
    classes: `h-8 min-w-8 has-data-[icon=inline-end]:pe-2 has-data-[icon=inline-start]:ps-2 rounded-lg text-sm ${ICON_4}`,
    padding: 'px-2.5',
    absent: [],
  },
  sm: {
    classes:
      "h-7 min-w-7 rounded-[min(var(--radius-md),12px)] text-[0.8rem] has-data-[icon=inline-end]:pe-1.5 has-data-[icon=inline-start]:ps-1.5 [&_svg:not([class*='size-'])]:size-3.5",
    padding: 'px-2.5',
    absent: ['rounded-lg', 'text-sm', ICON_4],
  },
  lg: {
    classes: `h-9 min-w-9 has-data-[icon=inline-end]:pe-2 has-data-[icon=inline-start]:ps-2 rounded-lg text-sm ${ICON_4}`,
    padding: 'px-2.5',
    absent: [],
  },
};

const flag = (on: boolean | undefined) => (on ? '' : null);

// ui-sdk refuses a toggle that gets both `pressed` and `defaultPressed`, so the two inputs are one
// axis: neither, a first state, or a controlled state of either value.
const STATES = {
  unset: { on: false, inputs: {} },
  defaultPressed: { on: true, inputs: { defaultPressed: true } },
  'pressed=false': { on: false, inputs: { pressed: false } },
  'pressed=true': { on: true, inputs: { pressed: true } },
} as const;

// `allOf` stops compiling when toggleVariants gains or loses a value, so the product stays full.
const axes = {
  variant: [undefined, ...allOf<ToggleVariant>()(['default', 'outline'])],
  size: [undefined, ...allOf<ToggleSize>()(['default', 'sm', 'lg'])],
  state: ['unset', 'defaultPressed', 'pressed=false', 'pressed=true'],
  disabled: [false, true],
  focusableWhenDisabled: [false, true],
  userClass: [undefined, 'px-9'],
} as const;
type Inputs = Combination<typeof axes>;

// The padding beside an icon, which a padding of the consumer replaces with the padding of the size.
const iconPadding = (token: string) => token.startsWith('has-data-[icon=inline-');

const template = ({ variant, size, state, disabled, focusableWhenDisabled, userClass }: Inputs) =>
  `<button t0Toggle ${attrs({ variant, size, ...STATES[state].inputs, disabled, focusableWhenDisabled, class: userClass })}>Bookmark</button>`;

const parts = ({ variant = 'default', size = 'default', state, disabled, focusableWhenDisabled, userClass }: Inputs): PartContract[] => {
  const { on } = STATES[state];
  const { classes, padding, absent } = SIZES[size];
  return [
    {
      part: 'Toggle',
      selector: '[data-slot="toggle"]',
      role: 'button',
      name: 'Bookmark',
      slot: 'toggle',
      attributes: {
        type: 'button',
        'aria-pressed': String(on),
        'data-pressed': flag(on),
        'data-disabled': flag(disabled),
        // A disabled toggle is disabled natively, unless it must stay focusable. Then it says so in ARIA.
        disabled: flag(disabled && !focusableWhenDisabled),
        'aria-disabled': disabled && focusableWhenDisabled ? 'true' : null,
      },
      classes: [...`${SHADCN} ${HOUSE} ${VARIANTS[variant]} ${classes}`.split(' ').filter((token) => !userClass || !iconPadding(token)), userClass ?? padding],
      absent: [...absent, ...(userClass ? [padding, ...classes.split(' ').filter(iconPadding)] : []), ...(variant === 'default' ? ['border', 'border-input'] : [])],
    },
  ];
};

describe('Toggle rules: K3', { timeout: RULE_TIMEOUT_MS }, () => {
  it('K3: holds its contract for every combination of variant, size and state', async ({ task }) => {
    holds(task, await checkVariants({ component: 'toggle', axes, imports: [Toggle], template, parts }));
  });

  it('catches a broken class binding: a Toggle that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(Toggle, withHost('[class]', undefined));
    const result = await checkVariants({ component: 'toggle', axes, imports: [Broken], template, parts });
    catches(task, result, /variant=outline, .*lacks the class border-input/);
  });

  it('catches a broken first state: a Toggle that does not forward `defaultPressed` to the ui-sdk Toggle', async ({ task }) => {
    const Broken = forkPart(Toggle, withoutInput(TogglePrimitive, 'defaultPressed'));
    const result = await checkVariants({ component: 'toggle', axes, imports: [Broken], template, parts });
    catches(task, result, /state=defaultPressed, .*aria-pressed is "false", expected "true"/);
  });

  it('catches a broken disabled input: a Toggle that does not forward `disabled` to the ui-sdk Toggle', async ({ task }) => {
    const Broken = forkPart(Toggle, withoutInput(TogglePrimitive, 'disabled'));
    const result = await checkVariants({ component: 'toggle', axes, imports: [Broken], template, parts });
    catches(task, result, /disabled=true, .*data-disabled is null, expected ""/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const fixture = `
  <button type="button">Before</button>
  <form [attr.data-submits]="submits" (submit)="$event.preventDefault(); submits = submits + 1">
    <button t0Toggle>Bold</button>
    <button t0Toggle variant="outline" size="sm" defaultPressed>Italic</button>
    <button t0Toggle disabled>Underline</button>
    <button t0Toggle disabled focusableWhenDisabled defaultPressed>Strike</button>
  </form>
  <button type="button">After</button>`;

const nameOf = (element: Element) => element.textContent?.trim() ?? '';
const toggles = (body: HTMLElement) => [...body.querySelectorAll('[data-slot="toggle"]')];
const toggleNamed = (name: string) => (body: HTMLElement) => toggles(body).find((element) => nameOf(element) === name);
const isOn = (name: string, body: HTMLElement) => toggleNamed(name)(body)?.getAttribute('aria-pressed') === 'true';

const NAMES = ['Bold', 'Italic', 'Underline', 'Strike'] as const;
const steps = [
  press('Tab'),
  press('Shift+Tab'),
  press('Space'),
  press('Enter'),
  ...NAMES.map((name) => click(name, toggleNamed(name))),
];

// The reference model, from the toggle button of the WAI-ARIA button pattern and the ui-sdk
// Toggle page: Space, Enter and a click press or unpress a toggle. A disabled toggle ignores
// them, leaves the tab order and takes no focus. One that is focusable while disabled keeps its
// tab stop, takes focus and still ignores them. `page` is focus outside every control.
type Focus = 'page' | 'Before' | 'Bold' | 'Italic' | 'Strike' | 'After';
interface State {
  readonly focus: Focus;
  readonly bold: boolean;
  readonly italic: boolean;
  readonly underline: boolean;
  readonly strike: boolean;
}
const TAB_ORDER: readonly Focus[] = ['Before', 'Bold', 'Italic', 'Strike', 'After'];
const tab = (focus: Focus, by: 1 | -1): Focus => {
  if (focus === 'page') return by === 1 ? TAB_ORDER[0]! : TAB_ORDER.at(-1)!;
  return TAB_ORDER[TAB_ORDER.indexOf(focus) + by] ?? 'page';
};
const PRESSES = { Bold: 'bold', Italic: 'italic' } as const;
const presses = (name: string): name is keyof typeof PRESSES => name in PRESSES;

const model: Model<State> = {
  initial: { focus: 'Bold', bold: false, italic: true, underline: false, strike: true },
  next(state, step) {
    if (step === 'press Tab') return { ...state, focus: tab(state.focus, 1) };
    if (step === 'press Shift+Tab') return { ...state, focus: tab(state.focus, -1) };
    if (step === 'press Space' || step === 'press Enter') {
      return presses(state.focus) ? { ...state, [PRESSES[state.focus]]: !state[PRESSES[state.focus]] } : state;
    }
    const name = step.replace(/^click /, '');
    if (presses(name)) return { ...state, focus: name, [PRESSES[name]]: !state[PRESSES[name]] };
    if (name === 'Strike') return { ...state, focus: 'Strike' };
    // A press on a natively disabled control lands on the page.
    return { ...state, focus: 'page' };
  },
  view(body) {
    const active = body.ownerDocument.activeElement;
    return {
      focus: !active || active === body ? 'page' : (nameOf(active) as Focus),
      bold: isOn('Bold', body),
      italic: isOn('Italic', body),
      underline: isOn('Underline', body),
      strike: isOn('Strike', body),
    };
  },
};

const pressedAgrees: Invariant = {
  name: 'aria-pressed and data-pressed agree on every toggle',
  check: ({ body }) => {
    for (const element of toggles(body)) {
      const said = element.getAttribute('aria-pressed');
      if (said !== 'true' && said !== 'false') return `${nameOf(element)} has aria-pressed="${said}"`;
      if ((said === 'true') !== element.hasAttribute('data-pressed')) {
        return `${nameOf(element)} has aria-pressed="${said}" and ${element.hasAttribute('data-pressed') ? 'has' : 'lacks'} data-pressed`;
      }
    }
    return undefined;
  },
};

const submits = (body: HTMLElement) => Number(body.querySelector('form')?.getAttribute('data-submits'));
const neverSubmits: Invariant = {
  name: 'no key or click on a toggle submits the form around it',
  check: ({ body, step }) => (submits(body) === 0 ? undefined : `${step} submitted the form`),
};

const exploration = (part: unknown) => ({
  component: 'toggle',
  mount: () => mount(fixture, [part], { submits: 0 }),
  // Focus starts on the first toggle, as it would for someone who tabbed to it.
  start: [press('Tab'), press('Tab')],
  steps,
  model,
  invariants: [...COMMON, pressedAgrees, neverSubmits],
});

describe('Toggle rules: K4', { timeout: RULE_TIMEOUT_MS }, () => {
  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(exploration(Toggle)));
  });

  it('catches a broken first state: a Toggle that does not forward `defaultPressed` to the ui-sdk Toggle', async ({ task }) => {
    const Broken = forkPart(Toggle, withoutInput(TogglePrimitive, 'defaultPressed'));
    catches(task, await explore(exploration(Broken)), /reference model: the model expects \{[^}]*"italic":true[^}]*\}, the page shows \{[^}]*"italic":false/);
  });

  it('catches a broken tab stop: a Toggle that does not forward `focusableWhenDisabled` to the ui-sdk Toggle', async ({ task }) => {
    const Broken = forkPart(Toggle, withoutInput(TogglePrimitive, 'focusableWhenDisabled'));
    catches(task, await explore(exploration(Broken)), /reference model: the model expects \{"focus":"Strike"[^}]*\}, the page shows \{"focus":"(After|Italic|page)"/);
  });
});
