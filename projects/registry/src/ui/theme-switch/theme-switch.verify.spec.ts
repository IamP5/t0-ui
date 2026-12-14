// K3 and K4 for theme-switch.
//
// K3 property: for every combination of mode, variant, size, disabled state and user class, the
// switch is a button named "Dark mode" whose aria-pressed says whether the mode is dark, with the
// classes of that button variant and size. It shows the sun in light mode and the moon in dark
// mode, and the other one is out and turned away.
// Harm when it breaks: a switch that says the page is dark while it is light, both icons at once,
// or a variant that draws as another.
//
// K4 property: from the first render, every state the steps below reach agrees with the model, and
// the invariants hold in each. Harm: a key that does not switch the theme, a disabled switch that
// does, or a press that submits the form around it.
// K4 scope: jsdom, which has no view transitions, so a change is written at once. The circle, where
// it opens from and the picture of the new theme are in verification/motion/theme-switch.test.ts.
//
// K1 does not apply: the switch draws no text, and takes its colors from the variants of Button.
import { buttonVariants, type ButtonVariant } from '@/components/ui/button/button';
import { override } from '@/lib/utils';
import { click, explore, press, type Model } from '../../../testing/explore';
import { COMMON, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, withHost, withTemplate } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { scaled } from '../../../testing/timeouts';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { ThemeSwitch, type ThemeMode, type ThemeSwitchSize } from './theme-switch';

// A K3 test renders 420 switches, and a K4 test mounts the form once per state and step.
const RULE_TIMEOUT_MS = scaled(60_000);

// ---- K3 ----------------------------------------------------------------------------------

const axes = {
  mode: allOf<ThemeMode>()(['light', 'dark']),
  variant: [undefined, ...allOf<ButtonVariant>()(['default', 'secondary', 'outline', 'ghost', 'destructive', 'link'])],
  size: [undefined, ...allOf<ThemeSwitchSize>()(['icon', 'icon-xs', 'icon-sm', 'icon-lg'])],
  state: ['enabled', 'disabled', 'focusable'],
  userClass: [undefined, 'rounded-full'],
} as const;
type Inputs = Combination<typeof axes>;

const template = ({ mode, variant, size, state, userClass }: Inputs) =>
  `<button t0ThemeSwitch ${attrs({ mode, variant, size, disabled: state !== 'enabled', focusableWhenDisabled: state === 'focusable', class: userClass })}></button>`;

const parts = ({ mode, variant = 'outline', size = 'icon', state, userClass }: Inputs): PartContract[] => [
  {
    part: 'ThemeSwitch',
    selector: 'button[t0ThemeSwitch]',
    role: 'button',
    name: 'Dark mode',
    slot: 'toggle',
    attributes: {
      type: 'button',
      'aria-pressed': String(mode === 'dark'),
      'data-pressed': mode === 'dark' ? '' : null,
      'data-mode': mode,
      'data-instant': null,
      'data-variant': variant,
      'data-size': size,
      'data-disabled': state === 'enabled' ? null : '',
      disabled: state === 'disabled' ? '' : null,
      'aria-disabled': state === 'focusable' ? 'true' : null,
    },
    classes: override(buttonVariants({ variant, size }), userClass).split(' '),
  },
  // Direct children, because motion-swap fades its children and nothing deeper.
  { part: 'ThemeSwitch', selector: 'button > .motion-swap', attributes: { 'aria-hidden': 'true' } },
  {
    part: 'ThemeSwitch',
    selector: '.motion-swap > :has(circle)',
    attributes: { 'data-swap': mode === 'light' ? null : 'out' },
  },
  {
    part: 'ThemeSwitch',
    selector: '.motion-swap > :not(:has(circle))',
    attributes: { 'data-swap': mode === 'dark' ? null : 'out' },
  },
  {
    part: 'ThemeSwitch',
    selector: '.motion-swap > * > svg:has(circle)',
    attributes: { fill: 'none', stroke: 'currentColor' },
    classes: ['motion-morph', 'group-data-pressed/button:rotate-90'],
  },
  {
    part: 'ThemeSwitch',
    selector: '.motion-swap > * > svg:not(:has(circle))',
    attributes: { fill: 'none', stroke: 'currentColor' },
    classes: ['motion-morph', 'group-not-data-pressed/button:-rotate-90'],
  },
];
const check = (part: unknown) => checkVariants({ component: 'theme-switch', axes, imports: [part], template, parts });

