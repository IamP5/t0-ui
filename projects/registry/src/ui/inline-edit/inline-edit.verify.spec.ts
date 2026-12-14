// K3 and K4 for inline-edit.
//
// K3 property: for every combination of value, editing, disabled, read-only, placeholder, variant, size and user
// class, each part renders with its role, name, data-slot, the state attributes of that combination
// and every class of the nova style. The text is inert exactly while somebody is editing, and the
// field and the two buttons exactly while nobody is. Harm: a field a keyboard reaches behind the
// text, a disabled text that looks as if it could be pressed, or a placeholder that reads as a value.
//
// K4 property: from the first render, every state the steps below can reach agrees with the reference
// model, and the invariants hold in each. Harm: an edit that Escape saves, a text that is lost when
// focus leaves, or focus that falls to the page when a part goes out.
// K4 scope: one edit that saves when focus leaves beside one that does not, each with both buttons,
// between two buttons, in jsdom. Typing is one step that replaces the draft. Not covered: refused
// values, forms, Field and the methods (see inline-edit.spec.ts), and the real `inert` and the
// transitions (see verification/motion/inline-edit.test.ts).
import { Field, FieldLabel } from '@/components/ui/field/field';
import { ButtonStyle, buttonVariants } from '@/components/ui/button/button';
import { override } from '@/lib/utils';
import { click, explore, press, type Model, type Step } from '../../../testing/explore';
import { COMMON, isHidden, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withTemplate, withoutInput } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { scaled } from '../../../testing/timeouts';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { InlineEdit, InlineEditCancel, InlineEditInput, InlineEditPreview, InlineEditSubmit } from './inline-edit';

const imports = [InlineEdit, InlineEditCancel, InlineEditInput, InlineEditPreview, InlineEditSubmit];

// ---- K3 ----------------------------------------------------------------------------------

const ROOT = 'flex w-full min-w-0 items-center gap-1 [&_button[inert]]:opacity-0 [:where(&>button)]:text-foreground';
const PREVIEW =
  "focus-visible:border-ring focus-visible:ring-ring/50 h-8 rounded-lg border px-2.5 py-1 text-base focus-visible:ring-3 md:text-sm border-transparent hover:bg-muted hover:text-foreground dark:hover:bg-muted/50 motion-effects flex w-full min-w-0 cursor-text items-center gap-1.5 text-start outline-none data-disabled:pointer-events-none data-disabled:not-data-readonly:opacity-50 data-placeholder:text-muted-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";
const INPUT =
  'dark:bg-input/30 border-input focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 aria-invalid:border-destructive h-8 rounded-lg border bg-transparent px-2.5 py-1 text-base transition-colors focus-visible:ring-3 aria-invalid:ring-3 md:text-sm w-full min-w-0 duration-motion-effects ease-motion-effects outline-none placeholder:text-muted-foreground';
const flag = (on: boolean) => (on ? '' : null);

const stateAxes = {
  defaultValue: [undefined, 'Ada'],
  defaultEditing: [false, true],
  disabled: [false, true],
  readOnly: [false, true],
  placeholder: [undefined, 'Add a name'],
} as const;
type StateInputs = Combination<typeof stateAxes>;
const template = (root: string, preview = '', field = '', button = '') => `
  <div t0InlineEdit aria-label="Name" ${root}>
    <button t0InlineEditPreview ${preview}></button>
    <input t0InlineEditInput ${field} />
    <button t0InlineEditSubmit ${button}>Save</button>
    <button t0InlineEditCancel ${button}>Cancel</button>
  </div>`;
const buttons = (attributes: PartContract['attributes'], classes: readonly string[], absent: readonly string[] = []): PartContract[] =>
  (['submit', 'cancel'] as const).map((part) => ({
    part: part === 'submit' ? 'InlineEditSubmit' : 'InlineEditCancel',
    selector: `[t0InlineEdit${part}]`,
    slot: 'button',
    attributes: { type: 'button', ...attributes },
    classes: [...classes],
    absent: [...absent],
  }));
