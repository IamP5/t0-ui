// K3 and K4 for password-field.
//
// K3 property: for every combination of value, shown or hidden, disabled, read-only and required on
// the root, of a user class on each part, and of a valid and an invalid field around it, each part
// renders with its name, data-slot and state attributes, the control is a password input exactly
// while the password is hidden, and the button shows one eye that says so. Harm: a password on the
// screen that the button says is hidden, or a button nobody can name.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model, and the invariants hold in each. Harm: a button the keyboard does not reach or
// press, or a press that loses what was typed.
// K4 scope: an uncontrolled field with a made-up value between two buttons, in jsdom. Not covered:
// form submission and reset, Signal Forms, a disabled and a read-only field (see
// password-field.spec.ts), and the caret after a press and the fade of the eyes
// (verification/motion/password-field.test.ts, in a browser).
import {
  PasswordInput as PasswordInputPrimitive,
  PasswordInputToggle as PasswordInputTogglePrimitive,
} from '@ui-sdk/angular/password-input';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { click, explore, press, type Model } from '../../../testing/explore';
import { COMMON, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withTemplate, withoutInput } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { scaled } from '../../../testing/timeouts';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { PasswordInput, PasswordInputControl, PasswordInputToggle } from './password-field';

const imports = [PasswordInput, PasswordInputControl, PasswordInputToggle];

// ---- K3 ----------------------------------------------------------------------------------

const ROOT = 'group/input-group relative flex h-8 w-full min-w-0 items-center rounded-lg border border-input dark:bg-input/30'.split(' ');
const CONTROL = 'h-8 min-w-0 flex-1 border-0 bg-transparent px-2.5 not-last:pe-1.5 shadow-none ring-0 [&::-ms-reveal]:hidden'.split(' ');
const TOGGLE = 'motion-press size-6 shrink-0 p-0 last:me-1 hover:bg-muted data-disabled:opacity-50'.split(' ');
const flag = (on: boolean) => (on ? '' : null);

const stateAxes = {
  defaultValue: [undefined, 'made-up'],
  defaultVisible: [false, true],
  disabled: [false, true],
  readOnly: [false, true],
  required: [false, true],
} as const;
type StateInputs = Combination<typeof stateAxes>;
const stateRule = {
  component: 'password-field',
  axes: stateAxes,
  template: (inputs: StateInputs) =>
    `<div t0PasswordInput name="password" ${attrs(inputs)}>
      <input t0PasswordInputControl aria-label="Password" />
      <button t0PasswordInputToggle></button>
    </div>`,
  parts: ({ defaultValue, defaultVisible, disabled, readOnly, required }: StateInputs): PartContract[] => {
    const states = {
      'data-filled': flag(defaultValue !== undefined),
      'data-visible': flag(defaultVisible),
      'data-disabled': flag(disabled),
      'data-readonly': flag(readOnly),
      'data-required': flag(required),
    };
    return [
      { part: 'PasswordInput', selector: '[data-slot="password-input"]', slot: 'password-input', attributes: states, classes: ROOT },
      {
        part: 'PasswordInputControl',
        selector: 'input[aria-label="Password"]',
        slot: 'password-input-control',
        attributes: {
          ...states,
          type: defaultVisible ? 'text' : 'password',
          name: 'password',
          autocomplete: 'current-password',
          disabled: flag(disabled),
          readonly: flag(readOnly),
          required: flag(required),
          'aria-invalid': null,
        },
        classes: CONTROL,
      },
      {
        part: 'PasswordInputToggle',
        selector: '[data-slot="password-input-toggle"]',
        role: 'button',
        name: 'Show password',
        attributes: { ...states, type: 'button', 'aria-pressed': String(defaultVisible), disabled: flag(disabled) },
        classes: TOGGLE,
      },
      { part: 'the eye', selector: '.motion-swap > svg[lucideEye]', attributes: { 'data-swap': defaultVisible ? 'out' : null, 'aria-hidden': 'true' } },
      { part: 'the eye with a line', selector: '.motion-swap > svg[lucideEyeOff]', attributes: { 'data-swap': defaultVisible ? null : 'out', 'aria-hidden': 'true' } },
    ];
  },
};

