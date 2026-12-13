// K3 for input-group. Property: for every combination of addon alignment, button variant and
// size, field state and user class, each part renders with its role, its name, its data-slot, the
// data attributes of that combination, the classes shadcn's input-group.tsx gives it, and the user
// class on top. Harm when it breaks: an addon drawn on the wrong side, a button that draws as
// another size, a group that does not dim with its disabled field, or a field assistive tech and
// agents cannot name.
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { Input as InputPrimitive } from '@ui-sdk/angular/input';
import { Textarea as TextareaPrimitive } from '@ui-sdk/angular/textarea';
import { buttonVariants, type ButtonVariant } from '@/components/ui/button/button';
import { cn, override } from '@/lib/utils';
import { attrs, forkPart, swap, withHost, withoutInput } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
  inputGroupButtonVariants,
  type InputGroupAddonAlign,
  type InputGroupButtonSize,
} from './input-group';

const imports = [InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput, InputGroupText, InputGroupTextarea];

// The classes of shadcn's InputGroup: its own list, then the `.cn-input-group` rule of
// style-nova.css. The focus selector and the motion tokens are the house forms that
// input-group.meta.json records under classDifferences.
const GROUP = (
  'group/input-group relative flex w-full min-w-0 items-center outline-none has-[>textarea]:h-auto ' +
  'border-input dark:bg-input/30 has-[:is(input,textarea):focus-visible]:[&:not(:has([popover]_:is(input,textarea):focus-visible))]:border-ring has-[:is(input,textarea):focus-visible]:[&:not(:has([popover]_:is(input,textarea):focus-visible))]:ring-ring/50 has-[[data-slot][aria-invalid=true]]:[&:not(:has([popover]_[data-slot][aria-invalid=true]))]:ring-destructive/20 has-[[data-slot][aria-invalid=true]]:[&:not(:has([popover]_[data-slot][aria-invalid=true]))]:border-destructive dark:has-[[data-slot][aria-invalid=true]]:[&:not(:has([popover]_[data-slot][aria-invalid=true]))]:ring-destructive/40 has-disabled:[&:not(:has([popover]_:disabled))]:bg-input/50 dark:has-disabled:[&:not(:has([popover]_:disabled))]:bg-input/80 h-8 rounded-lg border transition-colors in-data-[slot=combobox-content]:focus-within:border-inherit in-data-[slot=combobox-content]:focus-within:ring-0 has-disabled:[&:not(:has([popover]_:disabled))]:opacity-50 has-[:is(input,textarea):focus-visible]:[&:not(:has([popover]_:is(input,textarea):focus-visible))]:ring-3 has-[[data-slot][aria-invalid=true]]:[&:not(:has([popover]_[data-slot][aria-invalid=true]))]:ring-3 has-[>[data-align=block-end]]:h-auto has-[>[data-align=block-end]]:flex-col has-[>[data-align=block-start]]:h-auto has-[>[data-align=block-start]]:flex-col has-[>[data-align=block-end]]:[&>input]:pt-3 has-[>[data-align=block-start]]:[&>input]:pb-3 has-[>[data-align=inline-end]]:[&>input]:pe-1.5 has-[>[data-align=inline-start]]:[&>input]:ps-1.5 ' +
  'duration-motion-effects ease-motion-effects'
).split(' ');

// `.cn-input-group-addon` with the addon's own list. `group-data-disabled/input-group:` is the
// house form of shadcn's `group-data-[disabled=true]/input-group:`.
const ADDON =
  "flex cursor-text items-center justify-center select-none text-muted-foreground h-auto gap-2 py-1.5 text-sm font-medium group-data-disabled/input-group:opacity-50 [&>kbd]:rounded-[calc(var(--radius)-5px)] [&>svg:not([class*='size-'])]:size-4".split(
    ' ',
  );
