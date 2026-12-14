// K3 and K4 for combobox.
//
// K3 property: for every combination of each part's finite inputs, the part renders with its role,
// name, data-slot, attributes and classes. Harm: a combobox assistive tech cannot name, a clear
// button that shows with nothing to clear, a chip that cannot be removed, or a list that is as wide
// as the chips when it has no chips.
//
// K3 also holds the marks of a ComboboxHighlight: the highlighted row is `data-highlight-target`, and a list
// without a highlight has no mark. Harm: a highlighted row with no background, or with two. Where the
// highlight is drawn is in `verification/motion/combobox.test.ts`.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model `model`, and the invariants hold in each. Harm: a keyboard user cannot reach an
// option, a disabled option gets chosen, the input shows a label the value does not have, or
// focus leaves the input while the list is open.
// K4 scope: one single-value combobox in an input group with a trigger and a clear button, three
// options, the middle one disabled, between two buttons, in jsdom. Not covered: typing a
// character (the query is unbounded text, so the search would not end), Home and End (they move
// the caret, which the page state does not show), `multiple` and chips, `autoHighlight`,
// `allowCustomValue`, `[loop]="false"`, a controlled `value`, `query` or `open`, an input inside
// the content, the sheet presentation, and a press, drag and release.
import { ComboboxItem as ComboboxItemPrimitive } from '@ui-sdk/angular/combobox';
import { settle } from '@ui-sdk/core/testing';
import { ButtonStyle } from '@/components/ui/button/button';
import { HighlightItem } from '@/lib/highlight';
import { click, clickOutside, explore, press, type Model } from '../../../testing/explore';
import { COMMON, isHidden, oneTabStop, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withoutHostDirective, withoutInput } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxGroupLabel,
  ComboboxHighlight,
  ComboboxInput,
  ComboboxInputGroup,
  ComboboxItem,
  ComboboxList,
  ComboboxSeparator,
  ComboboxTrigger,
  ComboboxValue,
} from './combobox';
import { scaled } from '../../../testing/timeouts';

const imports = [
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxGroupLabel,
  ComboboxHighlight,
  ComboboxInput,
  ComboboxInputGroup,
  ComboboxItem,
  ComboboxList,
  ComboboxSeparator,
  ComboboxTrigger,
  ComboboxValue,
];

const options = `
  <div t0ComboboxEmpty>No items found.</div>
  <div t0ComboboxList>
    <div t0ComboboxItem value="apple">Apple</div>
    <div t0ComboboxItem value="banana" disabled>Banana</div>
    <div t0ComboboxItem value="cherry">Cherry</div>
  </div>`;

// ---- K3 ----------------------------------------------------------------------------------

const fieldAxes = {
  showTrigger: [undefined, true, false],
  showClear: [undefined, true, false],
  defaultValue: [undefined, 'cherry'],
  disabled: [undefined, true],
} as const;
// The user classes do not depend on the buttons or the value, so they are their own product.
const fieldClassAxes = { groupClass: [undefined, 'w-64'], inputClass: [undefined, 'h-10'] } as const;
type FieldInputs = Partial<Combination<typeof fieldAxes> & Combination<typeof fieldClassAxes>>;
const fieldTemplate = ({ showTrigger, showClear, defaultValue, disabled, groupClass, inputClass }: FieldInputs) => `
  <ng-container t0Combobox ${attrs({ defaultValue, disabled })}>
    <div t0ComboboxInputGroup ${attrs({ showTrigger, showClear, class: groupClass })}>
      <input t0ComboboxInput aria-label="Fruit" placeholder="Select a fruit" ${attrs({ class: inputClass })} />
    </div>
    <div t0ComboboxContent>${options}</div>
  </ng-container>`;
