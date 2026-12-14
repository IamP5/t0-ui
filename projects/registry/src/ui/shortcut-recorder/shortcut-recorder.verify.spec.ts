// K3 and K4 for shortcut-recorder.
//
// K3 property: for every combination of value, disabled and user class, each part renders with its
// role, name, data-slot, the state attributes of that combination and every class of the nova style.
// Harm: a button that does not say which keys it holds.
//
// K4 property: from the first render, every state the steps below can reach agrees with the reference
// model, and the invariants hold in each. Harm: a recorder that keeps Tab and so traps a keyboard, one
// that still records after focus left it, or a key that changes the shortcut while nothing records.
// K4 scope: one recorder between two buttons, in jsdom, on a platform whose main modifier is Control.
// Not covered: keys that stay down, what is read aloud and refused changes (see
// shortcut-recorder.spec.ts), and a window that goes behind another (see
// verification/motion/shortcut-recorder.test.ts).
import { override } from '@/lib/utils';
import { removeAnnouncers } from '../../../testing/announcers';
import { click, explore, press, type Model, type Step } from '../../../testing/explore';
import { COMMON } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withTemplate } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { scaled } from '../../../testing/timeouts';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { ShortcutRecorder, ShortcutRecorderKeys } from './shortcut-recorder';

const imports = [ShortcutRecorder, ShortcutRecorderKeys];
afterEach(() => removeAnnouncers());

// ---- K3 ----------------------------------------------------------------------------------

const ROOT =
  'dark:bg-input/30 border-input focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:aria-invalid:border-destructive/50 h-8 rounded-lg border bg-transparent px-2.5 py-1 text-base transition-colors focus-visible:ring-3 aria-invalid:ring-3 md:text-sm not-aria-invalid:data-recording:border-ring not-aria-invalid:data-recording:ring-3 not-aria-invalid:data-recording:ring-ring/50 flex w-full min-w-0 items-center gap-2 text-start duration-motion-effects ease-motion-effects outline-none select-none data-disabled:pointer-events-none data-disabled:opacity-50';
const KEYS = 'text-muted-foreground flex min-w-0 flex-1 items-center';
const flag = (on: boolean) => (on ? '' : null);

const axes = {
  defaultValue: [undefined, 'mod+shift+k', 'f5'],
  disabled: [false, true],
  rootClass: [undefined, 'w-40 px-6'],
  keysClass: [undefined, 'flex-none justify-end'],
} as const;
type Inputs = Combination<typeof axes>;
const NAMES = { none: 'Record a shortcut', 'mod+shift+k': 'Control Shift K', f5: 'F5' };
const template = ({ defaultValue, disabled, rootClass, keysClass }: Inputs) =>
  `<button t0ShortcutRecorder aria-label="Search" ${attrs({ defaultValue, disabled, class: rootClass })}><span t0ShortcutRecorderKeys ${attrs({ class: keysClass })}></span></button>`;
const parts = ({ defaultValue, disabled, rootClass, keysClass }: Inputs): PartContract[] => [
  {
    part: 'ShortcutRecorder',
    selector: '[t0ShortcutRecorder]',
    role: 'button',
    name: `Search ${NAMES[defaultValue ?? 'none']}`,
    slot: 'shortcut-recorder',
    attributes: { type: 'button', disabled: flag(disabled), 'data-disabled': flag(disabled), 'data-filled': flag(!!defaultValue), 'data-recording': null },
    classes: override(ROOT, rootClass).split(' '),
    absent: rootClass ? ['w-full', 'px-2.5'] : [],
  },
  {
    part: 'ShortcutRecorderKeys',
    selector: '[t0ShortcutRecorderKeys]',
    slot: 'shortcut-recorder-keys',
    classes: override(KEYS, keysClass).split(' '),
    absent: keysClass ? ['flex-1'] : [],
  },
  {
    part: 'ShortcutRecorderKeys view',
    selector: '[t0ShortcutRecorderKeys] > :last-child',
    attributes: { 'aria-hidden': 'true', 'data-slot': defaultValue ? 'kbd-group' : null, dir: defaultValue ? 'ltr' : null },
  },
];
const rule = { component: 'shortcut-recorder', axes, template, parts };