const lookAxes = {
  rootClass: [undefined, 'h-12 rounded-full'],
  controlClass: [undefined, 'px-6'],
  toggleClass: [undefined, 'size-8'],
} as const;
type LookInputs = Combination<typeof lookAxes>;
const lookRule = {
  component: 'password-field',
  axes: lookAxes,
  imports,
  template: ({ rootClass, controlClass, toggleClass }: LookInputs) =>
    `<div t0PasswordInput ${attrs({ class: rootClass })}>
      <input t0PasswordInputControl aria-label="Password" ${attrs({ class: controlClass })} />
      <button t0PasswordInputToggle ${attrs({ class: toggleClass })}></button>
    </div>`,
  parts: ({ rootClass, controlClass, toggleClass }: LookInputs): PartContract[] => [
    {
      part: 'PasswordInput',
      selector: '[data-slot="password-input"]',
      classes: (rootClass ?? 'h-8 rounded-lg').split(' '),
      absent: rootClass ? ['h-8', 'rounded-lg'] : [],
    },
    {
      part: 'PasswordInputControl',
      selector: '[data-slot="password-input-control"]',
      classes: [controlClass ?? 'px-2.5'],
      absent: controlClass ? ['px-2.5'] : [],
    },
    {
      part: 'PasswordInputToggle',
      selector: '[data-slot="password-input-toggle"]',
      classes: [toggleClass ?? 'size-6'],
      absent: toggleClass ? ['size-6'] : [],
    },
  ],
};

const fieldAxes = { invalid: [false, true] } as const;
const fieldRule = {
  component: 'password-field',
  axes: fieldAxes,
  imports: [...imports, Field, FieldLabel],
  template: ({ invalid }: Combination<typeof fieldAxes>) =>
    `<div t0Field ${attrs({ invalid })}><label t0FieldLabel>Secret</label>
      <div t0PasswordInput defaultVisible><input t0PasswordInputControl /></div>
    </div>`,
  parts: ({ invalid }: Combination<typeof fieldAxes>): PartContract[] => [
    {
      part: 'PasswordInputControl',
      selector: '[data-slot="password-input-control"]',
      role: 'textbox',
      name: 'Secret',
      attributes: { 'aria-invalid': invalid ? 'true' : null },
    },
  ],
};