const fieldParts = ({ showTrigger, showClear, defaultValue, disabled, groupClass, inputClass }: FieldInputs): PartContract[] => [
  {
    part: 'ComboboxInputGroup',
    selector: '[data-slot="input-group"]',
    slot: 'input-group',
    attributes: { 'data-filled': defaultValue ? '' : null },
    classes: ['group/input-group', 'h-8', 'border-input', 'has-disabled:[&:not(:has([popover]_:disabled))]:opacity-50', groupClass ?? 'w-auto'],
    // ui-sdk's hidden textarea would match `has-[>textarea]:h-auto`, so the group does not write it.
    absent: ['has-[>textarea]:h-auto', 'w-full', ...(groupClass ? ['w-auto'] : [])],
  },
  {
    part: 'ComboboxInput',
    selector: '[data-slot="input-group"] > input[data-slot="combobox-input"]',
    role: 'combobox',
    name: 'Fruit',
    slot: 'combobox-input',
    attributes: {
      'aria-expanded': 'false',
      'aria-autocomplete': 'list',
      placeholder: 'Select a fruit',
      disabled: disabled ? '' : null,
    },
    classes: ['flex-1', 'bg-transparent', 'border-0', 'placeholder:text-muted-foreground', inputClass ?? 'h-8'],
    absent: inputClass ? ['h-8'] : [],
  },
  {
    part: 'the form value ui-sdk renders in the group',
    selector: '[data-slot="input-group"] > textarea[data-slot="combobox-form-input"]',
    attributes: { 'aria-hidden': 'true', tabindex: '-1' },
  },
  {
    part: 'ComboboxInputGroup addon',
    selector: '[data-slot="input-group"] > [data-slot="input-group-addon"]',
    slot: 'input-group-addon',
    attributes: { 'data-align': 'inline-end' },
  },
  {
    part: 'ComboboxInputGroup trigger',
    selector: '[data-slot="input-group-addon"] > button[data-slot="combobox-trigger"]',
    count: showTrigger === false ? 0 : 1,
    role: 'button',
    name: 'Show options',
    slot: 'combobox-trigger',
    attributes: {
      'data-variant': 'ghost',
      'data-size': 'icon-xs',
      'aria-expanded': 'false',
      type: 'button',
      tabindex: '-1',
      disabled: disabled ? '' : null,
    },
    classes: ['size-6', 'hover:bg-muted', 'data-pressed:bg-transparent', 'group-has-[[data-slot=combobox-clear]:not([hidden])]/input-group:hidden'],
  },
  {
    part: 'ComboboxInputGroup trigger icon',
    selector: 'button[data-slot="combobox-trigger"] > svg.lucide-chevron-down',
    count: showTrigger === false ? 0 : 1,
    attributes: { 'aria-hidden': 'true' },
    classes: ['pointer-events-none', 'size-4', 'text-muted-foreground'],
  },
  {
    part: 'ComboboxInputGroup clear',
    selector: '[data-slot="input-group-addon"] > button[data-slot="combobox-clear"]',
    count: showClear === true ? 1 : 0,
    slot: 'combobox-clear',
    // ui-sdk hides it while there is no value or query to clear, and while disabled.
    attributes: { 'aria-label': 'Clear', 'data-variant': 'ghost', 'data-size': 'icon-xs', hidden: defaultValue && !disabled ? null : '' },
    classes: ['size-6', 'hover:bg-muted'],
    absent: ['group-has-[[data-slot=combobox-clear]:not([hidden])]/input-group:hidden'],
  },
  {
    part: 'ComboboxInputGroup clear icon',
    selector: 'button[data-slot="combobox-clear"] > svg.lucide-x',
    count: showClear === true ? 1 : 0,
    attributes: { 'aria-hidden': 'true' },
    classes: ['pointer-events-none'],
  },
  {
    part: 'ComboboxContent',
    selector: '[data-slot="combobox-content"]',
    slot: 'combobox-content',
    attributes: { hidden: '', 'data-chips': 'false' },
  },
];

const listAxes = { defaultValue: [undefined, 'apple', 'cherry'] } as const;
const listClassAxes = {
  contentClass: [undefined, 'min-w-48'],
  listClass: [undefined, 'p-2'],
  itemClass: [undefined, 'pe-2'],
} as const;
type ListInputs = Partial<Combination<typeof listAxes> & Combination<typeof listClassAxes>>;
const listTemplate = ({ defaultValue, contentClass, listClass, itemClass }: ListInputs) => `
  <ng-container t0Combobox [defaultOpen]="true" ${attrs({ defaultValue })}>
    <div t0ComboboxInputGroup><input t0ComboboxInput aria-label="Fruit" /></div>
    <div t0ComboboxContent ${attrs({ class: contentClass })}>
      <div t0ComboboxEmpty>No items found.</div>
      <div t0ComboboxList ${attrs({ class: listClass })}>
        <div t0ComboboxGroup>
          <div t0ComboboxGroupLabel>Fruits</div>
          <div t0ComboboxItem value="apple" ${attrs({ class: itemClass })}>Apple</div>
          <div t0ComboboxItem value="banana" disabled>Banana</div>
          <div t0ComboboxItem value="cherry">Cherry</div>
        </div>
        <div t0ComboboxSeparator></div>
        <div t0ComboboxGroup>
          <div t0ComboboxGroupLabel>Vegetables</div>
          <div t0ComboboxItem value="carrot">Carrot</div>
        </div>
      </div>
    </div>
  </ng-container>`;