const ADDON_ALIGN: Record<InputGroupAddonAlign, readonly string[]> = {
  'inline-start': ['order-first', 'ps-2', 'has-[>button]:ms-[-0.3rem]', 'has-[>kbd]:ms-[-0.15rem]'],
  'inline-end': ['order-last', 'pe-2', 'has-[>button]:me-[-0.3rem]', 'has-[>kbd]:me-[-0.15rem]'],
  'block-start': ['order-first', 'w-full', 'px-2.5', 'pt-2', 'group-has-[>input]/input-group:pt-2', '[.border-b]:pb-2'],
  'block-end': ['order-last', 'w-full', 'px-2.5', 'pb-2', 'group-has-[>input]/input-group:pb-2', '[.border-t]:pt-2'],
};
// `justify-start` of a block addon replaces the base `justify-center`.
const isBlock = (align: InputGroupAddonAlign) => align.startsWith('block');

const TEXT =
  "flex items-center [&_svg]:pointer-events-none text-muted-foreground gap-2 text-sm [&_svg:not([class*='size-'])]:size-4".split(
    ' ',
  );

// What `.cn-input-group-input` and `.cn-input-group-textarea` put on top of the field's own look.
const CONTROL =
  'flex-1 rounded-none border-0 bg-transparent shadow-none ring-0 focus-visible:ring-0 disabled:bg-transparent aria-invalid:ring-0 dark:bg-transparent dark:disabled:bg-transparent'.split(
    ' ',
  );
const CONTROL_REPLACES = ['rounded-lg', 'border', 'focus-visible:ring-3', 'aria-invalid:ring-3', 'dark:bg-input/30'];

// ---- The group, its field and an addon --------------------------------------------------------

const groupAxes = {
  align: [undefined, ...allOf<InputGroupAddonAlign>()(['inline-start', 'inline-end', 'block-start', 'block-end'])],
  disabled: [false, true],
  readOnly: [false, true],
  defaultValue: [undefined, 'Ada'],
  userClass: [undefined, 'gap-4'],
} as const;
type GroupInputs = Combination<typeof groupAxes>;

const groupTemplate = ({ align, disabled, readOnly, defaultValue, userClass }: GroupInputs) => `
  <div t0InputGroup ${attrs({ class: userClass })}>
    <input t0InputGroupInput aria-label="Search" ${attrs({ disabled, readOnly, defaultValue, class: userClass })} />
    <div t0InputGroupAddon ${attrs({ align, class: userClass })}>
      <span t0InputGroupText ${attrs({ class: userClass })}>12 results</span>
    </div>
  </div>`;

const groupParts = ({ align = 'inline-start', disabled, readOnly, defaultValue, userClass }: GroupInputs): PartContract[] => {
  const user = userClass ? [userClass] : [];
  const state = {
    'data-filled': defaultValue ? '' : null,
    'data-disabled': disabled ? '' : null,
    'data-readonly': readOnly ? '' : null,
  };
  return [
    {
      part: 'InputGroup',
      selector: '[data-slot="input-group"]',
      slot: 'input-group',
      attributes: { ...state, role: null },
      classes: [...GROUP, ...user],
    },
    {
      part: 'InputGroupInput',
      selector: '[data-slot="input-group"] > input',
      role: 'textbox',
      name: 'Search',
      slot: 'input',
      attributes: { ...state, disabled: disabled ? '' : null, readonly: readOnly ? '' : null },
      classes: [...CONTROL, 'h-8', 'px-2.5', 'placeholder:text-muted-foreground', ...user],
      absent: CONTROL_REPLACES,
    },
    {
      part: 'InputGroupAddon',
      selector: '[data-slot="input-group-addon"]',
      role: 'group',
      slot: 'input-group-addon',
      attributes: { 'data-align': align, role: 'group' },
      classes: [
        ...ADDON.filter((name) => !(userClass && name === 'gap-2') && !(isBlock(align) && name === 'justify-center')),
        ...ADDON_ALIGN[align],
        ...(isBlock(align) ? ['justify-start'] : []),
        ...user,
      ],
      absent: [...(userClass ? ['gap-2'] : []), ...(isBlock(align) ? ['justify-center'] : [])],
    },
    {
      part: 'InputGroupText',
      selector: '[data-slot="input-group-addon"] > span',
      attributes: { 'data-slot': null },
      classes: [...TEXT.filter((name) => !(userClass && name === 'gap-2')), ...user],
      absent: userClass ? ['gap-2'] : [],
    },
  ];
};

