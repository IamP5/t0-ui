// K3 and K4 for switch.
//
// K3 property: for every combination of size, first value, controlled value, disabled, readOnly,
// required and user class, the Switch renders with the switch role, its name, data-slot="switch",
// a data-size and state attributes that match the inputs, the classes shadcn's switch.tsx gives it
// and the user class on top. Its thumb and its hidden form input carry the same state.
// Harm: a switch that reads on while it draws off, a size or state a consumer cannot style, or a
// setting that assistive tech and agents cannot name or tell disabled.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model `model`, and the invariants hold in each. Harm: a setting that changes while it
// is read-only or disabled, a key or a label that does not toggle it, or a thumb and a form value
// that disagree with what the switch announces.
// K4 scope: four uncontrolled switches in one form with a Reset button, in jsdom. Not covered: a
// controlled `checked`, a canceled change, a controller, a Field around the switch, a disabled
// fieldset, touch, right to left, and what the form submits. jsdom has no `requestSubmit`, so the
// spec stands one in that fires `submit`, and an invariant counts the submits each step asks for.
// Where focus lands after a press on a disabled control is user-event's answer, not a browser's.
import { Switch as SwitchPrimitive } from '@ui-sdk/angular/switch';
import { click, explore, press, type Model } from '../../../testing/explore';
import { COMMON, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, withHost, withoutInput, withTemplate } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { Switch, type SwitchSize } from './switch';
import { scaled } from '../../../testing/timeouts';

// A K3 test renders 288 switches, and a K4 test mounts the form about 400 times and replays up to
// four steps on each. Beside other suites both pass the default five seconds, so they get more.
const RULE_TIMEOUT_MS = scaled(60_000);

// ---- K3 ----------------------------------------------------------------------------------

// The classes of shadcn's switch.tsx: its own list, then the `.cn-switch` rule of style-nova.css.
// What switch.meta.json records under classDifferences is left out here and listed below.
const SHADCN_SWITCH =
  'peer group/switch relative inline-flex items-center outline-none after:absolute after:-inset-x-3 after:-inset-y-2 data-disabled:cursor-not-allowed data-disabled:opacity-50 ' +
  'data-checked:bg-primary data-unchecked:bg-input focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:aria-invalid:border-destructive/50 dark:data-unchecked:bg-input/80 shrink-0 rounded-full border border-transparent focus-visible:ring-3 aria-invalid:ring-3 group-has-[:focus-visible]/field-label:ring-0 group-has-[:focus-visible]/field-label:border-transparent';
const HOUSE_SWITCH = 'touch-pan-y touch-pinch-zoom transition-colors duration-motion-effects ease-motion-effects';
// The lengths of both sizes, which `.cn-switch` writes behind `data-[size=…]:`. A width passed with
// `class` replaces both widths: `override` drops a class that sets the property in a state the
// consumer's class covers.
const HEIGHTS = ['data-[size=default]:h-[18.4px]', 'data-[size=sm]:h-[14px]'];
const WIDTHS = ['data-[size=default]:w-[32px]', 'data-[size=sm]:w-[24px]'];

// The same for the thumb: its own list, then `.cn-switch-thumb`.
const SHADCN_THUMB =
  'pointer-events-none block ring-0 ' +
  'bg-background dark:data-unchecked:bg-foreground dark:data-checked:bg-primary-foreground rounded-full group-data-[size=default]/switch:size-4 group-data-[size=sm]/switch:size-3 ' +
  'group-data-[size=default]/switch:data-checked:translate-x-[calc(100%-2px)] rtl:group-data-[size=default]/switch:data-checked:-translate-x-[calc(100%-2px)] group-data-[size=sm]/switch:data-checked:translate-x-[calc(100%-2px)] rtl:group-data-[size=sm]/switch:data-checked:-translate-x-[calc(100%-2px)] group-data-[size=default]/switch:data-unchecked:translate-x-0 rtl:group-data-[size=default]/switch:data-unchecked:-translate-x-0 group-data-[size=sm]/switch:data-unchecked:translate-x-0 rtl:group-data-[size=sm]/switch:data-unchecked:-translate-x-0';
const HOUSE_THUMB =
  'transition-[translate,padding,margin] [transition-duration:calc(var(--motion-duration-morph)*var(--motion-speed)*var(--motion-movement))] ease-motion-morph box-content ' +
  'not-data-disabled:not-data-readonly:group-data-pressed/switch:pe-[calc(12.5%*var(--motion-intensity)*var(--motion-movement))] ' +
  'not-data-disabled:not-data-readonly:group-data-pressed/switch:data-checked:-ms-[calc(25%*var(--motion-intensity)*var(--motion-movement))]';