describe('ShortcutRecorder rules: K3', () => {
  it('K3: every part holds its contract for every combination of value, disabled and user class', async ({ task }) => {
    holds(task, await checkVariants({ ...rule, imports }));
  });

  it('catches a broken name: a ShortcutRecorderKeys that does not say its keys', async ({ task }) => {
    const Broken = forkPart(ShortcutRecorderKeys, withTemplate((template) => template!.replace('{{ name() }}', '')));
    const result = await checkVariants({ ...rule, imports: swap(imports, ShortcutRecorderKeys, Broken) });
    catches(task, result, /ShortcutRecorder \[.*Search/);
  });

  it('catches a broken class binding: a ShortcutRecorder that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(ShortcutRecorder, withHost('[class]', undefined));
    const result = await checkVariants({ ...rule, imports: swap(imports, ShortcutRecorder, Broken) });
    catches(task, result, /ShortcutRecorder \[.*lacks the class/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const fixture = `
  <button>Before</button>
  <button t0ShortcutRecorder aria-label="Search"><span t0ShortcutRecorderKeys></span></button>
  <button>After</button>`;

type Focus = 'page' | 'Before' | 'recorder' | 'After';
interface State {
  /** The keys of the shortcut as the name of the button says them, or `''`. */
  readonly value: string;
  /** The text it shows in place of keys. */
  readonly text: string;
  readonly recording: boolean;
  readonly focus: Focus;
}

const recorderOf = (body: HTMLElement) => body.querySelector('[t0ShortcutRecorder]')!;
const button = (name: string) => (body: HTMLElement) => [...body.querySelectorAll('button')].find(({ textContent }) => textContent === name) ?? null;
const chord: Step = { name: 'press Control+K', run: (user) => user.keyboard('{Control>}k{/Control}') };
const steps: readonly Step[] = [
  press('Tab'),
  press('Shift+Tab'),
  press('Enter'),
  press('Space'),
  press('Escape'),
  press('Backspace'),
  press('k'),
  chord,
  click('the recorder', recorderOf),
  click('After', button('After')),
];

// The reference model. A press starts and cancels. While it records, a key with a modifier sets the
// shortcut, one without asks for a modifier, Escape cancels and Backspace clears. Focus that goes
// away ends it, and Tab takes focus away.
const EMPTY = 'Record a shortcut';
const at = (state: State, change: Partial<State>): State => {
  const { value, focus, recording } = { ...state, ...change };
  return { value, text: change.text ?? (value ? '' : EMPTY), recording, focus };
};
const ended = (state: State, change: Partial<State> = {}) => at(state, { recording: false, ...change });
const model: Model<State> = {
  initial: { value: '', text: EMPTY, recording: false, focus: 'Before' },
  next(state, step) {
    const pressed = () => (state.recording ? ended(state, { focus: 'recorder' }) : at(state, { recording: true, text: 'Press the keys', focus: 'recorder' }));
    if (step === 'press Tab' || step === 'press Shift+Tab') {
      const order: Focus[] = ['Before', 'recorder', 'After'];
      const by = step === 'press Tab' ? 1 : -1;
      if (state.focus === 'page') return { ...state, focus: by === 1 ? 'Before' : 'After' };
      return ended(state, { focus: order[order.indexOf(state.focus) + by] ?? 'page' });
    }
    if (step === 'click After') return ended(state, { focus: 'After' });
    if (step === 'click the recorder') return pressed();
    if (state.focus !== 'recorder') return state;
    if (step === 'press Backspace') return ended(state, { value: '' });
    if (step === 'press Escape') return ended(state);
    if (!state.recording) return step === 'press Enter' || step === 'press Space' ? pressed() : state;
    if (step === 'press Control+K') return ended(state, { value: 'Control K' });
    return at(state, { text: 'Add a modifier key' });
  },
  view: (body) => {
    const active = body.ownerDocument.activeElement;
    const [name, view] = recorderOf(body).querySelector('[t0ShortcutRecorderKeys]')!.children;
    return {
      value: name!.textContent === EMPTY ? '' : name!.textContent!,
      text: view!.matches('kbd') ? '' : view!.textContent!,
      recording: recorderOf(body).hasAttribute('data-recording'),
      focus: active === recorderOf(body) ? 'recorder' : active === body ? 'page' : (active!.textContent as Focus),
    };
  },
};

const exploration = (parts: readonly unknown[]) => ({
  component: 'shortcut-recorder',
  mount: () => mount(fixture, parts),
  start: [press('Tab')],
  steps,
  model,
  invariants: COMMON,
});

describe('ShortcutRecorder rules: K4', { timeout: scaled(60_000) }, () => {
  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(exploration(imports)));
  });

  it('catches a broken way out: a ShortcutRecorder that keeps Tab', async ({ task }) => {
    const Broken = forkPart(ShortcutRecorder, withHost('(keydown)', '$event.preventDefault()'));
    catches(task, await explore(exploration(swap(imports, ShortcutRecorder, Broken))), /focus/);
  });
});
