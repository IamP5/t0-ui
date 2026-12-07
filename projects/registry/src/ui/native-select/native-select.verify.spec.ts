// K3 for native-select. Property: for every combination of size, disabled, name and user classes,
// the wrapper, the select and the chevron render with the role, name, data-slot, attributes and
// classes shadcn's native-select.tsx gives them, and the user class on top. A second product does
// the same for an option and an option group.
// Harm when it breaks: a small select that draws at the default size, a select that looks usable
// while it is disabled, a control with no chevron, or options a consumer cannot style.
// No `pattern`: the browser supplies the combobox behavior of a native select, and none of
// checkPattern's patterns describes one.
import { attrs, forkPart, swap, withHost, withTemplate } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import {
  NativeSelect,
  NativeSelectOptGroup,
  NativeSelectOption,
  NativeSelectWrapper,
  type NativeSelectSize,
} from './native-select';

const IMPORTS = [NativeSelect, NativeSelectOptGroup, NativeSelectOption, NativeSelectWrapper];

// The classes of shadcn's native-select.tsx: its own lists, then the `.cn-native-select` and
// `.cn-native-select-icon` rules of style-nova.css.
const WRAPPER = 'group/native-select relative w-fit has-[select:disabled]:opacity-50'.split(' ');
const SELECT =
  'outline-none disabled:pointer-events-none disabled:cursor-not-allowed ' +
  'border-input placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground dark:bg-input/30 dark:hover:bg-input/50 focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:aria-invalid:border-destructive/50 h-8 w-full min-w-0 appearance-none rounded-lg border bg-transparent py-1 pr-8 pl-2.5 text-sm transition-colors select-none focus-visible:ring-3 aria-invalid:ring-3 data-[size=sm]:h-7 data-[size=sm]:rounded-[min(var(--radius-md),10px)] data-[size=sm]:py-0.5';
// The house motion tokens, recorded under classDifferences in native-select.meta.json.
const HOUSE = 'duration-motion-effects ease-motion-effects';
const OWN = `${SELECT} ${HOUSE}`.split(' ');
const ICON = 'pointer-events-none absolute select-none text-muted-foreground top-1/2 right-2.5 size-4 -translate-y-1/2'.split(' ');
const OPTION = ['bg-[Canvas]', 'text-[CanvasText]'];

const axes = {
  size: [undefined, ...allOf<NativeSelectSize>()(['sm', 'default'])],
  disabled: [false, true],
  name: [undefined, 'status'],
  wrapperClass: [undefined, 'w-full'],
  userClass: [undefined, 'pl-9'],
} as const;
type Inputs = Combination<typeof axes>;

const template = ({ size, disabled, name, wrapperClass, userClass }: Inputs) => `
  <div t0NativeSelectWrapper ${attrs({ size, class: wrapperClass })}>
    <select t0NativeSelect aria-label="Status" ${attrs({ disabled, name, class: userClass })}>
      <option t0NativeSelectOption value="todo">Todo</option>
    </select>
  </div>`;

const parts = ({ size = 'default', disabled, name, wrapperClass, userClass }: Inputs): PartContract[] => [
  {
    part: 'NativeSelectWrapper',
    selector: '[data-slot="native-select-wrapper"]',
    slot: 'native-select-wrapper',
    attributes: { 'data-size': size },
    classes: [...WRAPPER.filter((name) => !(wrapperClass && name === 'w-fit')), ...(wrapperClass ? [wrapperClass] : [])],
    absent: wrapperClass ? ['w-fit'] : [],
  },
  {
    part: 'NativeSelect',
    selector: 'select',
    role: 'combobox',
    name: 'Status',
    slot: 'native-select',
    attributes: {
      'data-size': size,
      // A native `size` is a row count and would turn the select into a list box.
      size: null,
      disabled: disabled ? '' : null,
      'data-disabled': disabled ? '' : null,
      name: name ?? null,
      'aria-invalid': null,
    },
    classes: [...OWN.filter((name) => !(userClass && name === 'pl-2.5')), ...(userClass ? [userClass] : [])],
    absent: userClass ? ['pl-2.5'] : [],
  },
  {
    part: 'NativeSelectWrapper icon',
    selector: 'svg[data-slot="native-select-icon"]',
    attributes: { 'aria-hidden': 'true' },
    classes: ICON,
  },
];