const flag = (on: boolean | undefined) => (on ? '' : null);

// `allOf` stops compiling when SwitchSize gains or loses a value, so the product stays full.
const axes = {
  size: [undefined, ...allOf<SwitchSize>()(['default', 'sm'])],
  defaultChecked: [undefined, true],
  checked: [undefined, false, true],
  disabled: [false, true],
  readOnly: [false, true],
  required: [false, true],
  userClass: [undefined, 'w-10'],
} as const;
type Inputs = Combination<typeof axes>;

const template = ({ size, defaultChecked, checked, disabled, readOnly, required, userClass }: Inputs) =>
  `<label>Airplane mode <button t0Switch ${attrs({ size, defaultChecked, checked, disabled, readOnly, required, class: userClass })}></button></label>`;

const parts = ({ size = 'default', defaultChecked, checked, disabled, readOnly, required, userClass }: Inputs): PartContract[] => {
  // A controlled value wins over the first value.
  const on = checked ?? defaultChecked ?? false;
  const state = {
    'data-checked': flag(on),
    'data-unchecked': flag(!on),
    'data-disabled': flag(disabled),
    'data-readonly': flag(readOnly),
    'data-required': flag(required),
  };
  return [
    {
      part: 'Switch',
      selector: '[data-slot="switch"]',
      role: 'switch',
      name: 'Airplane mode',
      slot: 'switch',
      attributes: {
        ...state,
        'data-size': size,
        type: 'button',
        'aria-checked': String(on),
        // A disabled switch is disabled natively and leaves the tab order.
        disabled: flag(disabled),
        'aria-disabled': disabled ? 'true' : null,
        // A native button is a tab stop by itself, so ui-sdk writes no `tabindex` on it.
        tabindex: null,
        'aria-readonly': readOnly ? 'true' : null,
        'aria-required': required ? 'true' : null,
      },
      classes: [...`${SHADCN_SWITCH} ${HOUSE_SWITCH}`.split(' '), ...HEIGHTS, ...(userClass ? [userClass] : WIDTHS)],
      absent: userClass ? WIDTHS : [],
    },
    {
      part: 'SwitchThumb',
      selector: '[data-slot="switch"] > [data-slot="switch-thumb"]',
      slot: 'switch-thumb',
      attributes: state,
      classes: `${SHADCN_THUMB} ${HOUSE_THUMB}`.split(' '),
    },
    {
      part: 'the hidden form input',
      selector: 'input[data-slot="switch-input"]',
      attributes: { type: 'checkbox', 'aria-hidden': 'true', tabindex: '-1', disabled: flag(disabled), required: flag(required) },
    },
  ];
};

// `name`, `value` and `form` reach the hidden input, which is what a form reads.
const formAxes = {
  name: [undefined, 'wifi'],
  value: [undefined, 'weekly'],
  form: [undefined, 'settings'],
  defaultChecked: axes.defaultChecked,
} as const;
type FormInputs = Combination<typeof formAxes>;
const formTemplate = ({ name, value, form, defaultChecked }: FormInputs) =>
  `<label>Airplane mode <button t0Switch ${attrs({ name, value, form, defaultChecked })}></button></label>`;
const formParts = ({ name, value, form }: FormInputs): PartContract[] => [
  { part: 'Switch', selector: '[data-slot="switch"]', role: 'switch', name: 'Airplane mode', slot: 'switch' },
  {
    part: 'the hidden form input',
    selector: 'input[data-slot="switch-input"]',
    // A switch that is on submits "on" unless `value` says otherwise.
    attributes: { name: name ?? null, value: value ?? 'on', form: form ?? null },
  },
];