const item = (value: string, name: string, selected: boolean, disabled = false): PartContract[] => [
  {
    part: `ComboboxItem ${name}`,
    selector: `[data-slot="combobox-item"][value="${value}"]`,
    role: 'option',
    name,
    slot: 'combobox-item',
    attributes: {
      'aria-selected': String(selected),
      'data-selected': selected ? '' : null,
      'aria-disabled': disabled ? 'true' : null,
      'data-disabled': disabled ? '' : null,
    },
    classes: ['data-highlighted:bg-accent', 'data-highlighted:text-accent-foreground', 'data-disabled:opacity-50', 'rounded-md'],
  },
  {
    part: `ComboboxItem ${name} indicator`,
    selector: `[value="${value}"] > [data-slot="combobox-item-indicator"]`,
    count: selected ? 1 : 0,
    slot: 'combobox-item-indicator',
    attributes: { 'aria-hidden': 'true' },
    classes: ['absolute', 'end-2', 'size-4'],
  },
  {
    part: `ComboboxItem ${name} indicator icon`,
    selector: `[value="${value}"] > [data-slot="combobox-item-indicator"] > svg.lucide-check`,
    count: selected ? 1 : 0,
    attributes: { 'aria-hidden': 'true' },
    classes: ['pointer-events-none'],
  },
];
const listParts = ({ defaultValue, contentClass, listClass, itemClass }: ListInputs): PartContract[] => [
  {
    part: 'ComboboxInput',
    selector: 'input[data-slot="combobox-input"]',
    role: 'combobox',
    name: 'Fruit',
    attributes: { 'aria-expanded': 'true', 'data-open': '' },
  },
  {
    part: 'ComboboxContent',
    selector: '[data-slot="combobox-content"]',
    slot: 'combobox-content',
    attributes: { hidden: null, 'data-open': '', 'data-chips': 'false', 'data-side': 'bottom', 'data-align': 'start' },
    classes: [
      'bg-popover',
      'text-popover-foreground',
      'w-(--anchor-width)',
      'max-h-(--available-height)',
      '[--list-height:var(--available-height)]',
      'border-0',
      'p-0',
      contentClass ?? 'min-w-[calc(var(--anchor-width)+--spacing(7))]',
    ],
    absent: ['max-h-72', 'min-w-36', ...(contentClass ? ['min-w-[calc(var(--anchor-width)+--spacing(7))]'] : [])],
  },
  {
    part: 'ComboboxEmpty',
    selector: '[data-slot="combobox-content"] > [data-slot="combobox-empty"]',
    role: 'status',
    slot: 'combobox-empty',
    attributes: { 'data-empty': null },
    classes: ['hidden', 'data-empty:flex', 'text-muted-foreground'],
  },
  {
    part: 'ComboboxList',
    selector: '[data-slot="combobox-content"] > [data-slot="combobox-list"]',
    role: 'listbox',
    name: 'Fruit',
    slot: 'combobox-list',
    classes: [
      'overflow-y-auto',
      'overscroll-contain',
      'no-scrollbar',
      'max-h-[min(calc(--spacing(72)---spacing(9)),calc(var(--list-height)---spacing(9)))]',
      listClass ?? 'p-1',
    ],
    absent: listClass ? ['p-1'] : [],
  },
  { part: 'ComboboxGroup', selector: '[data-slot="combobox-group"]:first-child', role: 'group', name: 'Fruits', slot: 'combobox-group' },
  {
    part: 'ComboboxGroupLabel',
    selector: '[data-slot="combobox-group"]:first-child > [data-slot="combobox-group-label"]',
    slot: 'combobox-group-label',
    classes: ['px-2', 'py-1.5', 'text-xs', 'text-muted-foreground'],
  },
  ...item('apple', 'Apple', defaultValue === 'apple'),
  {
    part: 'ComboboxItem Apple classes',
    selector: '[data-slot="combobox-item"][value="apple"]',
    classes: [itemClass ?? 'pe-8'],
    absent: itemClass ? ['pe-8'] : [],
  },
  ...item('banana', 'Banana', false, true),
  ...item('cherry', 'Cherry', defaultValue === 'cherry'),
  ...item('carrot', 'Carrot', false),
  {
    part: 'ComboboxSeparator',
    selector: '[data-slot="combobox-separator"]',
    slot: 'combobox-separator',
    attributes: { 'aria-hidden': 'true' },
    classes: ['-mx-1', 'my-1', 'h-px', 'bg-border'],
  },
];