// ---- A button in an addon ---------------------------------------------------------------------

const buttonAxes = {
  variant: [undefined, ...allOf<ButtonVariant>()(['default', 'secondary', 'outline', 'ghost', 'destructive', 'link'])],
  size: [undefined, ...allOf<InputGroupButtonSize>()(['xs', 'sm', 'icon-xs', 'icon-sm'])],
  disabled: [false, true],
  type: [undefined, 'submit'],
  userClass: [undefined, 'rounded-full'],
} as const;
type ButtonInputs = Combination<typeof buttonAxes>;

const buttonTemplate = ({ variant, size, disabled, type, userClass }: ButtonInputs) => `
  <div t0InputGroup>
    <input t0InputGroupInput aria-label="Search" />
    <div t0InputGroupAddon align="inline-end">
      <button t0InputGroupButton ${attrs({ variant, size, disabled, type, class: userClass })}>Copy</button>
    </div>
  </div>`;

const buttonParts = ({ variant = 'ghost', size = 'xs', disabled, type, userClass }: ButtonInputs): PartContract[] => [
  {
    part: 'InputGroupButton',
    selector: '[data-slot="button"]',
    role: 'button',
    name: 'Copy',
    slot: 'button',
    attributes: {
      'data-variant': variant,
      'data-size': size,
      type: type ?? 'button',
      disabled: disabled ? '' : null,
      'data-disabled': disabled ? '' : null,
    },
    // shadcn renders its Button at the default size and puts the group's size classes on top.
    classes: override(cn(buttonVariants({ variant, size: 'default' }), inputGroupButtonVariants({ size })), userClass).split(' '),
    absent: ['gap-1.5', 'inline-flex', ...(size === 'sm' ? [] : ['h-8', 'px-2.5']), ...(userClass ? ['rounded-lg'] : [])],
  },
];

// ---- A textarea as the field ------------------------------------------------------------------

const textareaAxes = {
  disabled: [false, true],
  readOnly: [false, true],
  defaultValue: [undefined, 'Hello'],
  userClass: [undefined, 'min-h-32'],
} as const;
type TextareaInputs = Combination<typeof textareaAxes>;

const textareaTemplate = ({ disabled, readOnly, defaultValue, userClass }: TextareaInputs) => `
  <div t0InputGroup>
    <textarea t0InputGroupTextarea aria-label="Prompt" ${attrs({ disabled, readOnly, defaultValue, class: userClass })}></textarea>
    <div t0InputGroupAddon align="block-end">Markdown</div>
  </div>`;

const textareaParts = ({ disabled, readOnly, defaultValue, userClass }: TextareaInputs): PartContract[] => {
  const state = {
    'data-filled': defaultValue ? '' : null,
    'data-disabled': disabled ? '' : null,
    'data-readonly': readOnly ? '' : null,
  };
  return [
    { part: 'InputGroup', selector: '[data-slot="input-group"]', slot: 'input-group', attributes: state },
    {
      part: 'InputGroupTextarea',
      selector: '[data-slot="input-group"] > textarea',
      role: 'textbox',
      name: 'Prompt',
      slot: 'textarea',
      attributes: { ...state, disabled: disabled ? '' : null, readonly: readOnly ? '' : null },
      classes: [
        ...CONTROL,
        'resize-none',
        'py-2',
        'field-sizing-content',
        'placeholder:text-muted-foreground',
        userClass ?? 'min-h-16',
      ],
      absent: [...CONTROL_REPLACES, ...(userClass ? ['min-h-16'] : [])],
    },
  ];
};