const optionAxes = {
  disabled: [false, true],
  optionClass: [undefined, 'text-primary'],
  groupClass: [undefined, 'bg-muted'],
} as const;
type OptionInputs = Combination<typeof optionAxes>;

const optionTemplate = ({ disabled, optionClass, groupClass }: OptionInputs) => `
  <select t0NativeSelect aria-label="Status">
    <optgroup t0NativeSelectOptGroup label="Open" ${attrs({ class: groupClass })}>
      <option t0NativeSelectOption value="todo" ${attrs({ disabled, class: optionClass })}>Todo</option>
    </optgroup>
  </select>`;

const optionParts = ({ disabled, optionClass, groupClass }: OptionInputs): PartContract[] => [
  {
    part: 'NativeSelectOptGroup',
    selector: 'optgroup',
    role: 'group',
    name: 'Open',
    slot: 'native-select-optgroup',
    classes: [...OPTION.filter((name) => !(groupClass && name === 'bg-[Canvas]')), ...(groupClass ? [groupClass] : [])],
    absent: groupClass ? ['bg-[Canvas]'] : [],
  },
  {
    part: 'NativeSelectOption',
    selector: 'option',
    role: 'option',
    name: 'Todo',
    slot: 'native-select-option',
    attributes: { value: 'todo', disabled: disabled ? '' : null },
    classes: [...OPTION.filter((name) => !(optionClass && name === 'text-[CanvasText]')), ...(optionClass ? [optionClass] : [])],
    absent: optionClass ? ['text-[CanvasText]'] : [],
  },
];

describe('NativeSelect rules', () => {
  it('K3: holds its contract for every combination of size, state and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'native-select', axes, imports: IMPORTS, template, parts }));
  });

  it('K3: holds the contract of an option and its group for every combination of state and user class', async ({ task }) => {
    holds(
      task,
      await checkVariants({ component: 'native-select', axes: optionAxes, imports: IMPORTS, template: optionTemplate, parts: optionParts }),
    );
  });

  it('catches a broken class binding: a NativeSelect that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(NativeSelect, withHost('[class]', undefined));
    const result = await checkVariants({ component: 'native-select', axes, imports: swap(IMPORTS, NativeSelect, Broken), template, parts });
    catches(task, result, /size=unset, .*lacks the class border-input/);
  });

  it('catches a broken size: a NativeSelect that does not take the size of its wrapper', async ({ task }) => {
    const Broken = forkPart(NativeSelect, withHost('[attr.data-size]', undefined));
    const result = await checkVariants({ component: 'native-select', axes, imports: swap(IMPORTS, NativeSelect, Broken), template, parts });
    catches(task, result, /NativeSelect \[size=sm, .*data-size is null, expected "sm"/);
  });

  it('catches a broken chevron: a NativeSelectWrapper that renders its content only', async ({ task }) => {
    const Broken = forkPart(NativeSelectWrapper, withTemplate(() => '<ng-content />'));
    const result = await checkVariants({ component: 'native-select', axes, imports: swap(IMPORTS, NativeSelectWrapper, Broken), template, parts });
    catches(task, result, /0 elements match svg\[data-slot="native-select-icon"\], expected 1/);
  });

  it('catches a broken option: a NativeSelectOption that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(NativeSelectOption, withHost('[class]', undefined));
    const result = await checkVariants({
      component: 'native-select',
      axes: optionAxes,
      imports: swap(IMPORTS, NativeSelectOption, Broken),
      template: optionTemplate,
      parts: optionParts,
    });
    catches(task, result, /NativeSelectOption .*lacks the class bg-\[Canvas\]/);
  });
});
