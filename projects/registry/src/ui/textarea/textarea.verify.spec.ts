// K3 for textarea. Property: for every combination of disabled, readOnly, required, autoResize
// and user class, the Textarea renders as a textbox with its name, data-slot="textarea", the
// native and data attributes of each state, the classes shadcn's textarea.tsx gives it, and the
// user class on top. A second product does the same for a field that starts filled.
// Harm when it breaks: a field that looks editable while it is disabled or read-only, a state a
// consumer cannot style, or a field that assistive tech and agents cannot name.
import { Textarea as TextareaPrimitive } from '@ui-sdk/angular/textarea';
import { attrs, forkPart, withHost, withoutInput } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { Textarea } from './textarea';

// The classes of shadcn's textarea.tsx: its own list, then the `.cn-textarea` rule of style-nova.css.
const SHADCN =
  'flex field-sizing-content min-h-16 w-full outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50 ' +
  'border-input dark:bg-input/30 focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:aria-invalid:border-destructive/50 disabled:bg-input/50 dark:disabled:bg-input/80 rounded-lg border bg-transparent px-2.5 py-2 text-base transition-colors focus-visible:ring-3 aria-invalid:ring-3 md:text-sm';
// The house motion tokens, recorded under classDifferences in textarea.meta.json.
const HOUSE = 'duration-motion-effects ease-motion-effects';
const OWN = `${SHADCN} ${HOUSE}`.split(' ');

const contract = (
  userClass: string | undefined,
  attributes: Readonly<Record<string, string | null>>,
): PartContract => ({
  part: 'Textarea',
  selector: '[data-slot="textarea"]',
  role: 'textbox',
  name: 'Message',
  slot: 'textarea',
  attributes: { 'aria-label': 'Message', ...attributes },
  classes: [...OWN.filter((name) => !(userClass && name === 'min-h-16')), ...(userClass ? [userClass] : [])],
  absent: userClass ? ['min-h-16'] : [],
});

const axes = {
  disabled: [false, true],
  readOnly: [false, true],
  required: [false, true],
  autoResize: [undefined, false, true],
  userClass: [undefined, 'min-h-32'],
} as const;
type Inputs = Combination<typeof axes>;

const template = ({ disabled, readOnly, required, autoResize, userClass }: Inputs) =>
  `<textarea t0Textarea aria-label="Message" ${attrs({ disabled, readOnly, required, autoResize, class: userClass })}></textarea>`;

const parts = ({ disabled, readOnly, required, autoResize, userClass }: Inputs): PartContract[] => [
  contract(userClass, {
    disabled: disabled ? '' : null,
    'data-disabled': disabled ? '' : null,
    readonly: readOnly ? '' : null,
    'data-readonly': readOnly ? '' : null,
    required: required ? '' : null,
    'data-required': required ? '' : null,
    'data-filled': null,
    // ui-sdk's only mark of autoResize on a first render: the inline field-sizing it sets.
    style: autoResize ? 'field-sizing: content;' : null,
  }),
];

const filledAxes = {
  defaultValue: [undefined, 'Hello'],
  disabled: [false, true],
  readOnly: [false, true],
  userClass: [undefined, 'min-h-32'],
} as const;
type FilledInputs = Combination<typeof filledAxes>;

const filledTemplate = ({ defaultValue, disabled, readOnly, userClass }: FilledInputs) =>
  `<textarea t0Textarea aria-label="Message" ${attrs({ defaultValue, disabled, readOnly, class: userClass })}></textarea>`;

const filledParts = ({ defaultValue, disabled, readOnly, userClass }: FilledInputs): PartContract[] => [
  contract(userClass, {
    'data-filled': defaultValue ? '' : null,
    'data-disabled': disabled ? '' : null,
    'data-readonly': readOnly ? '' : null,
  }),
];

describe('Textarea rules', () => {
  it('K3: holds its contract for every combination of state, auto resize and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'textarea', axes, imports: [Textarea], template, parts }));
  });

  it('K3: holds its contract for every combination of a first value, disabled and read-only', async ({ task }) => {
    holds(
      task,
      await checkVariants({
        component: 'textarea',
        axes: filledAxes,
        imports: [Textarea],
        template: filledTemplate,
        parts: filledParts,
      }),
    );
  });

  it('catches a broken class binding: a Textarea that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(Textarea, withHost('[class]', undefined));
    const result = await checkVariants({ component: 'textarea', axes, imports: [Broken], template, parts });
    catches(task, result, /disabled=false, .*lacks the class border-input/);
  });

  it('catches a broken disabled input: a Textarea that does not forward `disabled` to the ui-sdk Textarea', async ({ task }) => {
    const Broken = forkPart(Textarea, withoutInput(TextareaPrimitive, 'disabled'));
    const result = await checkVariants({ component: 'textarea', axes, imports: [Broken], template, parts });
    catches(task, result, /disabled=true, .*data-disabled is null, expected ""/);
  });

  it('catches a broken auto resize: a Textarea that does not forward `autoResize` to the ui-sdk Textarea', async ({ task }) => {
    const Broken = forkPart(Textarea, withoutInput(TextareaPrimitive, 'autoResize'));
    const result = await checkVariants({ component: 'textarea', axes, imports: [Broken], template, parts });
    catches(task, result, /autoResize=true, .*style is null, expected "field-sizing: content;"/);
  });

  it('catches a broken first value: a Textarea that does not forward `defaultValue` to the ui-sdk Textarea', async ({ task }) => {
    const Broken = forkPart(Textarea, withoutInput(TextareaPrimitive, 'defaultValue'));
    const result = await checkVariants({
      component: 'textarea',
      axes: filledAxes,
      imports: [Broken],
      template: filledTemplate,
      parts: filledParts,
    });
    catches(task, result, /defaultValue=Hello, .*data-filled is null, expected ""/);
  });
});