const chipsAxes = {
  showRemove: [undefined, true, false],
  disabled: [undefined, true],
  chipsClass: [undefined, 'min-h-10'],
  chipClass: [undefined, 'bg-accent'],
} as const;
type ChipsInputs = Combination<typeof chipsAxes>;
const chipsTemplate = ({ showRemove, disabled, chipsClass, chipClass }: ChipsInputs) => `
  <ng-container t0Combobox multiple [defaultValue]="['apple']" ${attrs({ disabled })}>
    <div t0ComboboxChips #anchor ${attrs({ class: chipsClass })}>
      <span t0ComboboxChip value="apple" ${attrs({ showRemove, class: chipClass })}>Apple</span>
      <input t0ComboboxChipsInput aria-label="Fruits" />
    </div>
    <div t0ComboboxContent [anchor]="anchor">${options}</div>
  </ng-container>`;
const chipsParts = ({ showRemove, disabled, chipsClass, chipClass }: ChipsInputs): PartContract[] => [
  {
    part: 'ComboboxChips',
    selector: '[data-slot="combobox-chips"]',
    role: 'toolbar',
    slot: 'combobox-chips',
    attributes: { 'data-disabled': disabled ? '' : null },
    classes: ['flex', 'flex-wrap', 'border-input', 'focus-within:ring-3', 'has-data-[slot=combobox-chip]:px-1', chipsClass ?? 'min-h-8'],
    absent: chipsClass ? ['min-h-8'] : [],
  },
  {
    part: 'ComboboxChip',
    selector: '[data-slot="combobox-chips"] > [data-slot="combobox-chip"]',
    role: 'group',
    name: 'Apple',
    slot: 'combobox-chip',
    attributes: { 'data-value': 'apple', 'aria-disabled': disabled ? 'true' : null },
    classes: ['text-xs', 'text-foreground', 'has-data-[slot=combobox-chip-remove]:pe-0', 'has-disabled:opacity-50', chipClass ?? 'bg-muted'],
    absent: chipClass ? ['bg-muted'] : [],
  },
  {
    part: 'ComboboxChip remove',
    selector: '[data-slot="combobox-chip"] > button[data-slot="combobox-chip-remove"]',
    count: showRemove === false ? 0 : 1,
    role: 'button',
    name: 'Remove',
    slot: 'combobox-chip-remove',
    attributes: { 'data-variant': 'ghost', 'data-size': 'icon-xs', type: 'button', disabled: disabled ? '' : null },
    classes: ['size-6', '-ms-1', 'opacity-50', 'hover:opacity-100'],
  },
  {
    part: 'ComboboxChip remove icon',
    selector: 'button[data-slot="combobox-chip-remove"] > svg.lucide-x',
    count: showRemove === false ? 0 : 1,
    attributes: { 'aria-hidden': 'true' },
    classes: ['pointer-events-none'],
  },
  {
    part: 'ComboboxChipsInput',
    selector: '[data-slot="combobox-chips"] > input[data-slot="combobox-input"]',
    role: 'combobox',
    name: 'Fruits',
    slot: 'combobox-input',
    attributes: { 'aria-expanded': 'false', disabled: disabled ? '' : null },
    classes: ['min-w-16', 'flex-1', 'outline-none'],
  },
  {
    part: 'ComboboxContent',
    selector: '[data-slot="combobox-content"]',
    slot: 'combobox-content',
    // The list is as wide as the chips it is anchored to.
    attributes: { hidden: '', 'data-chips': 'true' },
    classes: ['data-[chips=true]:min-w-(--anchor-width)'],
  },
];