describe('PasswordInput rules: K3', () => {
  it('K3: every part holds its contract for every combination of value and state inputs', async ({ task }) => {
    holds(task, await checkVariants({ ...stateRule, imports }));
  });

  it('K3: a user class wins on each part', async ({ task }) => {
    holds(task, await checkVariants(lookRule));
  });

  it('K3: the control is named by its field and reads as invalid inside an invalid one', async ({ task }) => {
    holds(task, await checkVariants(fieldRule));
  });

  it('catches a broken read-only input: a PasswordInput that does not forward `readOnly`', async ({ task }) => {
    const Broken = forkPart(PasswordInput, withoutInput(PasswordInputPrimitive, 'readOnly'));
    const result = await checkVariants({ ...stateRule, imports: swap(imports, PasswordInput, Broken) });
    catches(task, result, /readOnly=true, .*data-readonly is null, expected ""/);
  });

  it('catches a broken name: a PasswordInputToggle with no `aria-label`', async ({ task }) => {
    const Broken = forkPart(PasswordInputToggle, withHost('aria-label', undefined));
    const result = await checkVariants({ ...stateRule, imports: swap(imports, PasswordInputToggle, Broken) });
    catches(task, result, /PasswordInputToggle .*Show password/);
  });

  it('catches a broken icon: a PasswordInputToggle that shows the same eye in both states', async ({ task }) => {
    const Broken = forkPart(
      PasswordInputToggle,
      withTemplate((template) => template.replace("state().visible ? 'out' : null", 'null')),
    );
    const result = await checkVariants({ ...stateRule, imports: swap(imports, PasswordInputToggle, Broken) });
    catches(task, result, /the eye .*data-swap is null, expected "out"/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const VALUE = 'made-up';
const fixture = `
  <button>Before</button>
  <div t0PasswordInput defaultValue="${VALUE}">
    <input t0PasswordInputControl aria-label="Password" />
    <button t0PasswordInputToggle></button>
  </div>
  <button>After</button>`;

const part = (name: string) => (body: HTMLElement) => body.querySelector(`[data-slot="password-input-${name}"]`);

// The reference model, from the WAI-ARIA toggle button pattern and ui-sdk's password input page. The
// control and the button are a tab stop each. Space, Enter and a click on the button turn the
// password over. A click gives the control focus, and a key leaves focus on the button. Nothing
// changes the value.
type Focus = 'page' | 'Before' | 'Password' | 'Show password' | 'After';
interface State {
  readonly value: string;
  readonly visible: boolean;
  readonly focus: Focus;
}
const ORDER: readonly Focus[] = ['page', 'Before', 'Password', 'Show password', 'After'];
const tab = (focus: Focus, by: 1 | -1): Focus => ORDER[(ORDER.indexOf(focus) + by + ORDER.length) % ORDER.length]!;

const model: Model<State> = {
  initial: { value: VALUE, visible: false, focus: 'Before' },
  next(state, step) {
    if (step === 'press Tab') return { ...state, focus: tab(state.focus, 1) };
    if (step === 'press Shift+Tab') return { ...state, focus: tab(state.focus, -1) };
    if (step === 'click Show password') return { ...state, visible: !state.visible, focus: 'Password' };
    if (step === 'click Password') return { ...state, focus: 'Password' };
    return state.focus === 'Show password' ? { ...state, visible: !state.visible } : state;
  },
  view: (body) => {
    const active = body.ownerDocument.activeElement;
    const focus = !active || active === body ? 'page' : (active.getAttribute('aria-label') ?? active.textContent!.trim());
    const control = part('control')(body) as HTMLInputElement;
    return { value: control.value, visible: control.type === 'text', focus: focus as Focus };
  },
};

const buttonSaysWhatIsShown: Invariant = {
  name: 'the button is pressed, and draws the eye with a line, exactly while the password is shown',
  check: ({ body }) => {
    const visible = (part('control')(body) as HTMLInputElement).type === 'text';
    const toggle = part('toggle')(body)!;
    const pressed = toggle.getAttribute('aria-pressed');
    if (pressed !== String(visible)) return `aria-pressed is ${pressed} while the password is ${visible ? 'shown' : 'hidden'}`;
    const shown = [...toggle.querySelectorAll('svg:not([data-swap="out"])')];
    if (shown.length !== 1 || shown[0]!.hasAttribute('lucideEyeOff') !== visible) return `${shown.length} eyes are drawn, or the wrong one`;
    return undefined;
  },
};

const exploration = (parts: readonly unknown[]) => ({
  component: 'password-field',
  mount: () => mount(fixture, parts),
  start: [press('Tab')],
  steps: [
    ...['Tab', 'Shift+Tab'].map(press),
    // In the control these two type a character or submit a form.
    ...['Space', 'Enter'].map((key) => ({ ...press(key), enabled: (body: HTMLElement) => body.ownerDocument.activeElement !== part('control')(body) })),
    click('Password', part('control')),
    click('Show password', part('toggle')),
  ],
  model,
  invariants: [...COMMON, buttonSaysWhatIsShown],
});

describe('PasswordInput rules: K4', { timeout: scaled(60_000) }, () => {
  it('K4: every reachable state agrees with the model, and the button says what is shown', async ({ task }) => {
    holds(task, await explore(exploration(imports)));
  });

  it('catches a broken button: a PasswordInputToggle that does not host the ui-sdk one', async ({ task }) => {
    const Broken = forkPart(PasswordInputToggle, (config) => ({
      ...config,
      host: { ...config.host, 'data-slot': 'password-input-toggle', type: 'button', 'aria-pressed': 'false' },
      template: '<svg></svg>',
      hostDirectives: [],
      providers: [{ provide: PasswordInputTogglePrimitive, useValue: {} }],
    }));
    const result = await explore(exploration(swap(imports, PasswordInputToggle, Broken)));
    catches(task, result, /reference model: the model expects \{[^}]*"visible":true/);
  });
});