describe('ThemeSwitch rules: K3', { timeout: RULE_TIMEOUT_MS }, () => {
  it('K3: holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await check(ThemeSwitch));
  });

  it('catches a broken switch: one that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(ThemeSwitch, withHost('[class]', undefined));
    catches(task, await check(Broken), /variant=ghost, .*lacks the class hover:bg-muted/);
  });

  it('catches a broken switch: one that shows the sun in both modes', async ({ task }) => {
    const Broken = forkPart(ThemeSwitch, withTemplate((template) => template.replace(`mode() === 'dark' ? 'out' : null`, 'null')));
    catches(task, await check(Broken), /mode=dark, .*data-swap is null, expected "out"/);
  });

  it('catches a broken switch: one with no name', async ({ task }) => {
    const Broken = forkPart(ThemeSwitch, withHost('aria-label', undefined));
    catches(task, await check(Broken), /ThemeSwitch \[mode=dark, .*its accessible name is not Dark mode/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const fixture = `
  <button type="button">Before</button>
  <form [attr.data-submits]="submits" (submit)="$event.preventDefault(); submits = submits + 1">
    <button t0ThemeSwitch [(mode)]="page" aria-label="Page"></button>
    <button t0ThemeSwitch [(mode)]="locked" disabled aria-label="Locked"></button>
    <button t0ThemeSwitch [(mode)]="managed" disabled focusableWhenDisabled aria-label="Managed"></button>
  </form>
  <button type="button">After</button>`;

const nameOf = (element: Element) => element.getAttribute('aria-label') ?? element.textContent?.trim() ?? '';
const switches = (body: HTMLElement) => [...body.querySelectorAll('button[t0ThemeSwitch]')];
const named = (name: string) => (body: HTMLElement) => switches(body).find((element) => nameOf(element) === name);

type Focus = 'body' | 'Before' | 'Page' | 'Managed' | 'After';
interface State {
  readonly focus: Focus;
  readonly page: ThemeMode;
  readonly locked: ThemeMode;
  readonly managed: ThemeMode;
}
const TAB_ORDER: readonly Focus[] = ['Before', 'Page', 'Managed', 'After'];
const tab = (focus: Focus, by: 1 | -1): Focus => {
  if (focus === 'body') return by === 1 ? TAB_ORDER[0]! : TAB_ORDER.at(-1)!;
  return TAB_ORDER[TAB_ORDER.indexOf(focus) + by] ?? 'body';
};
const other = (mode: ThemeMode): ThemeMode => (mode === 'dark' ? 'light' : 'dark');
const modeOf = (name: string, body: HTMLElement): ThemeMode => (named(name)(body)?.getAttribute('aria-pressed') === 'true' ? 'dark' : 'light');

// From the toggle button of the WAI-ARIA button pattern: Space, Enter and a click ask for the other
// mode. A disabled switch ignores them and takes no focus, unless it stays focusable.
const model: Model<State> = {
  initial: { focus: 'Page', page: 'light', locked: 'light', managed: 'dark' },
  next(state, step) {
    if (step === 'press Tab') return { ...state, focus: tab(state.focus, 1) };
    if (step === 'press Shift+Tab') return { ...state, focus: tab(state.focus, -1) };
    if (step === 'press Space' || step === 'press Enter') return state.focus === 'Page' ? { ...state, page: other(state.page) } : state;
    if (step === 'click Page') return { ...state, focus: 'Page', page: other(state.page) };
    return { ...state, focus: step === 'click Managed' ? 'Managed' : 'body' };
  },
  view(body) {
    const active = body.ownerDocument.activeElement;
    return {
      focus: !active || active === body ? 'body' : (nameOf(active) as Focus),
      page: modeOf('Page', body),
      locked: modeOf('Locked', body),
      managed: modeOf('Managed', body),
    };
  },
};

const oneIcon: Invariant = {
  name: 'each switch shows one icon, the one of its mode',
  check: ({ body }) => {
    for (const element of switches(body)) {
      const shown = [...element.querySelectorAll('.motion-swap > :not([data-swap="out"])')];
      const mode = shown.length === 1 && (shown[0]!.querySelector('circle') ? 'light' : 'dark');
      if (mode !== element.getAttribute('data-mode')) return `${nameOf(element)} is ${element.getAttribute('data-mode')} and shows ${mode || shown.length}`;
    }
    return undefined;
  },
};
const neverSubmits: Invariant = {
  name: 'no key or click on a switch submits the form around it',
  check: ({ body, step }) => (body.querySelector('form')?.getAttribute('data-submits') === '0' ? undefined : `${step} submitted the form`),
};

const exploration = (part: unknown) => ({
  component: 'theme-switch',
  mount: () => mount(fixture, [part], { submits: 0, page: 'light', locked: 'light', managed: 'dark' }),
  start: [press('Tab'), press('Tab')],
  steps: [
    press('Tab'),
    press('Shift+Tab'),
    press('Space'),
    press('Enter'),
    ...['Page', 'Locked', 'Managed'].map((name) => click(name, named(name))),
  ],
  model,
  invariants: [...COMMON, oneIcon, neverSubmits],
});

describe('ThemeSwitch rules: K4', { timeout: RULE_TIMEOUT_MS }, () => {
  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(exploration(ThemeSwitch)));
  });

  it('catches a broken icon: one that stays the sun in dark mode', async ({ task }) => {
    const Broken = forkPart(
      ThemeSwitch,
      withTemplate((template) => template.replace(`mode() === 'dark' ? 'out' : null`, 'null').replace(`mode() === 'dark' ? null : 'out'`, `'out'`)),
    );
    catches(task, await explore(exploration(Broken)), /Managed is dark and shows light/);
  });
});