const triggerAxes = {
  variant: [undefined, 'outline', 'ghost'],
  size: [undefined, 'sm'],
  defaultValue: [undefined, 'cherry'],
  userClass: [undefined, 'w-64'],
} as const;
type TriggerInputs = Combination<typeof triggerAxes>;
const triggerTemplate = ({ variant, size, defaultValue, userClass }: TriggerInputs) => `
  <ng-container t0Combobox ${attrs({ defaultValue })}>
    <button t0ComboboxTrigger aria-label="Fruit" #trigger="t0ComboboxTrigger" ${attrs({ variant, size, class: userClass })}>
      <span t0ComboboxValue></span>
    </button>
    <div t0ComboboxContent [anchor]="trigger.element">
      <div t0ComboboxInputGroup [showTrigger]="false"><input t0ComboboxInput aria-label="Search fruits" /></div>
      ${options}
    </div>
  </ng-container>`;
const triggerParts = ({ variant, size, userClass }: TriggerInputs): PartContract[] => [
  {
    part: 'ComboboxTrigger',
    selector: 'button[data-slot="combobox-trigger"]',
    role: 'button',
    name: 'Fruit',
    slot: 'combobox-trigger',
    attributes: {
      'data-variant': variant ?? null,
      'data-size': variant ? (size ?? 'default') : null,
      'aria-expanded': 'false',
      type: 'button',
    },
    classes: [
      ...(variant === 'outline' ? ['inline-flex', 'border-border', 'bg-background'] : []),
      ...(variant === 'ghost' ? ['inline-flex', 'hover:bg-muted'] : []),
      ...(variant ? [size === 'sm' ? 'h-7' : 'h-8'] : []),
      ...(userClass ? [userClass] : []),
    ],
    // Without `variant` the trigger has no button styles.
    absent: variant ? [] : ['inline-flex', 'h-8', 'h-7'],
  },
  {
    part: 'ComboboxValue',
    selector: 'button[data-slot="combobox-trigger"] > [data-slot="combobox-value"]',
    slot: 'combobox-value',
  },
  {
    part: 'ComboboxTrigger icon',
    selector: 'button[data-slot="combobox-trigger"] > svg.lucide-chevron-down',
    attributes: { 'aria-hidden': 'true' },
    classes: ['pointer-events-none', 'size-4', 'text-muted-foreground'],
  },
  {
    part: 'ComboboxContent',
    selector: '[data-slot="combobox-content"]',
    attributes: { hidden: '', 'data-chips': 'true' },
  },
];

// A list with a ComboboxHighlight, and the same list without one. Its first row is highlighted.
const highlightAxes = {
  highlight: [true, undefined],
  userClass: [undefined, 'bg-primary'],
} as const;
type HighlightInputs = Combination<typeof highlightAxes>;
const highlightTemplate = ({ highlight, userClass }: HighlightInputs) => `
  <ng-container t0Combobox defaultValue="apple" [defaultOpen]="true" autoHighlight="always">
    <div t0ComboboxInputGroup><input t0ComboboxInput aria-label="Fruit" /></div>
    <div t0ComboboxContent>
      <div t0ComboboxList>
        ${highlight ? `<span t0ComboboxHighlight ${attrs({ class: userClass })}></span>` : ''}
        <div t0ComboboxItem value="apple">Apple</div>
        <div t0ComboboxItem value="cherry">Cherry</div>
      </div>
    </div>
  </ng-container>`;