// Nobody edits a text that is disabled or read-only, so an edit that starts open closes.
const stateParts = ({ defaultValue, defaultEditing, disabled, readOnly, placeholder }: StateInputs): PartContract[] => {
  const editing = defaultEditing && !disabled && !readOnly;
  return [
  {
    part: 'InlineEdit',
    selector: '[t0InlineEdit]',
    role: 'group',
    name: 'Name',
    slot: 'inline-edit',
    attributes: { 'data-editing': flag(editing), 'data-disabled': flag(disabled), 'data-readonly': flag(readOnly) },
    classes: ROOT.split(' '),
  },
  {
    part: 'InlineEdit text',
    selector: '[t0InlineEdit] > .motion-swap > :first-child',
    attributes: { inert: flag(editing), 'aria-hidden': editing ? 'true' : null },
  },
  {
    part: 'InlineEdit field',
    selector: '[t0InlineEdit] > .motion-swap > :last-child',
    attributes: { inert: flag(!editing), 'aria-hidden': editing ? null : 'true' },
  },
  {
    part: 'InlineEditPreview',
    selector: '[t0InlineEditPreview]',
    ...(editing ? {} : { role: 'button', name: ['Name', defaultValue ?? placeholder].filter(Boolean).join(' ') }),
    slot: 'button',
    attributes: {
      type: 'button',
      disabled: flag(disabled),
      'data-disabled': flag(disabled || readOnly),
      'data-readonly': flag(readOnly && !disabled),
      'data-placeholder': flag(!defaultValue),
    },
    classes: PREVIEW.split(' '),
  },
  {
    part: 'InlineEditInput',
    selector: '[t0InlineEditInput]',
    ...(editing ? { role: 'textbox', name: 'Name' } : {}),
    slot: 'input',
    attributes: {
      value: defaultValue ?? '',
      placeholder: placeholder ?? null,
      name: null,
      disabled: flag(disabled),
      readonly: flag(readOnly),
      'data-disabled': flag(disabled),
      'aria-invalid': null,
    },
    classes: INPUT.split(' '),
  },
  ...buttons(
    { inert: flag(!editing), 'aria-hidden': editing ? null : 'true', 'data-variant': 'ghost', 'data-size': 'default' },
    buttonVariants({ variant: 'ghost', size: 'default' }).split(' '),
  ),
  ];
};

const lookAxes = {
  rootClass: [undefined, 'w-60 gap-4'],
  partClass: [undefined, 'h-12 text-2xl'],
  name: [undefined, 'title'],
  variant: [undefined, 'outline', 'default'],
  size: [undefined, 'icon'],
  buttonClass: [undefined, 'px-8'],
} as const;
type LookInputs = Combination<typeof lookAxes>;
const lookTemplate = ({ rootClass, partClass, name, variant, size, buttonClass }: LookInputs) =>
  template(attrs({ defaultValue: 'Ada', defaultEditing: true, class: rootClass }), attrs({ class: partClass }), attrs({ class: partClass, name }), attrs({ variant, size, class: buttonClass }));
const lookParts = ({ rootClass, partClass, name, variant: given, size: sized, buttonClass }: LookInputs): PartContract[] => {
  const variant = given ?? 'ghost';
  const size = sized ?? 'default';
  return [
  {
    part: 'InlineEdit',
    selector: '[t0InlineEdit]',
    role: 'group',
    name: 'Name',
    classes: override(ROOT, rootClass).split(' '),
    absent: rootClass ? ['w-full', 'gap-1'] : [],
  },
  {
    part: 'InlineEditPreview',
    selector: '[t0InlineEditPreview]',
    classes: override(PREVIEW, partClass).split(' '),
    absent: partClass ? ['h-8', 'text-base', 'md:text-sm'].slice(0, 2) : [],
  },
  {
    part: 'InlineEditInput',
    selector: '[t0InlineEditInput]',
    attributes: { name: name ?? null },
    classes: override(INPUT, partClass).split(' '),
    absent: partClass ? ['h-8', 'text-base'] : [],
  },
  ...buttons({ 'data-variant': variant, 'data-size': size }, override(buttonVariants({ variant, size }), buttonClass).split(' ')),
  ];
};

const fieldAxes = { invalid: [false, true], disabled: [false, true] } as const;
type InField = Combination<typeof fieldAxes>;
const fieldTemplate = (inputs: InField) =>
  `<div t0Field ${attrs(inputs)}><label t0FieldLabel>City</label>
    <div t0InlineEdit defaultValue="Lisbon" defaultEditing>
      <button t0InlineEditPreview></button>
      <input t0InlineEditInput />
    </div>
  </div>`;
const fieldParts = ({ invalid, disabled }: InField): PartContract[] => [
  { part: 'InlineEdit', selector: '[t0InlineEdit]', role: 'group', name: 'City', attributes: { 'data-disabled': flag(disabled) } },
  {
    part: 'InlineEditInput',
    selector: '[t0InlineEditInput]',
    ...(disabled ? {} : { role: 'textbox', name: 'City' }),
    attributes: { 'aria-invalid': invalid ? 'true' : null, disabled: flag(disabled) },
  },
  { part: 'InlineEditPreview', selector: '[t0InlineEditPreview]', attributes: { disabled: flag(disabled) } },
];

const stateRule = { component: 'inline-edit', axes: stateAxes, template: (inputs: StateInputs) => template(attrs(inputs)), parts: stateParts };
const lookRule = { component: 'inline-edit', axes: lookAxes, template: lookTemplate, parts: lookParts };