describe('InputGroup rules', () => {
  it('K3: the group, its field, an addon and its text hold their contract for every alignment and field state', async ({ task }) => {
    holds(
      task,
      await checkVariants({ component: 'input-group', axes: groupAxes, imports, template: groupTemplate, parts: groupParts }),
    );
  });

  it('K3: a button in an addon holds its contract for every variant, size, type and disabled state', async ({ task }) => {
    holds(
      task,
      await checkVariants({ component: 'input-group', axes: buttonAxes, imports, template: buttonTemplate, parts: buttonParts }),
    );
  });

  it('K3: a textarea in a group holds its contract for every field state', async ({ task }) => {
    holds(
      task,
      await checkVariants({
        component: 'input-group',
        axes: textareaAxes,
        imports,
        template: textareaTemplate,
        parts: textareaParts,
      }),
    );
  });

  it('catches a broken alignment: an InputGroupAddon that does not write `data-align`', async ({ task }) => {
    const Broken = forkPart(InputGroupAddon, withHost('[attr.data-align]', undefined));
    const result = await checkVariants({
      component: 'input-group',
      axes: groupAxes,
      imports: swap(imports, InputGroupAddon, Broken),
      template: groupTemplate,
      parts: groupParts,
    });
    catches(task, result, /InputGroupAddon \[align=unset, .*data-align is null, expected "inline-start"/);
  });

  it('catches a broken class binding: an InputGroup that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(InputGroup, withHost('[class]', undefined));
    const result = await checkVariants({
      component: 'input-group',
      axes: groupAxes,
      imports: swap(imports, InputGroup, Broken),
      template: groupTemplate,
      parts: groupParts,
    });
    catches(task, result, /InputGroup \[.*lacks the class group\/input-group/);
  });

  it('catches a broken disabled field: an InputGroupInput that does not forward `disabled` to the ui-sdk Input', async ({ task }) => {
    const Broken = forkPart(InputGroupInput, withoutInput(InputPrimitive, 'disabled'));
    const result = await checkVariants({
      component: 'input-group',
      axes: groupAxes,
      imports: swap(imports, InputGroupInput, Broken),
      template: groupTemplate,
      parts: groupParts,
    });
    catches(task, result, /InputGroupInput \[.*disabled=true, .*data-disabled is null, expected ""/);
  });

  it('catches a broken size: an InputGroupButton that does not write `data-size`', async ({ task }) => {
    const Broken = forkPart(InputGroupButton, withHost('[attr.data-size]', undefined));
    const result = await checkVariants({
      component: 'input-group',
      axes: buttonAxes,
      imports: swap(imports, InputGroupButton, Broken),
      template: buttonTemplate,
      parts: buttonParts,
    });
    catches(task, result, /size=icon-sm, .*data-size is null, expected "icon-sm"/);
  });

  it('catches a broken button type: an InputGroupButton that does not forward `type` to the ui-sdk Button', async ({ task }) => {
    const Broken = forkPart(InputGroupButton, withoutInput(ButtonPrimitive, 'type'));
    const result = await checkVariants({
      component: 'input-group',
      axes: buttonAxes,
      imports: swap(imports, InputGroupButton, Broken),
      template: buttonTemplate,
      parts: buttonParts,
    });
    catches(task, result, /type=submit, .*type is "button", expected "submit"/);
  });

  it('catches a broken read-only textarea: an InputGroupTextarea that does not forward `readOnly` to the ui-sdk Textarea', async ({ task }) => {
    const Broken = forkPart(InputGroupTextarea, withoutInput(TextareaPrimitive, 'readOnly'));
    const result = await checkVariants({
      component: 'input-group',
      axes: textareaAxes,
      imports: swap(imports, InputGroupTextarea, Broken),
      template: textareaTemplate,
      parts: textareaParts,
    });
    catches(task, result, /readOnly=true, .*data-readonly is null, expected ""/);
  });
});