const highlightParts = ({ highlight, userClass }: HighlightInputs): PartContract[] => [
  {
    part: 'ComboboxHighlight',
    selector: '[data-slot="combobox-highlight-item"]',
    count: highlight ? 1 : 0,
    slot: 'combobox-highlight-item',
    attributes: { 'aria-hidden': 'true', 'data-visible': '' },
    classes: ['-z-10', userClass ?? 'bg-accent'],
    absent: userClass ? ['bg-accent'] : [],
  },
  { part: 'ComboboxList', selector: '[data-slot="combobox-list"]', classes: ['data-highlight:relative', 'data-highlight:isolate'], attributes: { 'data-highlight': highlight ? '' : null } },
  {
    part: 'the highlighted row',
    selector: '[data-slot="combobox-item"][value="apple"]',
    attributes: { 'data-highlighted': '', 'data-highlight-target': highlight ? '' : null },
    classes: ['data-highlight-target:bg-transparent!', 'in-[[data-slot=combobox-list][data-highlight]]:transition-[color]'],
  },
  { part: 'another row', selector: '[data-slot="combobox-item"][value="cherry"]', attributes: { 'data-highlighted': null, 'data-highlight-target': null } },
  // The check was set when the row was made, so it is drawn at once.
  { part: 'the check', selector: '[data-slot="combobox-item-indicator"]', classes: ['motion-wipe', 'data-starting-style:opacity-100!', 'data-starting-style:[clip-path:none]!'] },
];

