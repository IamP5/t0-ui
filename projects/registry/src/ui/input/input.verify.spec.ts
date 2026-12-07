// K3 for input. Property: for every combination of type, disabled, readOnly, required and user
// class, the Input renders with the role of its type, its name, data-slot="input", the native and
// data attributes of each state, the classes shadcn's input.tsx gives it, and the user class on
// top. A second product does the same for a field that starts filled.
// Harm when it breaks: a field that looks editable while it is disabled or read-only, a state a
// consumer cannot style, or a field that assistive tech and agents cannot name.
import { Input as InputPrimitive } from '@ui-sdk/angular/input';
import { attrs, forkPart, withHost, withoutInput } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { Input } from './input';

// The classes of shadcn's input.tsx: its own list, then the `.cn-input` rule of style-nova.css.
const SHADCN =
  'w-full min-w-0 outline-none file:inline-flex file:border-0 file:bg-transparent file:text-foreground placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 ' +
  'dark:bg-input/30 border-input focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:aria-invalid:border-destructive/50 disabled:bg-input/50 dark:disabled:bg-input/80 h-8 rounded-lg border bg-transparent px-2.5 py-1 text-base transition-colors file:h-6 file:text-sm file:font-medium focus-visible:ring-3 aria-invalid:ring-3 md:text-sm';
// The house motion tokens, recorded under classDifferences in input.meta.json.
const HOUSE = 'duration-motion-effects ease-motion-effects';
const OWN = `${SHADCN} ${HOUSE}`.split(' ');

// The role each native type implies. A password and a file field have none.
const ROLES = {
  text: 'textbox',
  email: 'textbox',
  tel: 'textbox',
  url: 'textbox',
  search: 'searchbox',
  number: 'spinbutton',
  password: undefined,
  file: undefined,
} as const;
type InputType = keyof typeof ROLES;
const TYPES = Object.keys(ROLES) as InputType[];

const contract = (
  type: InputType | undefined,
  userClass: string | undefined,
  attributes: Readonly<Record<string, string | null>>,
): PartContract => {
  const role = ROLES[type ?? 'text'];
  return {
    part: 'Input',
    selector: '[data-slot="input"]',
    ...(role ? { role, name: 'Amount' } : {}),
    slot: 'input',
    attributes: { type: type ?? null, 'aria-label': 'Amount', ...attributes },
    classes: [...OWN.filter((name) => !(userClass && name === 'px-2.5')), ...(userClass ? [userClass] : [])],
    absent: userClass ? ['px-2.5'] : [],
  };
};

const axes = {
  type: [undefined, ...TYPES],
  disabled: [false, true],
  readOnly: [false, true],
  required: [false, true],
  userClass: [undefined, 'px-9'],
} as const;
type Inputs = Combination<typeof axes>;

const template = ({ type, disabled, readOnly, required, userClass }: Inputs) =>
  `<input t0Input aria-label="Amount" ${attrs({ type, disabled, readOnly, required, class: userClass })} />`;

const parts = ({ type, disabled, readOnly, required, userClass }: Inputs): PartContract[] => [
  contract(type, userClass, {
    disabled: disabled ? '' : null,
    'data-disabled': disabled ? '' : null,
    readonly: readOnly ? '' : null,
    'data-readonly': readOnly ? '' : null,
    required: required ? '' : null,
    'data-required': required ? '' : null,
    'data-filled': null,
  }),
];

// A file field takes no text and a number field drops "Ada", so the filled product leaves both out.
const filledAxes = {
  type: [undefined, ...TYPES.filter((type) => type !== 'file' && type !== 'number')],
  defaultValue: [undefined, 'Ada'],
  disabled: [false, true],
  userClass: [undefined, 'px-9'],
} as const;
type FilledInputs = Combination<typeof filledAxes>;

const filledTemplate = ({ type, defaultValue, disabled, userClass }: FilledInputs) =>
  `<input t0Input aria-label="Amount" ${attrs({ type, defaultValue, disabled, class: userClass })} />`;

const filledParts = ({ type, defaultValue, disabled, userClass }: FilledInputs): PartContract[] => [
  contract(type, userClass, {
    value: defaultValue ?? null,
    'data-filled': defaultValue ? '' : null,
    'data-disabled': disabled ? '' : null,
  }),
];

describe('Input rules', () => {
  it('K3: holds its contract for every combination of type and state', async ({ task }) => {
    holds(task, await checkVariants({ component: 'input', axes, imports: [Input], template, parts }));
  });

  it('K3: holds its contract for every combination of a first value, type and disabled', async ({ task }) => {
    holds(
      task,
      await checkVariants({ component: 'input', axes: filledAxes, imports: [Input], template: filledTemplate, parts: filledParts }),
    );
  });

  it('catches a broken class binding: an Input that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(Input, withHost('[class]', undefined));
    const result = await checkVariants({ component: 'input', axes, imports: [Broken], template, parts });
    catches(task, result, /type=unset, .*lacks the class border-input/);
  });

  it('catches a broken disabled input: an Input that does not forward `disabled` to the ui-sdk Input', async ({ task }) => {
    const Broken = forkPart(Input, withoutInput(InputPrimitive, 'disabled'));
    const result = await checkVariants({ component: 'input', axes, imports: [Broken], template, parts });
    catches(task, result, /disabled=true, .*data-disabled is null, expected ""/);
  });

  it('catches a broken first value: an Input that does not forward `defaultValue` to the ui-sdk Input', async ({ task }) => {
    const Broken = forkPart(Input, withoutInput(InputPrimitive, 'defaultValue'));
    const result = await checkVariants({
      component: 'input',
      axes: filledAxes,
      imports: [Broken],
      template: filledTemplate,
      parts: filledParts,
    });
    catches(task, result, /defaultValue=Ada, .*data-filled is null, expected ""/);
  });
});