describe('Switch rules: K3', { timeout: RULE_TIMEOUT_MS }, () => {
  it('K3: holds its contract for every combination of size and state', async ({ task }) => {
    holds(task, await checkVariants({ component: 'switch', axes, imports: [Switch], template, parts }));
  });

  it('K3: the hidden input takes every combination of name, value and form', async ({ task }) => {
    holds(task, await checkVariants({ component: 'switch', axes: formAxes, imports: [Switch], template: formTemplate, parts: formParts }));
  });

  it('catches a broken size hook: a Switch that does not bind `data-size` to the host', async ({ task }) => {
    const Broken = forkPart(Switch, withHost('[attr.data-size]', undefined));
    const result = await checkVariants({ component: 'switch', axes, imports: [Broken], template, parts });
    catches(task, result, /Switch \[size=sm, .*data-size is null, expected "sm"/);
  });

  it('catches a broken disabled input: a Switch that does not forward `disabled` to the ui-sdk Switch', async ({ task }) => {
    const Broken = forkPart(Switch, withoutInput(SwitchPrimitive, 'disabled'));
    const result = await checkVariants({ component: 'switch', axes, imports: [Broken], template, parts });
    catches(task, result, /disabled=true, .*data-disabled is null, expected ""/);
  });

  it('catches a broken thumb: a Switch whose thumb does not bind its classes', async ({ task }) => {
    const Broken = forkPart(
      Switch,
      withTemplate((source) => source.replace(' [class]="thumbClasses"', '')),
    );
    const result = await checkVariants({ component: 'switch', axes, imports: [Broken], template, parts });
    catches(task, result, /SwitchThumb \[.*lacks the class bg-background/);
  });

  it('catches a broken name input: a Switch that does not forward `name` to the ui-sdk Switch', async ({ task }) => {
    const Broken = forkPart(Switch, withoutInput(SwitchPrimitive, 'name'));
    const result = await checkVariants({ component: 'switch', axes: formAxes, imports: [Broken], template: formTemplate, parts: formParts });
    catches(task, result, /name=wifi, .*name is null, expected "wifi"/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const fixture = `
  <button type="button">Before</button>
  <form [attr.data-submits]="submits" (submit)="$event.preventDefault(); submits = submits + 1">
    <label>Wi-Fi <button t0Switch name="wifi"></button></label>
    <button t0Switch id="bluetooth" size="sm" defaultChecked></button>
    <label for="bluetooth">Bluetooth</label>
    <label>Backups <button t0Switch readOnly defaultChecked></button></label>
    <label>Alerts <button t0Switch disabled></button></label>
    <button type="reset">Reset</button>
  </form>
  <button type="button">After</button>`;

const labelFor = (element: Element) =>
  element.closest('label') ?? (element.id ? element.ownerDocument.querySelector(`label[for="${element.id}"]`) : null);
const nameOf = (element: Element) => (labelFor(element) ?? element).textContent?.trim() ?? '';
const switches = (body: HTMLElement) => [...body.querySelectorAll('[role="switch"]')];
const switchNamed = (name: string) => (body: HTMLElement) => switches(body).find((element) => nameOf(element) === name);
const labelNamed = (name: string) => (body: HTMLElement) =>
  [...body.querySelectorAll('label')].find((label) => label.textContent?.trim() === name);
const isOn = (name: string, body: HTMLElement) => switchNamed(name)(body)?.getAttribute('aria-checked') === 'true';

const NAMES = ['Wi-Fi', 'Bluetooth', 'Backups', 'Alerts'] as const;
const steps = [
  press('Tab'),
  press('Shift+Tab'),
  press('Space'),
  press('Enter'),
  ...NAMES.map((name) => click(name, switchNamed(name))),
  ...NAMES.map((name) => click(`the ${name} label`, labelNamed(name))),
  click('Reset', (body) => body.querySelector('button[type="reset"]')),
];

// The reference model, from the WAI-ARIA switch pattern, HTML's rules for labels and forms, and
// the ui-sdk Switch page: Space, a click and a click on its label toggle a switch. Enter never
// toggles it. A read-only switch takes focus and keeps its value. A disabled one takes neither and
// Tab skips it. A form reset returns each switch to its first value. `page` is focus outside
// every control.
type Focus = 'page' | 'Before' | 'Wi-Fi' | 'Bluetooth' | 'Backups' | 'Reset' | 'After';
interface State {
  readonly focus: Focus;
  readonly wifi: boolean;
  readonly bluetooth: boolean;
  readonly backups: boolean;
  readonly alerts: boolean;
}
const TAB_ORDER: readonly Focus[] = ['Before', 'Wi-Fi', 'Bluetooth', 'Backups', 'Reset', 'After'];
const FIRST = { wifi: false, bluetooth: true, backups: true, alerts: false } as const;
const tab = (focus: Focus, by: 1 | -1): Focus => {
  if (focus === 'page') return by === 1 ? TAB_ORDER[0]! : TAB_ORDER.at(-1)!;
  return TAB_ORDER[TAB_ORDER.indexOf(focus) + by] ?? 'page';
};
const TOGGLES = { 'Wi-Fi': 'wifi', Bluetooth: 'bluetooth' } as const;
const toggles = (name: string): name is keyof typeof TOGGLES => name in TOGGLES;

const model: Model<State> = {
  initial: { focus: 'Wi-Fi', ...FIRST },
  next(state, step) {
    if (step === 'press Tab') return { ...state, focus: tab(state.focus, 1) };
    if (step === 'press Shift+Tab') return { ...state, focus: tab(state.focus, -1) };
    if (step === 'press Space' || step === 'press Enter') {
      // Both keys press the focused Reset button.
      if (state.focus === 'Reset') return { ...state, ...FIRST };
      if (step === 'press Space' && toggles(state.focus)) return { ...state, [TOGGLES[state.focus]]: !state[TOGGLES[state.focus]] };
      return state;
    }
    if (step === 'click Reset') return { ...state, ...FIRST, focus: 'Reset' };
    const name = step.replace(/^click (the )?| label$/g, '');
    if (toggles(name)) return { ...state, focus: name, [TOGGLES[name]]: !state[TOGGLES[name]] };
    if (name === 'Backups') return { ...state, focus: 'Backups' };
    // A press on a disabled control, or on its label, lands on the page.
    return { ...state, focus: 'page' };
  },
  view(body) {
    const active = body.ownerDocument.activeElement;
    return {
      focus: !active || active === body ? 'page' : (nameOf(active) as Focus),
      wifi: isOn('Wi-Fi', body),
      bluetooth: isOn('Bluetooth', body),
      backups: isOn('Backups', body),
      alerts: isOn('Alerts', body),
    };
  },
};

const everyPartAgrees: Invariant = {
  name: 'the switch, its thumb and its form input agree on the value',
  check: ({ body }) => {
    for (const element of switches(body)) {
      const on = element.getAttribute('aria-checked') === 'true';
      const says = (part: Element) => (part.hasAttribute('data-checked') ? 'on' : '') + (part.hasAttribute('data-unchecked') ? 'off' : '');
      const expected = on ? 'on' : 'off';
      const thumb = element.querySelector('[data-slot="switch-thumb"]');
      const input = element.nextElementSibling;
      const name = nameOf(element);
      if (says(element) !== expected) return `${name} has aria-checked="${on}" and its data attributes say "${says(element)}"`;
      if (!thumb || says(thumb) !== expected) return `${name} has aria-checked="${on}" and its thumb says "${thumb ? says(thumb) : 'nothing, it is missing'}"`;
      if (!(input instanceof HTMLInputElement) || input.checked !== on) return `${name} has aria-checked="${on}" and its form input is not ${on ? 'checked' : 'unchecked'}`;
    }
    return undefined;
  },
};

const submits = (body: HTMLElement) => Number(body.querySelector('form')?.getAttribute('data-submits'));
const enterSubmits: Invariant<{ submits: number; onSwitch: boolean }> = {
  name: 'Enter on a switch asks its form to submit once, and no other step does',
  before: (body) => ({ submits: submits(body), onSwitch: body.ownerDocument.activeElement?.getAttribute('role') === 'switch' }),
  check: ({ body, step, memo }) => {
    if (!step || !memo) return undefined;
    const asked = submits(body) - memo.submits;
    const expected = step === 'press Enter' && memo.onSwitch ? 1 : 0;
    return asked === expected ? undefined : `${step} asked for ${asked} submits, expected ${expected}`;
  },
};

const exploration = (part: unknown) => ({
  component: 'switch',
  mount: () => mount(fixture, [part], { submits: 0 }),
  // Focus starts on the first switch, as it would for someone who tabbed to it.
  start: [press('Tab'), press('Tab')],
  steps,
  model,
  invariants: [...COMMON, everyPartAgrees, enterSubmits],
});

describe('Switch rules: K4', { timeout: RULE_TIMEOUT_MS }, () => {
  const real = Object.getOwnPropertyDescriptor(HTMLFormElement.prototype, 'requestSubmit');
  beforeAll(() => {
    HTMLFormElement.prototype.requestSubmit = function (this: HTMLFormElement) {
      this.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    };
  });
  afterAll(() => {
    if (real) Object.defineProperty(HTMLFormElement.prototype, 'requestSubmit', real);
  });

  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(exploration(Switch)));
  });

  it('catches a broken read-only switch: a Switch that does not forward `readOnly` to the ui-sdk Switch', async ({ task }) => {
    const Broken = forkPart(Switch, withoutInput(SwitchPrimitive, 'readOnly'));
    catches(task, await explore(exploration(Broken)), /reference model: the model expects \{[^}]*"backups":true[^}]*\}, the page shows \{[^}]*"backups":false/);
  });

  it('catches a broken thumb: a Switch whose thumb is not the ui-sdk SwitchThumb', async ({ task }) => {
    const Broken = forkPart(
      Switch,
      withTemplate((source) => source.replace('uiSwitchThumb', 'data-slot="switch-thumb"')),
    );
    catches(task, await explore(exploration(Broken)), /the switch, its thumb and its form input agree on the value: .* its thumb says ""/);
  });
});