describe('Combobox rules: K3', { timeout: scaled(120_000) }, () => {
  it('K3: the input group, its input and its two buttons hold their contract for every button, value and disabled state', async ({ task }) => {
    holds(task, await checkVariants({ component: 'combobox', axes: fieldAxes, imports, template: fieldTemplate, parts: fieldParts }));
  });

  it('K3: the input group and its input hold their contract for every user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'combobox', axes: fieldClassAxes, imports, template: fieldTemplate, parts: fieldParts }));
  });

  it('K3: the open list holds its contract for every value', async ({ task }) => {
    holds(task, await checkVariants({ component: 'combobox', axes: listAxes, imports, template: listTemplate, parts: listParts }));
  });

  it('K3: the open list holds its contract for every user class on the content, the list and an item', async ({ task }) => {
    holds(task, await checkVariants({ component: 'combobox', axes: listClassAxes, imports, template: listTemplate, parts: listParts }));
  });

  it('K3: the chips, a chip and its remove button hold their contract for every remove button, disabled state and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'combobox', axes: chipsAxes, imports, template: chipsTemplate, parts: chipsParts }));
  });

  it('K3: the button trigger, its value and its icon hold their contract for every variant, size, value and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'combobox', axes: triggerAxes, imports, template: triggerTemplate, parts: triggerParts }));
  });

  it('K3: a ComboboxHighlight marks the highlighted item, and a list without one marks nothing', async ({ task }) => {
    holds(
      task,
      await checkVariants({ component: 'combobox', axes: highlightAxes, imports, template: highlightTemplate, parts: highlightParts, prepare: () => settle() }),
    );
  });

  it('catches a broken row: a ComboboxItem that does not host HighlightItem', async ({ task }) => {
    const Broken = forkPart(ComboboxItem, withoutHostDirective(HighlightItem));
    const result = await checkVariants({
      component: 'combobox',
      axes: highlightAxes,
      imports: swap(imports, ComboboxItem, Broken),
      template: highlightTemplate,
      parts: highlightParts,
      prepare: () => settle(),
    });
    catches(task, result, /the highlighted row \[highlight=true, .*data-highlight-target is null, expected ""/);
  });

  it('catches a broken list width: a ComboboxContent that does not write `data-chips`', async ({ task }) => {
    const Broken = forkPart(ComboboxContent, withHost('[attr.data-chips]', undefined));
    const result = await checkVariants({
      component: 'combobox',
      axes: chipsAxes,
      imports: swap(imports, ComboboxContent, Broken),
      template: chipsTemplate,
      parts: chipsParts,
    });
    catches(task, result, /ComboboxContent \[.*data-chips is null, expected "true"/);
  });

  it('catches a broken variant: a ComboboxTrigger that does not forward `variant`', async ({ task }) => {
    const Broken = forkPart(ComboboxTrigger, withoutInput(ButtonStyle, 'variant'));
    const result = await checkVariants({
      component: 'combobox',
      axes: triggerAxes,
      imports: swap(imports, ComboboxTrigger, Broken),
      template: triggerTemplate,
      parts: triggerParts,
    });
    catches(task, result, /ComboboxTrigger \[variant=outline, .*data-variant is null, expected "outline"/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const fixture = `
  <button>Before</button>
  <ng-container t0Combobox>
    <div t0ComboboxInputGroup showClear>
      <input t0ComboboxInput aria-label="Fruit" placeholder="Select a fruit" />
    </div>
    <div t0ComboboxContent>${options}</div>
  </ng-container>
  <button>After</button>`;

const labelOf = (element: Element) => element.getAttribute('aria-label') ?? element.textContent?.trim() ?? '';
const input = (body: HTMLElement) => body.querySelector<HTMLInputElement>('input[data-slot="combobox-input"]');
const isOpen = (body: HTMLElement) => {
  const content = body.querySelector('[data-slot="combobox-content"]');
  return !!content && !isHidden(content);
};
const option = (name: string) => (body: HTMLElement) =>
  [...body.querySelectorAll('[role="option"]')].find((element) => labelOf(element) === name);

const steps = [
  press('ArrowDown'),
  press('ArrowUp'),
  press('Enter'),
  press('Escape'),
  press('Tab'),
  press('Shift+Tab'),
  click('the input', input),
  click('the trigger', (body) => body.querySelector('button[data-slot="combobox-trigger"]')),
  click('Clear', (body) => body.querySelector('button[data-slot="combobox-clear"]')),
  click('Apple', option('Apple')),
  // A disabled option has `data-disabled:pointer-events-none`, so a pointer cannot press it. jsdom has
  // no CSS, so the step is left out while the option says it is disabled.
  click('Banana', (body) => {
    const banana = option('Banana')(body);
    return banana?.hasAttribute('data-disabled') ? null : banana;
  }),
  click('Cherry', option('Cherry')),
  clickOutside(),
];

// The reference model, from the WAI-ARIA combobox pattern with list autocomplete and the Keyboard
// table and "Tested Behavior" list of ui-sdk's combobox.md. Focus stays in the input while the list
// is open, and the highlight is what `aria-activedescendant` names. Closed, ArrowDown opens the
// list on the first enabled option and ArrowUp on the last, and a click on the input or on the
// trigger opens it with nothing highlighted. Open, arrows move over the enabled options and wrap,
// Enter and a click choose and close, Escape and the trigger close without choosing, and each of
// those keeps focus in the input. Tab and an outside press close without choosing, and focus goes
// where the Tab or the press takes it. Clear empties the value, keeps the list as it is and puts
// focus in the input. The clear button is a Tab stop while there is a value. The trigger never is.
// One transition is ui-sdk's alone, stated by neither source: Enter with nothing highlighted closes
// the list when there is a value and leaves it open when there is none.
type Fruit = 'Apple' | 'Cherry';
type Focus = 'page' | 'Before' | 'Fruit' | 'Clear' | 'After';
interface State {
  readonly open: boolean;
  readonly value: Fruit | null;
  readonly highlight: Fruit | null;
  readonly focus: Focus;
}
const ENABLED: readonly Fruit[] = ['Apple', 'Cherry'];
const stops = (value: Fruit | null): Focus[] => ['Before', 'Fruit', ...(value ? (['Clear'] as const) : []), 'After'];
const tab = (focus: Focus, value: Fruit | null, by: 1 | -1): Focus => {
  const order = stops(value);
  if (focus === 'page') return by === 1 ? order[0]! : order.at(-1)!;
  return order[order.indexOf(focus) + by] ?? 'page';
};
const closed = (value: Fruit | null, focus: Focus = 'Fruit'): State => ({ open: false, value, highlight: null, focus });
const opened = (value: Fruit | null, highlight: Fruit | null): State => ({ open: true, value, highlight, focus: 'Fruit' });
const move = (highlight: Fruit | null, by: 1 | -1): Fruit => {
  if (!highlight) return by === 1 ? ENABLED[0]! : ENABLED.at(-1)!;
  return ENABLED[(ENABLED.indexOf(highlight) + by + ENABLED.length) % ENABLED.length]!;
};

const model: Model<State> = {
  initial: closed(null),
  next(state, step) {
    const { open, value, highlight, focus } = state;
    switch (step) {
      case 'click the input':
        return open ? state : opened(value, null);
      case 'click the trigger':
        return open ? closed(value) : opened(value, null);
      case 'click Clear':
        return { open, value: null, highlight, focus: 'Fruit' };
      case 'click Apple':
        return closed('Apple');
      case 'click Cherry':
        return closed('Cherry');
      // A disabled option cannot be chosen, and pressing it does not close the list.
      case 'click Banana':
        return state;
      case 'click outside':
        return closed(value, 'page');
      case 'press Tab':
        return closed(value, tab(focus, value, 1));
      case 'press Shift+Tab':
        return closed(value, tab(focus, value, -1));
    }
    // The clear button is a button: Enter presses it.
    if (focus === 'Clear') return step === 'press Enter' ? closed(null) : state;
    if (focus !== 'Fruit') return state;
    switch (step) {
      case 'press ArrowDown':
        return opened(value, move(open ? highlight : null, 1));
      case 'press ArrowUp':
        return opened(value, move(open ? highlight : null, -1));
      case 'press Enter':
        if (!open) return state;
        if (highlight) return closed(highlight);
        return value ? closed(value) : state;
      case 'press Escape':
        return closed(value);
      default:
        return state;
    }
  },
  view(body) {
    const active = body.ownerDocument.activeElement;
    const selected = [...body.querySelectorAll('[role="option"][aria-selected="true"]')].map(labelOf);
    const highlighted = body.querySelector('[role="option"][data-highlighted]');
    return {
      open: isOpen(body),
      value: (selected[0] as Fruit | undefined) ?? null,
      highlight: highlighted ? (labelOf(highlighted) as Fruit) : null,
      focus: !active || active === body ? 'page' : (labelOf(active) as Focus),
    };
  },
};

const openListKeepsFocusInTheInput: Invariant = {
  name: 'an open list keeps focus in the input, which names the highlighted option',
  check: ({ body }) => {
    if (!isOpen(body)) return undefined;
    const field = input(body);
    if (body.ownerDocument.activeElement !== field) return 'the list is open and focus is not in the input';
    const highlighted = [...body.querySelectorAll('[role="option"][data-highlighted]')];
    if (highlighted.length > 1) return `${highlighted.length} options are highlighted`;
    if (highlighted[0]?.hasAttribute('aria-disabled')) return `the disabled option ${labelOf(highlighted[0])} is highlighted`;
    const named = field?.getAttribute('aria-activedescendant') ?? null;
    return named === (highlighted[0]?.id ?? null)
      ? undefined
      : `aria-activedescendant is ${named}, and the highlighted option has the id ${highlighted[0]?.id ?? 'of no element'}`;
  },
};

const inputShowsTheValue: Invariant = {
  name: 'the input shows the label of the value, and the clear button shows only with a value',
  check: ({ body }) => {
    const selected = [...body.querySelectorAll('[role="option"][aria-selected="true"]')].map(labelOf);
    if (selected.length > 1) return `${selected.length} options are selected in a single-value combobox`;
    const shown = input(body)?.value;
    if (shown !== (selected[0] ?? '')) return `the input shows "${shown}" and the selected option is "${selected[0] ?? ''}"`;
    const clear = body.querySelector('button[data-slot="combobox-clear"]:not([hidden])');
    return !!clear === selected.length > 0 ? undefined : `the value is "${selected[0] ?? ''}" and the clear button is ${clear ? 'shown' : 'not shown'}`;
  },
};

const exploration = (parts: readonly unknown[]) => ({
  component: 'combobox',
  mount: () => mount(fixture, parts),
  // Focus starts on the input, as it would for someone who tabbed to it.
  start: [press('Tab'), press('Tab')],
  steps,
  model,
  // `oneTabStop` is left out. It asks a listbox for an option with tabindex 0, or for
  // `aria-activedescendant` on the listbox itself. A combobox keeps focus in its input and puts
  // `aria-activedescendant` there, which `openListKeepsFocusInTheInput` checks in its place.
  invariants: [...COMMON.filter((invariant) => invariant !== oneTabStop), openListKeepsFocusInTheInput, inputShowsTheValue],
});

describe('Combobox rules: K4', { timeout: scaled(120_000) }, () => {
  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(exploration(imports)));
  });

  it('catches a broken disabled option: a ComboboxItem that does not forward `disabled`', async ({ task }) => {
    const Broken = forkPart(ComboboxItem, withoutInput(ComboboxItemPrimitive, 'disabled'));
    const result = await explore(exploration(swap(imports, ComboboxItem, Broken)));
    catches(task, result, /reference model: the model expects [\s\S]*click Banana$/);
  });
});