describe('InlineEdit rules: K3', () => {
  it('K3: every part holds its contract for every combination of value, editing, disabled, read-only and placeholder', async ({ task }) => {
    holds(task, await checkVariants({ ...stateRule, imports }));
  });

  it('K3: a user class wins on every part, and the buttons take the look of a button', async ({ task }) => {
    holds(task, await checkVariants({ ...lookRule, imports }));
  });

  it('K3: the group and the field take the name and the state of the field around them', async ({ task }) => {
    holds(
      task,
      await checkVariants({ component: 'inline-edit', axes: fieldAxes, imports: [...imports, Field, FieldLabel], template: fieldTemplate, parts: fieldParts }),
    );
  });

  it('catches a broken swap: an InlineEdit whose field is never inert', async ({ task }) => {
    const Broken = forkPart(InlineEdit, withTemplate((template) => template!.replace(`[attr.inert]="state().editing ? null : ''"`, '')));
    const result = await checkVariants({ ...stateRule, imports: swap(imports, InlineEdit, Broken) });
    catches(task, result, /InlineEdit field \[.*defaultEditing=false, .*inert is null, expected ""/);
  });

  it('catches a broken class binding: an InlineEditPreview that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(InlineEditPreview, withHost('[class]', undefined));
    const result = await checkVariants({ ...stateRule, imports: swap(imports, InlineEditPreview, Broken) });
    catches(task, result, /InlineEditPreview \[.*lacks the class cursor-text/);
  });

  it('catches a broken size: an InlineEditSubmit that does not forward `size`', async ({ task }) => {
    const Broken = forkPart(InlineEditSubmit, withoutInput(ButtonStyle, 'size'));
    const result = await checkVariants({ ...lookRule, imports: swap(imports, InlineEditSubmit, Broken) });
    catches(task, result, /InlineEditSubmit \[.*size=icon, .*data-size is "default", expected "icon"/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const NAMES = ['Name', 'Place'] as const;
type Name = (typeof NAMES)[number];
const START: Readonly<Record<Name, string>> = { Name: 'Ada', Place: 'Rome' };
const TYPED = 'b';
const one = (name: Name, attributes = '') => `
  <div t0InlineEdit aria-label="${name}" defaultValue="${START[name]}" ${attributes}>
    <button t0InlineEditPreview></button>
    <input t0InlineEditInput />
    <button t0InlineEditSubmit>Save</button>
    <button t0InlineEditCancel>Cancel</button>
  </div>`;
const fixture = `<button>Before</button>${one('Name')}${one('Place', '[submitOnBlur]="false"')}<button>After</button>`;

type Part = 'text' | 'field' | 'Save' | 'Cancel';
type Focus = 'page' | 'Before' | 'After' | `${Name} ${Part}`;
interface Edit {
  readonly value: string;
  readonly draft: string | null;
}
interface State {
  readonly Name: Edit;
  readonly Place: Edit;
  readonly focus: Focus;
}

const groupOf = (body: HTMLElement, name: Name) => body.querySelector(`[aria-label="${name}"]`)!;
const SELECTORS: Readonly<Record<Part, string>> = {
  text: '[t0InlineEditPreview]',
  field: 'input',
  Save: '[t0InlineEditSubmit]',
  Cancel: '[t0InlineEditCancel]',
};
const partOf = (name: Name, part: Part) => (body: HTMLElement) => groupOf(body, name).querySelector(SELECTORS[part]);

/** Replaces the draft, so the search ends: each key would be a new state. */
const type: Step = {
  name: 'type',
  enabled: (body) => body.ownerDocument.activeElement instanceof HTMLInputElement,
  run: async (user, body) => {
    (body.ownerDocument.activeElement as HTMLInputElement).select();
    await user.keyboard(TYPED);
  },
};

/** jsdom tabs into an inert part, which a browser passes over. */
const tab = (key: 'Tab' | 'Shift+Tab'): Step => ({
  name: `press ${key}`,
  run: async (user, body) => {
    do await user.tab({ shift: key === 'Shift+Tab' });
    while (body.ownerDocument.activeElement!.closest('[inert]'));
  },
});

const steps: readonly Step[] = [
  tab('Tab'),
  tab('Shift+Tab'),
  press('Enter'),
  press('Escape'),
  type,
  click('Name text', partOf('Name', 'text')),
  click('Name Save', partOf('Name', 'Save')),
  click('Name Cancel', partOf('Name', 'Cancel')),
  click('Place text', partOf('Place', 'text')),
  click('Place Cancel', partOf('Place', 'Cancel')),
];

// The reference model. An edit is its text, or while it is open its field and two buttons, in the
// tab order. Enter and Space press the part in focus, Enter in the field saves, and Escape inside an
// open edit cancels. Both return focus to the text. Focus that goes to another control saves the
// first edit and leaves the second one as it is.
const read = (focus: Focus): [Name, Part] | undefined => {
  const [name, part] = focus.split(' ') as [Name, Part | undefined];
  return part ? [name, part] : undefined;
};
const stops = (state: State): Focus[] => [
  'Before',
  ...NAMES.flatMap((name): Focus[] => (state[name].draft === null ? [`${name} text`] : [`${name} field`, `${name} Save`, `${name} Cancel`])),
  'After',
];
/** Focus goes to `focus`. An open `Name` that focus leaves is saved. */
const moveTo = (state: State, focus: Focus): State => {
  const { draft, value } = state.Name;
  const leaves = draft !== null && read(state.focus)?.[0] === 'Name' && read(focus)?.[0] !== 'Name';
  return { ...state, Name: leaves ? { value: draft, draft: null } : { value, draft }, focus };
};
const edit = (state: State, name: Name): State => {
  const moved = moveTo(state, `${name} field`);
  return { ...moved, [name]: { ...moved[name], draft: moved[name].value } };
};
const end = (state: State, name: Name, saves: boolean): State => {
  const moved = moveTo(state, `${name} text`);
  const { draft, value } = moved[name];
  return { ...moved, [name]: { value: saves ? draft! : value, draft: null } };
};
const pressPart = (state: State, [name, part]: [Name, Part]): State =>
  part === 'text' ? edit(state, name) : end(state, name, part !== 'Cancel');

const model: Model<State> = {
  initial: { Name: { value: 'Ada', draft: null }, Place: { value: 'Rome', draft: null }, focus: 'Before' },
  next(state, step) {
    const at = read(state.focus);
    if (step === 'press Tab' || step === 'press Shift+Tab') {
      const [order, by] = [stops(state), step === 'press Tab' ? 1 : -1];
      if (state.focus === 'page') return moveTo(state, by === 1 ? order[0]! : order.at(-1)!);
      return moveTo(state, order[order.indexOf(state.focus) + by] ?? 'page');
    }
    if (step === 'press Enter') return at ? pressPart(state, at) : state;
    if (step === 'press Escape') return at && state[at[0]].draft !== null ? end(state, at[0], false) : state;
    if (step === 'type') return { ...state, [at![0]]: { ...state[at![0]], draft: TYPED } };
    return pressPart(state, read(step.replace('click ', '') as Focus)!);
  },
  view: (body) => {
    const look = (name: Name): Edit => {
      const group = groupOf(body, name);
      return {
        value: group.querySelector(SELECTORS.text)!.textContent!.trim(),
        draft: group.hasAttribute('data-editing') ? group.querySelector('input')!.value : null,
      };
    };
    const active = body.ownerDocument.activeElement;
    const inside = NAMES.flatMap((name) => (Object.keys(SELECTORS) as Part[]).map((part): [Focus, Element | null] => [`${name} ${part}`, partOf(name, part)(body)]));
    const focus = inside.find(([, element]) => element === active)?.[0] ?? (active === body ? 'page' : (active!.textContent!.trim() as Focus));
    return { Name: look('Name'), Place: look('Place'), focus };
  },
};

const onePartShows: Invariant = {
  name: 'an edit shows its text or its field, never both, and its buttons with the field',
  check: ({ body }) => {
    for (const name of NAMES) {
      const open = groupOf(body, name).hasAttribute('data-editing');
      for (const part of Object.keys(SELECTORS) as Part[]) {
        const shown = !isHidden(partOf(name, part)(body)!);
        if (shown !== (part === 'text' ? !open : open)) return `${name} is ${open ? 'open' : 'closed'} and its ${part} is ${shown ? 'shown' : 'hidden'}`;
      }
    }
    return undefined;
  },
};

const exploration = (parts: readonly unknown[]) => ({
  component: 'inline-edit',
  mount: () => mount(fixture, parts),
  start: [press('Tab')],
  steps,
  model,
  // The deepest state opens and changes both edits, which takes more than the 8 steps of the default.
  bound: { depth: 14 },
  invariants: [...COMMON, onePartShows],
});

// Each exploration mounts the fixture many hundred times.
describe('InlineEdit rules: K4', { timeout: scaled(120_000) }, () => {
  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(exploration(imports)));
  });

  it('catches a broken swap: an InlineEdit whose text stays in reach while its field is open', async ({ task }) => {
    const Broken = forkPart(
      InlineEdit,
      withTemplate((template) =>
        template!.replace(`[attr.inert]="state().editing ? '' : null"`, '').replace(`[attr.aria-hidden]="state().editing ? 'true' : null"`, ''),
      ),
    );
    catches(task, await explore(exploration(swap(imports, InlineEdit, Broken))), /Name is open and its text is shown/);
  });
});
